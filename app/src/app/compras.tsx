import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, formatDayMonth, today } from '@/core/dates';
import { buildShoppingList, CAT_LABEL, CAT_ORDER, type ShoppingLine } from '@/core/planner';
import { MARKET_BY_ID, defaultPrice } from '@/data/catalog';
import { ensurePlans, getCatalog, priceFor } from '@/features/engine';
import { shareText } from '@/lib/share';
import { usePantry } from '@/state/pantry';
import { usePlans } from '@/state/plans';
import { Badge, Button, Card, Col, EmptyState, Icon, IconButton, NumberField, Row, Screen, Segmented, Sheet, Text, colors, space, toast } from '@/ui';

const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

export function qtyText(line: Pick<ShoppingLine, 'buyG' | 'units'>): string {
  if (line.units) return `${line.units.count} × ${line.units.label}`;
  const g = line.buyG;
  if (g >= 1000) return `${(Math.ceil(g / 100) / 10).toFixed(1).replace('.', ',')} kg`;
  return `${Math.ceil(g / 10) * 10} g`;
}

function PriceSheet({ line, onClose }: { line: ShoppingLine | null; onClose: () => void }) {
  const current = usePantry((s) => (line ? s.prices[line.marketId] : undefined));
  const [price, setPrice] = useState<number | null>(null);
  if (!line) return null;
  const base = defaultPrice(line.marketId);
  const value = price ?? current ?? base ?? null;
  return (
    <Sheet
      visible
      onClose={() => (setPrice(null), onClose())}
      title={line.name}
      subtitle={`Precisa de ${Math.round(line.neededG)} g no período · tem ${Math.round(line.pantryG)} g em casa`}
      footer={
        <Row gap="sm">
          {current != null && (
            <Button
              title="Usar preço médio"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                usePantry.getState().setPrice(line.marketId, null);
                setPrice(null);
                onClose();
              }}
            />
          )}
          <Button
            title="Salvar preço"
            icon="checkmark"
            style={{ flex: 1 }}
            disabled={!value}
            onPress={() => {
              usePantry.getState().setPrice(line.marketId, value);
              setPrice(null);
              onClose();
            }}
          />
        </Row>
      }
    >
      <NumberField label="Preço por kg (ou litro) no seu mercado" suffix="R$/kg" value={value} onChangeValue={setPrice} decimals={2} hint={base ? `Preço médio de referência: ${brl(base)}/kg` : undefined} />
      <Text variant="small" muted>
        Com o seu preço, o app estima melhor o custo do cardápio e prefere o que cabe no seu bolso.
      </Text>
    </Sheet>
  );
}

export default function Shopping() {
  const router = useRouter();
  const days = usePantry((s) => s.shoppingDays);
  const pantryItems = usePantry((s) => s.items);
  const prices = usePantry((s) => s.prices);
  const checked = usePantry((s) => s.checked);
  const plans = usePlans((s) => s.days);
  const [editing, setEditing] = useState<ShoppingLine | null>(null);
  const [showHave, setShowHave] = useState(false);
  const start = today();
  const dates = useMemo(() => Array.from({ length: days }, (_, i) => addDays(start, i)), [start, days]);

  useEffect(() => {
    ensurePlans(dates);
  }, [dates]);

  const list = useMemo(() => {
    const plates = dates.flatMap((d) => {
      const p = plans[d];
      if (!p || p.deleted) return [];
      return p.meals.filter((m) => !p.followed[m.slot]).map((m) => m.plate);
    });
    const pantry = new Map(Object.values(pantryItems).map((p) => [p.marketId, p.grams]));
    return buildShoppingList(plates, getCatalog(), MARKET_BY_ID, pantry, priceFor);
    // prices entra na dependência porque priceFor lê o preço atual
  }, [dates, plans, pantryItems, prices]);

  const toBuy = list.lines.filter((l) => l.buyG > 0);
  const have = list.lines.filter((l) => l.buyG <= 0);
  const checkedLines = toBuy.filter((l) => checked[l.marketId]);
  const remaining = toBuy.filter((l) => !checked[l.marketId]).reduce((s, l) => s + l.cost, 0);

  const share = () => {
    const lines: string[] = [`Lista de compras (${formatDayMonth(dates[0])} a ${formatDayMonth(dates[dates.length - 1])})`, ''];
    for (const cat of CAT_ORDER) {
      const ls = toBuy.filter((l) => l.cat === cat && !checked[l.marketId]);
      if (!ls.length) continue;
      lines.push(`*${CAT_LABEL[cat]}*`);
      for (const l of ls) lines.push(`- ${l.name}: ${qtyText(l)}`);
      lines.push('');
    }
    lines.push(`Estimativa: ${brl(remaining)}`);
    void shareText(lines.join('\n'), 'Lista copiada. É só colar no WhatsApp ou nas notas.');
  };

  const bought = () => {
    usePantry.getState().addItems(checkedLines.map((l) => ({ marketId: l.marketId, grams: l.buyG })));
    usePantry.getState().clearChecked();
    toast.success(`${checkedLines.length} itens foram para a despensa`);
  };

  return (
    <Screen
      headerRight={toBuy.length ? <IconButton icon="share-outline" label="Compartilhar lista" onPress={share} /> : undefined}
      footer={
        checkedLines.length ? (
          <Button title={`Comprei ${checkedLines.length} ${checkedLines.length === 1 ? 'item' : 'itens'} · guardar na despensa`} icon="basket" size="lg" full onPress={bought} />
        ) : undefined
      }
    >
      <Segmented
        options={[
          { value: '3', label: '3 dias' },
          { value: '7', label: '1 semana' },
          { value: '14', label: '2 semanas' },
        ]}
        value={String(days)}
        onChange={(v) => usePantry.getState().setShoppingDays(Number(v))}
      />

      <Card gap={space.sm}>
        <Row justify="space-between" align="flex-end">
          <Col gap={2}>
            <Text variant="caption" muted>
              Estimativa da compra
            </Text>
            <Text variant="display">{brl(remaining)}</Text>
          </Col>
          <Col align="flex-end" gap={2}>
            <Text variant="caption" muted>
              Por dia de cardápio
            </Text>
            <Text variant="h3">{brl(list.consumedCost / Math.max(1, days))}</Text>
          </Col>
        </Row>
        <Text variant="small" muted>
          {formatDayMonth(dates[0])} a {formatDayMonth(dates[dates.length - 1])} · {toBuy.length} itens para comprar
          {have.length ? ` · ${have.length} já tem em casa` : ''}. Preços médios de referência: toque num item para usar o preço do seu mercado.
        </Text>
      </Card>

      {!toBuy.length ? (
        <EmptyState icon="checkmark-done-outline" title="Nada para comprar" message="A despensa cobre o cardápio do período. Boa!" action={<Button title="Ver despensa" variant="secondary" onPress={() => router.push('/despensa')} />} />
      ) : (
        CAT_ORDER.map((cat) => {
          const ls = toBuy.filter((l) => l.cat === cat);
          if (!ls.length) return null;
          return (
            <Col key={cat} gap="xs">
              <Text variant="overline" muted>
                {CAT_LABEL[cat]}
              </Text>
              <Card padded={false} gap={0}>
                {ls.map((l, i) => {
                  const on = !!checked[l.marketId];
                  return (
                    <View key={l.marketId} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                      <Pressable
                        onPress={() => usePantry.getState().toggleChecked(l.marketId)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        accessibilityLabel={l.name}
                        style={{ paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.md }}
                      >
                        <Icon name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? 'primary' : 'textMuted'} />
                      </Pressable>
                      <Pressable onPress={() => setEditing(l)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, paddingRight: space.lg, gap: space.sm }}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text variant="bodyStrong" style={on ? { textDecorationLine: 'line-through', color: colors.textMuted } : undefined}>
                            {l.name}
                          </Text>
                          <Text variant="small" muted>
                            {qtyText(l)}
                            {l.pantryG > 0 ? ` · já tem ${Math.round(l.pantryG)} g` : ''}
                          </Text>
                        </View>
                        <Col align="flex-end" gap={2}>
                          <Text variant="small">{brl(l.cost)}</Text>
                          {prices[l.marketId] != null && <Badge label="seu preço" tone="info" />}
                        </Col>
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            </Col>
          );
        })
      )}

      {have.length > 0 && (
        <Col gap="xs">
          <Button title={showHave ? 'Esconder o que já tem' : `Ver o que já tem em casa (${have.length})`} variant="ghost" size="sm" icon={showHave ? 'chevron-up' : 'chevron-down'} onPress={() => setShowHave((v) => !v)} style={{ alignSelf: 'flex-start' }} />
          {showHave && (
            <Card padded={false} gap={0}>
              {have.map((l, i) => (
                <Row key={l.marketId} gap="sm" style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  <Icon name="home-outline" size={16} color="textMuted" />
                  <Text variant="small" style={{ flex: 1 }}>
                    {l.name}
                  </Text>
                  <Text variant="caption" muted>
                    usa {Math.round(l.neededG)} g de {Math.round(l.pantryG)} g
                  </Text>
                </Row>
              ))}
            </Card>
          )}
        </Col>
      )}

      <Row gap="sm">
        <Button title="Ler nota fiscal" icon="receipt-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/ia/foto', params: { mode: 'despensa' } })} />
        <Button title="Despensa" icon="basket-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/despensa')} />
      </Row>
      <Text variant="caption" muted>
        Quantidades em peso cru, já arredondadas para embalagens comuns quando faz sentido. Refeições já registradas no período não entram na lista.
      </Text>

      <PriceSheet line={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}
