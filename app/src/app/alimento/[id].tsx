import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { today } from '@/core/dates';
import { householdMeasure, macrosFor, pluralize } from '@/core/food';
import { addItem } from '@/core/plate/compose';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { logFoods, priceFor, updateMealPlate, useCatalog } from '@/features/engine';
import { FoodPiece } from '@/features/plate/Piece';
import { useDiary } from '@/state/diary';
import { useFoods } from '@/state/foods';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { Badge, Button, Card, Chip, Col, Divider, EmptyState, IconButton, NumberField, Row, Screen, Slider, Stat, StatRow, Text, colors, dialog, space, toast } from '@/ui';

const SOURCE: Record<string, string> = { taco: 'Tabela TACO', usda: 'USDA', rotulo: 'Rótulo', calc: 'Calculado', user: 'Criado por você', off: 'Open Food Facts' };

export default function FoodDetail() {
  const router = useRouter();
  const p = useLocalSearchParams<{ id: string; date?: string; slot?: MealSlot; mode?: 'diario' | 'prato' }>();
  const date = p.date ?? today();
  const slot = (p.slot ?? 'almoco') as MealSlot;
  const mode = p.mode ?? 'diario';
  const { index } = useCatalog();
  const food = index.get(p.id);
  const starred = useFoods((s) => s.starred.includes(p.id));
  const toggleStar = useFoods((s) => s.toggleStar);
  const profile = useProfile((s) => s.profile);
  const patchProfile = useProfile((s) => s.patchProfile);
  const [grams, setGrams] = useState<number>(food?.portion[1] ?? 100);
  const measures = useMemo(() => {
    if (!food) return [];
    const list = [...food.measures];
    if (food.unit && !list.some((m) => m.label === food.unit!.label)) list.unshift({ label: food.unit.label, g: food.unit.g });
    return list;
  }, [food]);

  if (!food) return <EmptyState icon="help-circle-outline" title="Alimento não encontrado" />;

  const m = macrosFor(food, grams);
  const hm = householdMeasure(food, grams);
  const disliked = profile?.dislikes.includes(food.id) ?? false;
  const max = Math.max(food.portion[2] * 2, 300);

  const confirm = () => {
    if (mode === 'prato') {
      const plate = usePlans.getState().days[date]?.meals.find((x) => x.slot === slot)?.plate;
      if (plate) updateMealPlate(date, slot, addItem(plate, food.id, { catalog: index, price: priceFor }, grams));
      toast.success('Adicionado ao prato');
      router.dismiss(2);
      return;
    }
    const ids = logFoods([{ food, grams }], date, slot, 'manual');
    toast.success(`${food.name.split(',')[0]} em ${MEAL_LABEL[slot]}`, { label: 'Desfazer', onPress: () => ids.forEach((id) => useDiary.getState().remove(id)) });
    router.back();
  };

  return (
    <Screen
      footer={
        <Button
          title={mode === 'prato' ? `Colocar ${grams} g no prato` : `Adicionar ${grams} g em ${MEAL_LABEL[slot]}`}
          icon="add-circle"
          size="lg"
          full
          disabled={grams <= 0}
          onPress={confirm}
        />
      }
    >
      <Stack.Screen
        options={{
          title: 'Alimento',
          headerRight: () => <IconButton icon={starred ? 'star' : 'star-outline'} color={starred ? colors.accent : colors.text} label="Favoritar" onPress={() => toggleStar(food.id)} />,
        }}
      />
      <Row gap="md" align="center">
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <FoodPiece shape={food.look.shape} color={food.look.color} accent={food.look.accent} seed={food.id} size={60} />
        </View>
        <Col flex={1} gap={4}>
          <Text variant="h2">{food.name}</Text>
          <Row gap="sm" wrap>
            {food.brand && <Badge label={food.brand} tone="neutral" />}
            <Badge label={SOURCE[food.source] ?? food.source} tone="info" />
            {disliked && <Badge label="Você não come" tone="danger" />}
          </Row>
        </Col>
      </Row>

      <Card gap={space.md}>
        <Text variant="h3">Quanto?</Text>
        <Row gap="sm" wrap>
          {measures.map((ms) => (
            <Chip key={ms.label} size="sm" label={`1 ${ms.label} (${ms.g} g)`} selected={grams === ms.g} onPress={() => setGrams(ms.g)} />
          ))}
          <Chip size="sm" label={`Porção típica (${food.portion[1]} g)`} selected={grams === food.portion[1]} onPress={() => setGrams(food.portion[1])} />
        </Row>
        <Row gap="md" align="flex-end">
          <View style={{ flex: 1 }}>
            <NumberField label="Gramas" value={grams} onChangeValue={(v) => setGrams(Math.max(0, Math.min(2000, v ?? 0)))} suffix="g" />
          </View>
          {food.unit && (
            <Row gap={0}>
              <IconButton icon="remove-circle-outline" label="Menos" onPress={() => setGrams((g) => Math.max(0, g - food.unit!.g))} />
              <IconButton icon="add-circle-outline" label="Mais" onPress={() => setGrams((g) => g + food.unit!.g)} />
            </Row>
          )}
        </Row>
        <Slider value={Math.min(grams, max)} min={0} max={max} step={food.step} marks={[food.portion[1]]} onChange={setGrams} />
        {hm && (
          <Text variant="small" muted>
            ≈ {hm.text}
            {food.unit && hm.count > 1 ? ` (${pluralize(food.unit.label)})` : ''}
          </Text>
        )}
      </Card>

      <Card gap={space.md}>
        <StatRow>
          <Stat value={`${Math.round(m.kcal)}`} unit="kcal" label="Calorias" color={colors.kcal} />
          <Stat value={m.protein.toFixed(1).replace('.', ',')} unit="g" label="Proteína" color={colors.protein} />
          <Stat value={m.carbs.toFixed(1).replace('.', ',')} unit="g" label="Carboidratos" color={colors.carbs} />
          <Stat value={m.fat.toFixed(1).replace('.', ',')} unit="g" label="Gorduras" color={colors.fat} />
          <Stat value={m.fiber.toFixed(1).replace('.', ',')} unit="g" label="Fibras" color={colors.fiber} />
        </StatRow>
        <Divider />
        <Text variant="caption" muted>
          Em 100 g: {Math.round(food.per100.kcal)} kcal · proteína {food.per100.p} g · carboidratos {food.per100.c} g · gorduras {food.per100.f} g · fibras {food.per100.fib} g
          {food.ref ? `\nReferência: ${food.ref}` : ''}
        </Text>
      </Card>

      <Row gap="sm" wrap>
        <Button
          title={disliked ? 'Voltar a sugerir' : 'Não gosto (não sugerir)'}
          variant="ghost"
          size="sm"
          icon={disliked ? 'thumbs-up-outline' : 'thumbs-down-outline'}
          onPress={async () => {
            if (!profile) return;
            if (disliked) {
              patchProfile({ dislikes: profile.dislikes.filter((d) => d !== food.id) });
              return;
            }
            if (await dialog.confirm('Não sugerir mais?', `"${food.name}" sai das sugestões do cardápio. Você ainda pode registrar quando comer.`)) {
              patchProfile({ dislikes: [...profile.dislikes, food.id] });
            }
          }}
        />
        {food.custom && (
          <Button
            title="Apagar alimento"
            variant="danger"
            size="sm"
            icon="trash-outline"
            onPress={async () => {
              if (await dialog.confirm('Apagar este alimento?', 'Os registros antigos continuam no diário.', { danger: true, confirm: 'Apagar' })) {
                useFoods.getState().removeCustom(food.id);
                router.back();
              }
            }}
          />
        )}
      </Row>
    </Screen>
  );
}
