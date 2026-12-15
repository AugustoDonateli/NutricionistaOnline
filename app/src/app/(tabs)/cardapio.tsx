import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { addDays, formatDayMonth, today, weekDates, weekStart, weekdayName } from '@/core/dates';
import { sumMacros } from '@/core/food';
import { useDay } from '@/features/day';
import { ensurePlans, generateDay, generateWeek } from '@/features/engine';
import { isTrainingDay } from '@/features/goals';
import { MealCard } from '@/features/meals/MealCard';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { Badge, Button, Card, Col, Icon, IconButton, ListItem, MacroLine, Row, Screen, SectionHeader, Text, colors, dialog, radius, space, toast } from '@/ui';

function DayPill({ date, selected, onPress }: { date: string; selected: boolean; onPress: () => void }) {
  const profile = useProfile((s) => s.profile);
  const plan = usePlans((s) => s.days[date]);
  const isToday = date === today();
  const training = profile ? isTrainingDay(profile, date) : false;
  const followed = plan && !plan.deleted ? Object.values(plan.followed).filter(Boolean).length : 0;
  const total = plan && !plan.deleted ? plan.meals.length : 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${weekdayName(date)} ${formatDayMonth(date)}`}
      style={{
        width: 52,
        paddingVertical: space.sm,
        borderRadius: radius.lg,
        alignItems: 'center',
        gap: 3,
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: isToday && !selected ? 2 : 1,
        borderColor: isToday && !selected ? colors.primary : colors.border,
      }}
    >
      <Text variant="caption" style={{ color: selected ? '#fff' : colors.textMuted, textTransform: 'capitalize' }}>
        {weekdayName(date, true)}
      </Text>
      <Text variant="h3" style={{ color: selected ? '#fff' : colors.text }}>
        {Number(date.slice(8, 10))}
      </Text>
      <Row gap={3} style={{ height: 12 }}>
        {training && <Icon name="barbell" size={11} color={selected ? '#fff' : 'accent'} />}
        {total > 0 && followed === total ? (
          <Icon name="checkmark-circle" size={11} color={selected ? '#fff' : 'primary'} />
        ) : total > 0 ? (
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: selected ? '#fff' : colors.primary, opacity: 0.6 }} />
        ) : null}
      </Row>
    </Pressable>
  );
}

export default function Menu() {
  const router = useRouter();
  const [week, setWeek] = useState(() => weekStart(today()));
  const [date, setDate] = useState(today());
  const dates = useMemo(() => weekDates(week), [week]);
  const day = useDay(date);
  const favCount = usePlans((s) => Object.values(s.favorites).filter((f) => !f.deleted).length);

  // Gera os dias da semana que faltam, já variando os pratos entre si.
  useEffect(() => {
    const from = dates.filter((d) => d >= today());
    if (from.length) ensurePlans(from);
  }, [dates]);

  if (!day) return null;
  const planned = day.meals.length ? sumMacros(day.meals.map((m) => m.plate.totals)) : null;
  const cost = day.meals.reduce((s, m) => s + (m.plate.cost ?? 0), 0);
  const past = date < today();

  const regenerateDay = async () => {
    const ok = await dialog.confirm('Gerar outro cardápio para este dia?', 'Refeições travadas e as que você já comeu continuam.', { confirm: 'Gerar', icon: 'shuffle' });
    if (!ok) return;
    generateDay(date, { keepLocked: true, variant: Math.floor(Math.random() * 1000) + 1 });
    toast.success('Cardápio novo');
  };

  const regenerateWeek = async () => {
    const from = dates.filter((d) => d >= today());
    if (!from.length) return;
    const ok = await dialog.confirm('Refazer a semana?', `Gera novos pratos de ${weekdayName(from[0])} a domingo, variando entre os dias. Refeições travadas e as já registradas ficam.`, {
      confirm: 'Refazer',
      icon: 'calendar',
    });
    if (!ok) return;
    generateWeek(from);
    toast.success('Semana refeita');
  };

  return (
    <Screen title="Cardápio" subtitle={`Semana de ${formatDayMonth(dates[0])} a ${formatDayMonth(dates[6])}`} safeTop headerRight={<IconButton icon="calendar-outline" label="Refazer a semana" onPress={regenerateWeek} />}>
      <Row gap="xs">
        <IconButton icon="chevron-back" label="Semana anterior" onPress={() => setWeek(addDays(week, -7))} size={18} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, flexGrow: 1, justifyContent: 'space-between' }} style={{ flex: 1 }}>
          {dates.map((d) => (
            <DayPill key={d} date={d} selected={d === date} onPress={() => setDate(d)} />
          ))}
        </ScrollView>
        <IconButton icon="chevron-forward" label="Próxima semana" onPress={() => setWeek(addDays(week, 7))} size={18} />
      </Row>

      <Card gap={space.sm}>
        <Row justify="space-between">
          <Col gap={2}>
            <Text variant="h3" style={{ textTransform: 'capitalize' }}>
              {date === today() ? 'Hoje' : weekdayName(date)}, {formatDayMonth(date)}
            </Text>
            <Text variant="caption" muted>
              Meta: {Math.round(day.targets.kcal)} kcal · {Math.round(day.targets.protein)} g de proteína
            </Text>
          </Col>
          <Badge label={day.training ? 'Dia de treino' : 'Descanso'} tone={day.training ? 'accent' : 'neutral'} icon={day.training ? 'barbell' : 'bed-outline'} />
        </Row>
        {planned && (
          <Row justify="space-between" wrap gap="sm">
            <Text variant="small">
              Cardápio: <Text variant="small" weight="semibold">{Math.round(planned.kcal)} kcal</Text>
            </Text>
            <MacroLine m={planned} />
          </Row>
        )}
        {cost > 0 && (
          <Text variant="caption" muted>
            Custo estimado do dia: R$ {cost.toFixed(2).replace('.', ',')}
          </Text>
        )}
        {!past && <Button title="Gerar outro cardápio para o dia" icon="shuffle" variant="soft" size="sm" onPress={regenerateDay} style={{ alignSelf: 'flex-start' }} />}
      </Card>

      {day.meals.map((m) => (
        <MealCard
          key={m.slot}
          date={date}
          slot={m.slot}
          meal={m}
          target={day.byTarget.get(m.slot)?.targets}
          entries={day.entries.bySlot.get(m.slot) ?? []}
          followed={!!day.followed[m.slot]}
          compact
        />
      ))}

      <SectionHeader title="Planejamento" icon="cart-outline" />
      <Card padded={false} gap={0}>
        <ListItem icon="cart-outline" title="Lista de compras" subtitle="Calculada a partir do cardápio, descontando a despensa" chevron onPress={() => router.push('/compras')} />
        <ListItem icon="basket-outline" title="Minha despensa" subtitle="O que você tem em casa entra primeiro no cardápio" chevron onPress={() => router.push('/despensa')} />
        <ListItem icon="heart-outline" title="Refeições favoritas" subtitle={favCount ? `${favCount} salvas · repita todo dia se quiser` : 'Salve pratos que você curtiu no montador'} chevron onPress={() => router.push('/favoritos')} />
      </Card>
    </Screen>
  );
}
