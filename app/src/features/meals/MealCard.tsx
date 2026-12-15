import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { householdMeasure, sumMacros } from '@/core/food';
import type { PlannedMeal } from '@/core/planner';
import { MEAL_DEFAULT_TIME, MEAL_LABEL, type Macros, type MealSlot } from '@/core/types';
import type { LogEntry } from '@/state/diary';
import { Badge, Button, Card, Col, Icon, MacroLine, Row, Text, colors, space, toast } from '@/ui';
import { followMeal, unfollowMeal, useCatalog } from '../engine';
import { formatTime } from '../day';
import { PlateView } from '../plate/PlateView';

export function MealCard({
  date,
  slot,
  meal,
  target,
  entries,
  followed,
  compact,
  highlight,
}: {
  date: string;
  slot: MealSlot;
  meal?: PlannedMeal;
  target?: Macros;
  entries: LogEntry[];
  followed: boolean;
  compact?: boolean;
  highlight?: boolean;
}) {
  const router = useRouter();
  const { index } = useCatalog();
  const logged = entries.length > 0;
  const loggedTotals = logged ? sumMacros(entries.map((e) => e.macros)) : null;
  const extra = entries.filter((e) => e.source !== 'plano');
  const open = () => router.push({ pathname: '/prato/[date]/[slot]', params: { date, slot } });

  return (
    <Card gap={space.md} style={highlight ? { borderWidth: 2, borderColor: colors.primary } : undefined}>
      <Row justify="space-between" align="flex-start">
        <Col gap={2} flex={1}>
          <Row gap="sm">
            <Text variant="h3">{MEAL_LABEL[slot]}</Text>
            {meal?.tag === 'pre' && <Badge label="Pré-treino" tone="accent" icon="flash" />}
            {meal?.tag === 'pos' && <Badge label="Pós-treino" tone="info" icon="barbell" />}
            {meal?.locked && <Icon name="lock-closed" size={14} color="textFaint" />}
          </Row>
          <Text variant="caption" muted>
            {formatTime(MEAL_DEFAULT_TIME[slot])}
            {target ? ` · meta ${Math.round(target.kcal)} kcal · ${Math.round(target.protein)} g de proteína` : ''}
          </Text>
        </Col>
        {followed ? <Badge label="Feito" icon="checkmark" /> : logged ? <Badge label="Registrado" tone="info" icon="create" /> : null}
      </Row>

      {meal && (
        <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`Abrir ${MEAL_LABEL[slot]} no montador`}>
          <Row gap="md" align="center">
            <View style={{ opacity: followed ? 0.55 : 1 }}>
              <PlateView items={meal.plate.items} container={meal.plate.container} catalog={index} size={compact ? 96 : 122} seed={`${date}${slot}`} />
            </View>
            <Col flex={1} gap={3}>
              {meal.plate.items.slice(0, compact ? 4 : 7).map((it, i) => {
                const f = index.get(it.foodId);
                if (!f) return null;
                const hm = householdMeasure(f, it.grams);
                return (
                  <Text key={i} variant="small" numberOfLines={1}>
                    <Text variant="small" weight="semibold">
                      {hm ? hm.text : `${it.grams} g`}
                    </Text>{' '}
                    {f.name.split(',')[0].toLowerCase()}
                  </Text>
                );
              })}
              {meal.plate.items.length > (compact ? 4 : 7) && (
                <Text variant="caption" faint>
                  + {meal.plate.items.length - (compact ? 4 : 7)} itens
                </Text>
              )}
            </Col>
          </Row>
        </Pressable>
      )}
      {meal && <MacroLine m={meal.plate.totals} muted />}

      {extra.length > 0 && (
        <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: space.sm, gap: 2 }}>
          <Text variant="caption" muted>
            Você registrou
          </Text>
          {extra.map((e) => (
            <Row key={e.id} justify="space-between">
              <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
                {e.name}
              </Text>
              <Text variant="small" muted>
                {e.foodId === 'rapido' ? '' : `${e.grams} g · `}
                {Math.round(e.macros.kcal)} kcal
              </Text>
            </Row>
          ))}
          {loggedTotals && (
            <Text variant="caption" muted>
              Total registrado: {Math.round(loggedTotals.kcal)} kcal · P {Math.round(loggedTotals.protein)} g
            </Text>
          )}
        </View>
      )}

      <Row gap="sm" wrap>
        {meal && !followed && (
          <Button
            title="Comi este prato"
            icon="checkmark-circle"
            size="sm"
            onPress={() => {
              followMeal(date, slot);
              toast.success(`${MEAL_LABEL[slot]} registrado`, { label: 'Desfazer', onPress: () => unfollowMeal(date, slot) });
            }}
          />
        )}
        {meal && followed && <Button title="Desfazer" variant="ghost" size="sm" icon="arrow-undo" onPress={() => unfollowMeal(date, slot)} />}
        {meal && <Button title="Montar" variant="secondary" size="sm" icon="grid-outline" onPress={open} />}
        <Button
          title={meal ? 'Comi outra coisa' : 'Registrar'}
          variant="ghost"
          size="sm"
          icon="add"
          onPress={() => router.push({ pathname: '/alimento/buscar', params: { date, slot } })}
        />
      </Row>
    </Card>
  );
}
