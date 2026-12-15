import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { formatDayMonth, today, weekdayName } from '@/core/dates';
import { MEAL_LABEL } from '@/core/types';
import { useDay, nextMealSlot } from '@/features/day';
import { streak } from '@/features/engine';
import { checkinDue } from '@/features/checkin';
import { MealCard } from '@/features/meals/MealCard';
import { uid } from '@/lib/id';
import { useDiary } from '@/state/diary';
import { live } from '@/state/persist';
import { useProgress } from '@/state/progress';
import { Badge, Button, Card, Col, IconButton, KcalRing, MacroBars, NumberField, ProgressBar, Row, Screen, SectionHeader, Text, colors, space, toast } from '@/ui';

function WaterCard({ date, goalMl }: { date: string; goalMl: number }) {
  const ml = useDiary((s) => s.water[date] ?? 0);
  const add = useDiary((s) => s.addWater);
  return (
    <Card gap={space.sm}>
      <Row justify="space-between">
        <Text variant="h3">Água</Text>
        <Text variant="small" muted>
          {(ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} de {(goalMl / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L
        </Text>
      </Row>
      <ProgressBar value={ml} max={goalMl} color={colors.water} />
      <Row gap="sm">
        <Button title="+ 1 copo (250 ml)" size="sm" variant="soft" onPress={() => add(date, 250)} />
        <Button title="+ 500 ml" size="sm" variant="soft" onPress={() => add(date, 500)} />
        {ml > 0 && <IconButton icon="remove-circle-outline" label="Tirar 250 ml" onPress={() => add(date, -250)} />}
      </Row>
    </Card>
  );
}

function WeighInCard({ date }: { date: string }) {
  const weights = useProgress((s) => s.weights);
  const addWeight = useProgress((s) => s.addWeight);
  const [kg, setKg] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const list = live(weights).sort((a, b) => a.date.localeCompare(b.date));
  const todayW = list.find((w) => w.date === date);
  if (todayW || hidden) return null;
  const last = list[list.length - 1];
  return (
    <Card tone="outline" gap={space.sm}>
      <Row justify="space-between">
        <Text variant="h3">Peso de hoje</Text>
        <IconButton icon="close" size={18} label="Agora não" onPress={() => setHidden(true)} />
      </Row>
      <Text variant="small" muted>
        Pese-se ao acordar, depois do banheiro. O app usa a média da tendência, então as oscilações do dia a dia não atrapalham.
      </Text>
      <Row gap="sm" align="flex-end">
        <View style={{ flex: 1 }}>
          <NumberField value={kg} onChangeValue={setKg} decimals={1} suffix="kg" placeholder={last ? String(last.kg).replace('.', ',') : '70,0'} />
        </View>
        <Button
          title="Salvar"
          disabled={!kg || kg < 30 || kg > 300}
          onPress={() => {
            addWeight({ id: uid(), date, kg: kg! });
            toast.success('Peso registrado');
          }}
        />
      </Row>
    </Card>
  );
}

export default function Today() {
  const router = useRouter();
  const date = today();
  const day = useDay(date);
  const entries = useDiary((s) => s.entries);
  const days = useMemo(() => streak(entries), [entries]);
  const checkins = useProgress((s) => s.checkins);
  const goalsRef = day?.goals;
  const due = useMemo(() => checkinDue(), [checkins, goalsRef]);
  if (!day) return null;
  const { targets, meals, mealTargets, entries: dayEntries, followed, training } = day;
  const slots = mealTargets.map((m) => m.slot);
  const done = (s: (typeof slots)[number]) => !!followed[s] || (dayEntries.bySlot.get(s)?.length ?? 0) > 0;
  const next = nextMealSlot(slots, done);
  const consumed = dayEntries.totals;
  const wd = weekdayName(date);

  return (
    <Screen
      safeTop
      title="Hoje"
      subtitle={`${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${formatDayMonth(date)}${training ? ' · dia de treino' : ' · descanso'}`}
      headerRight={<IconButton icon="person-circle-outline" size={28} label="Perfil" onPress={() => router.push('/perfil')} />}
    >
      <Card gap={space.lg}>
        <Row gap="lg" align="center" wrap>
          <KcalRing consumed={consumed.kcal} target={targets.kcal} />
          <Col flex={1} gap="sm" style={{ minWidth: 180 }}>
            <Row justify="space-between">
              <Text variant="small" muted>
                Comido
              </Text>
              <Text variant="bodyStrong">{Math.round(consumed.kcal).toLocaleString('pt-BR')} kcal</Text>
            </Row>
            <Row justify="space-between">
              <Text variant="small" muted>
                Meta do dia
              </Text>
              <Text variant="bodyStrong">{targets.kcal.toLocaleString('pt-BR')} kcal</Text>
            </Row>
            {days > 1 && <Badge label={`${days} dias seguidos registrando`} tone="accent" icon="flame" />}
          </Col>
        </Row>
        <MacroBars consumed={consumed} target={targets} />
      </Card>

      {due && (
        <Card tone="accent" onPress={() => router.push('/checkin')}>
          <Row gap="md">
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              Seu ajuste da semana está pronto. Veja como foi e o que muda.
            </Text>
            <Button title="Ver" size="sm" variant="accent" onPress={() => router.push('/checkin')} />
          </Row>
        </Card>
      )}

      <WeighInCard date={date} />

      {next && (
        <>
          <SectionHeader title={`Próxima: ${MEAL_LABEL[next]}`} icon="time-outline" />
          <MealCard
            date={date}
            slot={next}
            meal={meals.find((m) => m.slot === next)}
            target={day.byTarget.get(next)?.targets}
            entries={dayEntries.bySlot.get(next) ?? []}
            followed={!!followed[next]}
            highlight
          />
        </>
      )}

      <SectionHeader title="Refeições do dia" icon="restaurant-outline" action={<Button title="Cardápio" variant="ghost" size="sm" iconRight="chevron-forward" onPress={() => router.push('/cardapio')} />} />
      {slots
        .filter((s) => s !== next)
        .map((s) => (
          <MealCard
            key={s}
            date={date}
            slot={s}
            meal={meals.find((m) => m.slot === s)}
            target={day.byTarget.get(s)?.targets}
            entries={dayEntries.bySlot.get(s) ?? []}
            followed={!!followed[s]}
            compact
          />
        ))}

      <WaterCard date={date} goalMl={targets.waterMl} />
    </Screen>
  );
}
