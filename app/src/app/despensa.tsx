import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { daysBetween, today, toISODate } from '@/core/dates';
import type { MarketItem } from '@/core/food';
import { CAT_LABEL, CAT_ORDER } from '@/core/planner';
import { normalize } from '@/core/search';
import { MARKET, MARKET_BY_ID } from '@/data/catalog';
import { usePantry } from '@/state/pantry';
import { Badge, Button, Card, Col, EmptyState, Field, Icon, IconButton, Notice, NumberField, Row, Screen, Sheet, Text, colors, radius, space, toast } from '@/ui';

function fmt(g: number) {
  return g >= 1000 ? `${(g / 1000).toFixed(g % 1000 === 0 ? 0 : 1).replace('.', ',')} kg` : `${Math.round(g)} g`;
}

function ItemSheet({ item, grams: initial, onClose }: { item: MarketItem | null; grams: number; onClose: () => void }) {
  const [grams, setGrams] = useState<number | null>(null);
  if (!item) return null;
  const value = grams ?? initial;
  const unit = item.unit;
  const isNew = !initial;
  return (
    <Sheet
      visible
      onClose={() => (setGrams(null), onClose())}
      title={item.name}
      subtitle={isNew ? 'Adicionar à despensa' : 'Quanto tem em casa agora?'}
      footer={
        <Row gap="sm">
          {!isNew && (
            <Button
              title="Acabou"
              variant="danger"
              icon="trash-outline"
              style={{ flex: 1 }}
              onPress={() => {
                usePantry.getState().removeItem(item.id);
                toast.info(`${item.name} saiu da despensa`, { label: 'Desfazer', onPress: () => usePantry.getState().setItem(item.id, initial) });
                setGrams(null);
                onClose();
              }}
            />
          )}
          <Button
            title="Salvar"
            icon="checkmark"
            style={{ flex: 1 }}
            disabled={!value}
            onPress={() => {
              usePantry.getState().setItem(item.id, value);
              setGrams(null);
              onClose();
            }}
          />
        </Row>
      }
    >
      <NumberField label="Quantidade" suffix="g" value={value || null} onChangeValue={setGrams} hint="Líquidos: 1 ml ≈ 1 g. Carnes e grãos: peso cru." />
      <Row gap="xs" wrap>
        {(unit ? [unit.g, unit.g * 2, unit.g * 3] : [250, 500, 1000, 2000]).map((g, i) => (
          <Pressable key={g} onPress={() => setGrams(g)} style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}>
            <Text variant="small">{unit ? `${i + 1} × ${unit.label}` : fmt(g)}</Text>
          </Pressable>
        ))}
      </Row>
      {!isNew && unit && (
        <Row gap="sm">
          <Button title={`− ${unit.label}`} size="sm" variant="secondary" onPress={() => setGrams(Math.max(0, value - unit.g))} />
          <Button title={`+ ${unit.label}`} size="sm" variant="secondary" onPress={() => setGrams(value + unit.g)} />
        </Row>
      )}
    </Sheet>
  );
}

export default function Pantry() {
  const router = useRouter();
  const items = usePantry((s) => s.items);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<MarketItem | null>(null);
  const list = useMemo(
    () =>
      Object.values(items)
        .filter((i) => i.grams > 0 && MARKET_BY_ID.has(i.marketId))
        .map((i) => ({ ...i, m: MARKET_BY_ID.get(i.marketId)! })),
    [items],
  );
  const results = useMemo(() => {
    const q = normalize(query);
    if (q.length < 2) return [];
    return MARKET.filter((m) => normalize(m.name).includes(q)).slice(0, 8);
  }, [query]);
  const todayStr = today();

  return (
    <Screen>
      <Notice tone="soft" icon="sparkles-outline" title="O cardápio usa primeiro o que você tem">
        Itens da despensa ganham prioridade nas sugestões e saem da lista de compras. Quando você marca “Comi este prato”, o app dá baixa sozinho.
      </Notice>

      <Row gap="sm">
        <Button title="Foto ou nota fiscal" icon="camera-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/ia/foto', params: { mode: 'despensa' } })} />
        <Button title="Lista de compras" icon="cart-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/compras')} />
      </Row>

      <Field placeholder="Adicionar item: arroz, frango, ovos…" value={query} onChangeText={setQuery} icon="add-circle-outline" autoCorrect={false} />
      {results.length > 0 && (
        <Card padded={false} gap={0}>
          {results.map((m, i) => (
            <Pressable
              key={m.id}
              onPress={() => {
                setEditing(m);
                setQuery('');
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}
            >
              <Icon name="add" size={18} color="primary" />
              <Text variant="body" style={{ flex: 1 }}>
                {m.name}
              </Text>
              {items[m.id]?.grams ? <Badge label={`tem ${fmt(items[m.id].grams)}`} tone="soft" /> : <Text variant="caption" muted>{CAT_LABEL[m.cat]}</Text>}
            </Pressable>
          ))}
        </Card>
      )}

      {!list.length ? (
        <EmptyState icon="basket-outline" title="Despensa vazia" message="Adicione o que você tem em casa (ou fotografe a geladeira e os armários). Isso deixa o cardápio mais barato e realista." />
      ) : (
        CAT_ORDER.map((cat) => {
          const ls = list.filter((x) => x.m.cat === cat).sort((a, b) => a.m.name.localeCompare(b.m.name));
          if (!ls.length) return null;
          return (
            <Col key={cat} gap="xs">
              <Text variant="overline" muted>
                {CAT_LABEL[cat]}
              </Text>
              <Card padded={false} gap={0}>
                {ls.map((x, i) => {
                  const age = daysBetween(toISODate(new Date(x.updatedAt)), todayStr);
                  const old = x.m.shelfDays != null && age > x.m.shelfDays;
                  return (
                    <Pressable
                      key={x.marketId}
                      onPress={() => setEditing(x.m)}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: space.sm,
                        paddingHorizontal: space.lg,
                        paddingVertical: space.md,
                        borderTopWidth: i ? 1 : 0,
                        borderTopColor: colors.border,
                        backgroundColor: pressed ? colors.surfaceAlt : undefined,
                      })}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text variant="bodyStrong">{x.m.name}</Text>
                        <Text variant="caption" muted>
                          atualizado {age === 0 ? 'hoje' : age === 1 ? 'ontem' : `há ${age} dias`}
                        </Text>
                      </View>
                      {old && <Badge label="confira a validade" tone="warning" />}
                      <Text variant="bodyStrong">{fmt(x.grams)}</Text>
                    </Pressable>
                  );
                })}
              </Card>
            </Col>
          );
        })
      )}

      {list.length > 0 && (
        <Button
          title="Esvaziar despensa"
          variant="ghost"
          size="sm"
          icon="trash-outline"
          onPress={() => {
            const backup = usePantry.getState().items;
            usePantry.getState().replaceItems({});
            toast.info('Despensa esvaziada', { label: 'Desfazer', onPress: () => usePantry.getState().replaceItems(backup) });
          }}
          style={{ alignSelf: 'center' }}
        />
      )}

      <ItemSheet item={editing} grams={editing ? items[editing.id]?.grams ?? 0 : 0} onClose={() => setEditing(null)} />
    </Screen>
  );
}
