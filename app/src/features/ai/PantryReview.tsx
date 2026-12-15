import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { usePantry } from '@/state/pantry';
import { Badge, Button, Card, Col, Icon, Notice, Row, Text, colors, space, toast } from '@/ui';
import { AIUsageNote } from './MealReview';

export interface PantryItemAI {
  market_id: string;
  name: string;
  quantity_g: number;
  units: number;
  price_paid: number;
  confidence: 'alta' | 'media' | 'baixa';
}

export interface PantryAnalysis {
  kind: 'despensa' | 'geladeira' | 'compras' | 'nota' | 'outro';
  items: PantryItemAI[];
  notes: string;
  usage?: { used: number; limit: number };
}

const KIND_LABEL: Record<PantryAnalysis['kind'], string> = {
  despensa: 'Despensa',
  geladeira: 'Geladeira',
  compras: 'Compras',
  nota: 'Nota fiscal',
  outro: 'Foto',
};

function fmtQty(g: number): string {
  if (g >= 1000) return `${(g / 1000).toFixed(g % 1000 === 0 ? 0 : 1).replace('.', ',')} kg`;
  return `${Math.round(g)} g`;
}

/**
 * Revisão dos itens lidos na foto da despensa/nota.
 * - Foto de despensa/geladeira: substitui a quantidade dos itens (é o que tem agora).
 * - Compras/nota: soma à despensa e, quando há preço, atualiza o preço por kg da pessoa.
 */
export function PantryReview({
  analysis,
  onDone,
  onRetry,
  marketName,
}: {
  analysis: PantryAnalysis;
  onDone: () => void;
  onRetry: () => void;
  marketName: (id: string) => string | undefined;
}) {
  const known = analysis.items.filter((i) => i.market_id && i.quantity_g > 0);
  const unknown = analysis.items.filter((i) => !i.market_id);
  const [selected, setSelected] = useState<Record<number, boolean>>(() => Object.fromEntries(known.map((_, i) => [i, true])));
  const purchase = analysis.kind === 'compras' || analysis.kind === 'nota';
  const withPrice = known.filter((i, idx) => selected[idx] && i.price_paid > 0 && i.quantity_g > 0);
  const [updatePrices, setUpdatePrices] = useState(true);

  const apply = () => {
    const pantry = usePantry.getState();
    const chosen = known.filter((_, i) => selected[i]);
    if (purchase) pantry.addItems(chosen.map((i) => ({ marketId: i.market_id, grams: i.quantity_g })));
    else for (const i of chosen) pantry.setItem(i.market_id, i.quantity_g);
    if (purchase && updatePrices) {
      for (const i of withPrice) pantry.setPrice(i.market_id, Math.round((i.price_paid / (i.quantity_g / 1000)) * 100) / 100);
    }
    toast.success(`${chosen.length} ${chosen.length === 1 ? 'item atualizado' : 'itens atualizados'} na despensa`);
    onDone();
  };

  return (
    <Col gap="md">
      <Row gap="sm">
        <Badge label={KIND_LABEL[analysis.kind]} tone="soft" icon="basket-outline" />
        <Text variant="small" muted style={{ flex: 1 }}>
          {purchase ? 'As quantidades serão somadas à despensa.' : 'As quantidades substituem o que estava anotado.'}
        </Text>
      </Row>
      {known.length ? (
        <Card padded={false} gap={0}>
          {known.map((it, i) => {
            const on = !!selected[i];
            return (
              <Pressable
                key={`${it.market_id}-${i}`}
                onPress={() => setSelected((s) => ({ ...s, [i]: !on }))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}
              >
                <Icon name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? 'primary' : 'textMuted'} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyStrong" style={{ opacity: on ? 1 : 0.5 }}>
                    {marketName(it.market_id) ?? it.name}
                  </Text>
                  <Text variant="small" muted>
                    {fmtQty(it.quantity_g)}
                    {it.units > 1 ? ` · ${it.units} un.` : ''}
                    {it.price_paid > 0 ? ` · R$ ${it.price_paid.toFixed(2).replace('.', ',')}` : ''}
                  </Text>
                </View>
                {it.confidence !== 'alta' && <Badge label="confira" tone="warning" />}
              </Pressable>
            );
          })}
        </Card>
      ) : (
        <Notice tone="warning" title="Não reconheci alimentos nesta foto">
          Tente uma foto mais próxima e com boa luz.
        </Notice>
      )}
      {unknown.length > 0 && (
        <Text variant="small" muted>
          Fora do catálogo de mercado (não entram na despensa): {unknown.map((u) => u.name).join(', ')}.
        </Text>
      )}
      {analysis.notes ? (
        <Text variant="small" muted>
          {analysis.notes}
        </Text>
      ) : null}
      {purchase && withPrice.length > 0 && (
        <Button
          title={updatePrices ? `Atualizar o preço de ${withPrice.length} itens com os valores pagos` : 'Não atualizar preços'}
          variant="ghost"
          size="sm"
          icon={updatePrices ? 'checkbox' : 'square-outline'}
          onPress={() => setUpdatePrices((v) => !v)}
          style={{ alignSelf: 'flex-start' }}
        />
      )}
      <AIUsageNote usage={analysis.usage} />
      <Row gap="sm">
        <Button title="Outra foto" variant="secondary" icon="camera" onPress={onRetry} />
        <Button title="Salvar na despensa" icon="checkmark" style={{ flex: 1 }} disabled={!known.some((_, i) => selected[i])} onPress={apply} />
      </Row>
    </Col>
  );
}
