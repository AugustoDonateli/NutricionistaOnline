import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { sumMacros } from '@/core/food';
import type { MacrosWithFiber, MealSlot } from '@/core/types';
import { logFoods } from '@/features/engine';
import { useFoods } from '@/state/foods';
import { makeCustomFood } from '@/features/customFood';
import { Badge, Button, Card, Col, Icon, MacroLine, NumberField, Row, Sheet, Text, colors, radius, space, toast } from '@/ui';
import { foodForItem, itemMacros, type MealItem } from './meal';

const CONF: Record<MealItem['confidence'], { label: string; tone: 'soft' | 'warning' | 'danger' } | null> = {
  alta: null,
  media: { label: 'porção estimada', tone: 'warning' },
  baixa: { label: 'confira', tone: 'danger' },
};

/** Lista revisável de itens analisados: a pessoa confere, ajusta gramas ou remove antes de registrar. */
export function MealReview({ items, onChange }: { items: MealItem[]; onChange: (items: MealItem[]) => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const total: MacrosWithFiber = sumMacros(items.map(itemMacros));
  return (
    <Col gap="sm">
      <Card padded={false} gap={0}>
        {items.map((it, i) => {
          const m = itemMacros(it);
          const conf = CONF[it.confidence];
          return (
            <Pressable
              key={`${it.name}-${i}`}
              onPress={() => setEditing(i)}
              accessibilityRole="button"
              accessibilityLabel={`Ajustar ${it.name}`}
              style={({ pressed }) => ({
                paddingHorizontal: space.lg,
                paddingVertical: space.md,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.border,
                backgroundColor: pressed ? colors.surfaceAlt : undefined,
              })}
            >
              <Row gap="md" align="flex-start">
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap="xs" wrap>
                    <Text variant="bodyStrong">{it.name}</Text>
                    {foodForItem(it).source === 'ia' ? <Badge label="estimado" tone="info" /> : null}
                    {conf && <Badge label={conf.label} tone={conf.tone} />}
                  </Row>
                  <Text variant="small" muted>
                    {it.household ? `${it.household} · ` : ''}
                    {it.grams} g
                  </Text>
                  <MacroLine m={m} size="caption" muted />
                </View>
                <Col align="flex-end" gap={2}>
                  <Text variant="bodyStrong">{Math.round(m.kcal)}</Text>
                  <Text variant="caption" muted>
                    kcal
                  </Text>
                </Col>
              </Row>
            </Pressable>
          );
        })}
      </Card>
      <Row justify="space-between" style={{ paddingHorizontal: space.xs }}>
        <Text variant="bodyStrong">Total: {Math.round(total.kcal)} kcal</Text>
        <MacroLine m={total} />
      </Row>
      <ItemSheet
        item={editing != null ? items[editing] : null}
        onClose={() => setEditing(null)}
        onSave={(grams) => {
          if (editing == null) return;
          onChange(items.map((x, j) => (j === editing ? { ...x, grams, confidence: x.confidence === 'media' ? 'alta' : x.confidence } : x)));
          setEditing(null);
        }}
        onRemove={() => {
          if (editing == null) return;
          onChange(items.filter((_, j) => j !== editing));
          setEditing(null);
        }}
      />
    </Col>
  );
}

function ItemSheet({ item, onClose, onSave, onRemove }: { item: MealItem | null; onClose: () => void; onSave: (g: number) => void; onRemove: () => void }) {
  const [grams, setGrams] = useState<number | null>(null);
  const g = grams ?? item?.grams ?? null;
  if (!item) return null;
  const food = foodForItem(item);
  const measures = food.unit ? [food.unit, ...food.measures.filter((m) => m.label !== food.unit!.label)] : food.measures;
  return (
    <Sheet
      visible={!!item}
      onClose={() => {
        setGrams(null);
        onClose();
      }}
      title={item.name}
      subtitle={food.source === 'ia' ? 'Valores estimados pela IA' : 'Do catálogo do app'}
      footer={
        <Row gap="sm">
          <Button title="Tirar" variant="danger" icon="trash-outline" style={{ flex: 1 }} onPress={() => (setGrams(null), onRemove())} />
          <Button title="Salvar" icon="checkmark" style={{ flex: 1 }} disabled={!g} onPress={() => (onSave(g!), setGrams(null))} />
        </Row>
      }
    >
      <NumberField label="Quantidade" suffix="g" value={g} onChangeValue={setGrams} />
      {measures.length > 0 && (
        <Row gap="xs" wrap>
          {measures.slice(0, 4).map((m) => (
            <Pressable
              key={m.label}
              onPress={() => setGrams(m.g)}
              style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}
            >
              <Text variant="small">
                1 {m.label} · {m.g} g
              </Text>
            </Pressable>
          ))}
        </Row>
      )}
      {g ? <MacroLine m={itemMacros({ ...item, grams: g })} /> : null}
    </Sheet>
  );
}

/**
 * Registra os itens no diário. Itens estimados pela IA (fora do catálogo) podem ser guardados
 * como "meus alimentos" para a próxima vez sair na busca.
 */
export function logAnalyzed(items: MealItem[], date: string, slot: MealSlot, opts: { note?: string; saveNew?: boolean; source?: 'ia' | 'manual' } = {}) {
  const pairs = items.map((it) => {
    let food = foodForItem(it);
    if (food.source === 'ia' && opts.saveNew) {
      const saved = makeCustomFood({ name: it.name, per100: food.per100, servingG: it.grams, source: 'ia' });
      useFoods.getState().saveCustom(saved as any);
      food = saved;
    }
    return { food, grams: it.grams };
  });
  const ids = logFoods(pairs, date, slot, opts.source ?? 'ia', opts.note);
  toast.success(`${ids.length} ${ids.length === 1 ? 'item registrado' : 'itens registrados'}`);
  return ids;
}

export function AIUsageNote({ usage }: { usage?: { used: number; limit: number } }) {
  if (!usage) return null;
  return (
    <Row gap="xs">
      <Icon name="sparkles" size={14} color="textMuted" />
      <Text variant="caption" muted>
        {usage.used} de {usage.limit} usos de IA hoje
      </Text>
    </Row>
  );
}
