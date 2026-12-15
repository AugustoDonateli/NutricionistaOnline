import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { today } from '@/core/dates';
import { householdMeasure, slotKind } from '@/core/food';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { placePlateIn, useCatalog } from '@/features/engine';
import { PlateView } from '@/features/plate/PlateView';
import { live } from '@/state/persist';
import { usePlans, type FavoriteMeal } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { Badge, Button, Card, Col, EmptyState, MacroLine, Row, Screen, Sheet, Text, dialog, space, toast } from '@/ui';

const KIND_LABEL: Record<string, string> = { cafe: 'Café da manhã', lanche: 'Lanche', almoco: 'Almoço', jantar: 'Jantar', ceia: 'Ceia' };

export default function Favorites() {
  const router = useRouter();
  const { index } = useCatalog();
  const favorites = usePlans((s) => s.favorites);
  const repeat = usePlans((s) => s.repeat);
  const profile = useProfile((s) => s.profile);
  const slots = slotsForMeals(profile?.mealsPerDay ?? 5);
  const list = useMemo(() => live(favorites).sort((a, b) => b.createdAt - a.createdAt), [favorites]);
  const [using, setUsing] = useState<{ fav: FavoriteMeal; mode: 'hoje' | 'repetir' } | null>(null);

  const repeatedIn = (id: string) => (Object.entries(repeat) as [MealSlot, string][]).filter(([, f]) => f === id).map(([s]) => s);
  const compatible = (fav: FavoriteMeal) => {
    const c = slots.filter((s) => slotKind(s) === fav.kind);
    return c.length ? c : slots;
  };

  return (
    <Screen>
      {!list.length ? (
        <EmptyState
          icon="heart-outline"
          title="Nenhuma favorita ainda"
          message="No montador de prato, toque em “Favoritar” nas refeições que você curtiu. Depois dá para usar de novo ou repetir todo dia (o app reajusta as porções à meta)."
          action={<Button title="Abrir o montador" onPress={() => router.push({ pathname: '/prato/[date]/[slot]', params: { date: today(), slot: 'almoco' } })} />}
        />
      ) : (
        <Text variant="small" muted>
          As porções são reajustadas automaticamente para a meta de cada refeição.
        </Text>
      )}

      {list.map((f) => {
        const rep = repeatedIn(f.id);
        return (
          <Card key={f.id} gap={space.md}>
            <Row gap="md" align="flex-start">
              <PlateView items={f.plate.items} container={f.plate.container} catalog={index} size={92} seed={f.id} />
              <Col flex={1} gap={4}>
                <Text variant="bodyStrong" numberOfLines={2}>
                  {f.name}
                </Text>
                <Row gap="xs" wrap>
                  <Badge label={KIND_LABEL[f.kind] ?? f.kind} tone="neutral" />
                  {rep.map((s) => (
                    <Badge key={s} label={`Todo dia no ${MEAL_LABEL[s].toLowerCase()}`} tone="accent" icon="repeat" />
                  ))}
                </Row>
                <MacroLine m={f.plate.totals} size="caption" muted />
                <Text variant="caption" muted numberOfLines={3}>
                  {f.plate.items
                    .map((it) => {
                      const food = index.get(it.foodId);
                      if (!food) return null;
                      const hm = householdMeasure(food, it.grams);
                      return `${hm ? hm.text : `${it.grams} g`} ${food.name.toLowerCase()}`;
                    })
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Col>
            </Row>
            <Row gap="sm" wrap>
              <Button title="Usar hoje" size="sm" icon="restaurant-outline" onPress={() => setUsing({ fav: f, mode: 'hoje' })} />
              {rep.length ? (
                <Button
                  title="Parar de repetir"
                  size="sm"
                  variant="secondary"
                  icon="close"
                  onPress={() => {
                    for (const s of rep) usePlans.getState().setRepeat(s, null);
                    toast.info('Não repete mais. Os próximos cardápios voltam a variar.');
                  }}
                />
              ) : (
                <Button title="Repetir todo dia" size="sm" variant="secondary" icon="repeat" onPress={() => setUsing({ fav: f, mode: 'repetir' })} />
              )}
              <View style={{ flex: 1 }} />
              <Button
                title="Apagar"
                size="sm"
                variant="ghost"
                icon="trash-outline"
                onPress={async () => {
                  if (await dialog.confirm('Apagar esta favorita?', f.name, { confirm: 'Apagar', danger: true })) usePlans.getState().removeFavorite(f.id);
                }}
              />
            </Row>
          </Card>
        );
      })}

      <Sheet
        visible={!!using}
        onClose={() => setUsing(null)}
        title={using?.mode === 'repetir' ? 'Repetir em qual refeição?' : 'Usar em qual refeição de hoje?'}
        subtitle={using?.mode === 'repetir' ? 'Vale para os próximos cardápios gerados' : 'Substitui a sugestão do cardápio'}
      >
        <Col gap="sm">
          {using &&
            compatible(using.fav).map((s) => (
              <Button
                key={s}
                title={MEAL_LABEL[s]}
                variant="secondary"
                onPress={() => {
                  const fav = using.fav;
                  if (using.mode === 'hoje') {
                    placePlateIn(today(), s, fav.plate);
                    toast.success(`${MEAL_LABEL[s]} de hoje atualizado`);
                    setUsing(null);
                    router.push({ pathname: '/prato/[date]/[slot]', params: { date: today(), slot: s } });
                  } else {
                    usePlans.getState().setRepeat(s, fav.id);
                    toast.success(`Repete todo dia no ${MEAL_LABEL[s].toLowerCase()}. Gere a semana de novo para aplicar.`, {
                      label: 'Ver cardápio',
                      onPress: () => router.push('/cardapio'),
                    });
                    setUsing(null);
                  }
                }}
              />
            ))}
        </Col>
      </Sheet>
    </Screen>
  );
}
