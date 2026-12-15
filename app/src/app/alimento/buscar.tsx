import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { today } from '@/core/dates';
import type { Food } from '@/core/food';
import { householdMeasure, macrosFor } from '@/core/food';
import { addItem } from '@/core/plate/compose';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { logFoods, priceFor, updateMealPlate, useCatalog } from '@/features/engine';
import { nextMealSlot } from '@/features/day';
import { useDiary } from '@/state/diary';
import { useFoods } from '@/state/foods';
import { live } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { Button, Card, ChipGroup, Divider, EmptyState, Field, IconButton, ListItem, Row, Screen, SectionHeader, Text, colors, space, toast } from '@/ui';

export function FoodRow({ food, onPress, onQuickAdd }: { food: Food; onPress: () => void; onQuickAdd?: () => void }) {
  const typical = food.portion[1];
  const m = macrosFor(food, typical);
  const hm = householdMeasure(food, typical);
  return (
    <ListItem
      title={food.brand ? `${food.name} · ${food.brand}` : food.name}
      subtitle={`${hm ? hm.text + ' · ' : ''}${typical} g → ${Math.round(m.kcal)} kcal · P ${Math.round(m.protein)} g`}
      left={<View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: food.look.color, borderWidth: 1, borderColor: colors.borderStrong }} />}
      right={onQuickAdd ? <IconButton icon="add-circle" color={colors.primary} label={`Adicionar ${food.name}`} onPress={onQuickAdd} /> : undefined}
      onPress={onPress}
    />
  );
}

export default function SearchFood() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; slot?: MealSlot; mode?: 'diario' | 'prato' }>();
  const date = params.date ?? today();
  const mode = params.mode ?? 'diario';
  const profile = useProfile((s) => s.profile);
  const slots = slotsForMeals(profile?.mealsPerDay ?? 5);
  const entries = useDiary((s) => s.entries);
  const [slot, setSlot] = useState<MealSlot>(
    params.slot ?? nextMealSlot(slots, (s) => live(entries).some((e) => e.date === date && e.slot === s)) ?? 'almoco',
  );
  const [q, setQ] = useState('');
  const { index, search } = useCatalog();
  const recents = useFoods((s) => s.recents);
  const starred = useFoods((s) => s.starred);
  const results = useMemo(() => (q.trim().length >= 2 ? search.search(q, 40, (f) => (starred.includes(f.id) ? 15 : 0) + (recents.includes(f.id) ? 8 : 0)) : []), [q, search, starred, recents]);

  const open = (f: Food) => router.push({ pathname: '/alimento/[id]', params: { id: f.id, date, slot, mode } });
  const quickAdd = (f: Food) => {
    if (mode === 'prato') {
      const plate = usePlans.getState().days[date]?.meals.find((m) => m.slot === slot)?.plate;
      if (plate) updateMealPlate(date, slot, addItem(plate, f.id, { catalog: index, price: priceFor }));
      toast.success(`${f.name} no prato`);
      router.back();
      return;
    }
    const ids = logFoods([{ food: f, grams: f.portion[1] }], date, slot, 'manual');
    toast.success(`${f.name} em ${MEAL_LABEL[slot]}`, { label: 'Desfazer', onPress: () => ids.forEach((id) => useDiary.getState().remove(id)) });
  };

  const recentFoods = recents.map((id) => index.get(id)).filter((f): f is Food => !!f).slice(0, 12);
  const starredFoods = starred.map((id) => index.get(id)).filter((f): f is Food => !!f);

  return (
    <Screen>
      <Stack.Screen options={{ title: mode === 'prato' ? 'Colocar no prato' : 'Adicionar alimento' }} />
      {mode === 'diario' && <ChipGroup size="sm" options={slots.map((s) => ({ value: s, label: MEAL_LABEL[s] }))} value={slot} onChange={setSlot} />}
      <Field icon="search" placeholder="Buscar: arroz, frango, banana, whey…" value={q} onChangeText={setQ} autoFocus autoCorrect={false} returnKeyType="search" />

      {mode === 'diario' && !q && (
        <Row gap="sm" wrap>
          <Button title="Código de barras" icon="barcode-outline" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/scanner', params: { date, slot } })} />
          <Button title="Escrever com IA" icon="sparkles-outline" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/ia/texto', params: { date, slot } })} />
          <Button title="Foto" icon="camera-outline" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/ia/foto', params: { date, slot, mode: 'prato' } })} />
          <Button title="Criar alimento" icon="create-outline" size="sm" variant="ghost" onPress={() => router.push({ pathname: '/alimento/novo', params: { date, slot } })} />
        </Row>
      )}

      {q.trim().length >= 2 ? (
        results.length ? (
          <Card gap={0}>
            {results.map((f, i) => (
              <View key={f.id}>
                {i > 0 && <Divider />}
                <FoodRow food={f} onPress={() => open(f)} onQuickAdd={() => quickAdd(f)} />
              </View>
            ))}
          </Card>
        ) : (
          <EmptyState
            icon="search"
            title="Nada encontrado"
            message="Tente outro nome, use o código de barras ou crie o alimento com os dados do rótulo."
            action={<Button title="Criar alimento" icon="add" onPress={() => router.push({ pathname: '/alimento/novo', params: { date, slot, name: q } })} />}
          />
        )
      ) : (
        <>
          {starredFoods.length > 0 && (
            <>
              <SectionHeader title="Favoritos" icon="star-outline" />
              <Card gap={0}>
                {starredFoods.map((f, i) => (
                  <View key={f.id}>
                    {i > 0 && <Divider />}
                    <FoodRow food={f} onPress={() => open(f)} onQuickAdd={() => quickAdd(f)} />
                  </View>
                ))}
              </Card>
            </>
          )}
          <SectionHeader title="Usados recentemente" icon="time-outline" />
          {recentFoods.length ? (
            <Card gap={0}>
              {recentFoods.map((f, i) => (
                <View key={f.id}>
                  {i > 0 && <Divider />}
                  <FoodRow food={f} onPress={() => open(f)} onQuickAdd={() => quickAdd(f)} />
                </View>
              ))}
            </Card>
          ) : (
            <Text variant="small" muted style={{ paddingHorizontal: space.xs }}>
              Os alimentos que você registrar aparecem aqui para adicionar com um toque.
            </Text>
          )}
          <Text variant="caption" faint>
            Base de alimentos: Tabela Brasileira de Composição de Alimentos (TACO/Unicamp), complementada com rótulos e USDA.
          </Text>
        </>
      )}
    </Screen>
  );
}
