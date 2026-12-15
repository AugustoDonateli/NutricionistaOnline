import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addDays, formatDayMonth, today, weekdayName } from '@/core/dates';
import { GOAL_LABEL } from '@/core/nutrition/targets';
import { checkinDue } from '@/features/checkin';
import { streak } from '@/features/engine';
import { LineChart } from '@/features/progress/LineChart';
import { progressSummary } from '@/features/progress/summary';
import { useDiary } from '@/state/diary';
import { live } from '@/state/persist';
import { useProfile } from '@/state/profile';
import { MEASURE_FIELDS, MEASURE_LABEL, useProgress } from '@/state/progress';
import { Badge, Button, Card, Col, EmptyState, ListItem, Notice, Row, Screen, SectionHeader, Segmented, Stat, StatRow, Text, colors, radius, space } from '@/ui';

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), d)}`;

const REASON: Record<string, string> = { inicio: 'Início do plano', perfil: 'Perfil atualizado', manual: 'Ajuste manual', ajuste: 'Ajuste semanal' };

/** Barras dos últimos 7 dias: calorias consumidas em relação à meta (a linha marca a meta). */
function WeekBars({ week }: { week: ReturnType<typeof progressSummary>['week'] }) {
  const H = 86;
  return (
    <Row gap="xs" align="flex-end" style={{ height: H + 34 }}>
      {week.map((d) => {
        const ratio = d.target ? d.kcal / d.target : 0;
        const h = Math.min(1.3, ratio) * (H / 1.3);
        const ok = ratio >= 0.85 && ratio <= 1.1;
        const isToday = d.date === today();
        return (
          <Col key={d.date} flex={1} align="center" gap={4} accessibilityLabel={`${weekdayName(d.date)}: ${Math.round(d.kcal)} de ${Math.round(d.target)} kcal`}>
            <View style={{ height: H, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
              <View style={{ position: 'absolute', bottom: H / 1.3 - 1, left: 2, right: 2, height: 2, backgroundColor: colors.borderStrong }} />
              <View
                style={{
                  width: '62%',
                  height: d.logged ? Math.max(4, h) : 4,
                  borderTopLeftRadius: 4,
                  borderTopRightRadius: 4,
                  backgroundColor: !d.logged ? colors.surfaceAlt : ok ? colors.primary : colors.accent,
                  opacity: isToday ? 0.75 : 1,
                }}
              />
            </View>
            <Text variant="caption" muted style={{ textTransform: 'capitalize', fontWeight: isToday ? '700' : undefined }}>
              {weekdayName(d.date, true)}
            </Text>
          </Col>
        );
      })}
    </Row>
  );
}

export default function ProgressTab() {
  const router = useRouter();
  const weights = useProgress((s) => s.weights);
  const measures = useProgress((s) => s.measures);
  const photos = useProgress((s) => s.photos);
  const checkins = useProgress((s) => s.checkins);
  const entries = useDiary((s) => s.entries);
  const goals = useProfile((s) => s.goals);
  const [range, setRange] = useState<'30' | '90' | 'tudo'>('90');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const s = useMemo(() => progressSummary(), [weights, entries, goals]);
  const due = useMemo(() => checkinDue(), [checkins, goals]);
  const seq = useMemo(() => streak(entries), [entries]);

  const shown = useMemo(() => {
    if (range === 'tudo') return s.trend;
    const from = addDays(today(), -Number(range));
    return s.trend.filter((t) => t.date >= from);
  }, [s.trend, range]);

  const measureList = useMemo(() => live(measures).sort((a, b) => a.date.localeCompare(b.date)), [measures]);
  const photoList = useMemo(() => live(photos).sort((a, b) => b.date.localeCompare(a.date)), [photos]);
  const lastCheckin = useMemo(() => live(checkins).sort((a, b) => b.date.localeCompare(a.date))[0], [checkins]);
  const firstM = measureList[0];
  const lastM = measureList[measureList.length - 1];
  const waist = firstM && lastM && firstM !== lastM && firstM.values.cintura && lastM.values.cintura ? lastM.values.cintura - firstM.values.cintura : null;

  const goalTxt = s.profile ? GOAL_LABEL[s.profile.goal] : '';

  return (
    <Screen title="Progresso" subtitle={goalTxt ? `Objetivo: ${goalTxt.toLowerCase()}` : undefined} safeTop>
      {due && (
        <Notice tone="accent" icon="analytics-outline" title="Ajuste da semana disponível" action={<Button title="Fazer agora" size="sm" onPress={() => router.push('/checkin')} />}>
          O app compara seu peso com o que você comeu e sugere se vale mexer nas calorias.
        </Notice>
      )}

      <Card gap={space.md}>
        <Row justify="space-between" align="flex-start">
          <Col gap={2}>
            <Text variant="caption" muted>
              Peso de tendência
            </Text>
            <Row gap="sm" align="flex-end">
              <Text variant="display">{s.current != null ? fmt(s.current) : '—'}</Text>
              <Text variant="body" muted style={{ marginBottom: 6 }}>
                kg
              </Text>
            </Row>
          </Col>
          <Col align="flex-end" gap={4}>
            {s.rate != null && <Badge label={`${signed(s.rate, 2)} kg/semana`} tone="soft" icon="trending-up" />}
            {s.changeKg != null && s.sinceDays > 0 && (
              <Text variant="caption" muted>
                {signed(s.changeKg)} kg em {s.sinceDays} dias
              </Text>
            )}
          </Col>
        </Row>
        {s.trend.length >= 2 ? (
          <>
            <Segmented
              options={[
                { value: '30', label: '30 dias' },
                { value: '90', label: '90 dias' },
                { value: 'tudo', label: 'Tudo' },
              ]}
              value={range}
              onChange={setRange}
            />
            <LineChart points={shown.map((t) => ({ date: t.date, value: t.kg, line: t.trend }))} unit="kg" />
          </>
        ) : (
          <Text variant="small" muted>
            Com duas ou mais pesagens aparece o gráfico. A linha verde é a tendência: uma média que ignora as oscilações de água e sal do dia a dia.
          </Text>
        )}
        <Row gap="sm">
          <Button title="Registrar peso" icon="scale-outline" style={{ flex: 1 }} onPress={() => router.push('/peso')} />
          <Button title="Ajuste semanal" icon="analytics-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/checkin')} />
        </Row>
      </Card>

      <SectionHeader title="Últimos 7 dias" icon="calendar-outline" subtitle="Calorias em relação à meta (a linha cinza é a meta)" />
      <Card gap={space.md}>
        <WeekBars week={s.week} />
        <StatRow>
          <Stat value={`${s.loggedDays}/7`} label="dias registrados" />
          <Stat value={s.avgKcal != null ? String(s.avgKcal) : '—'} unit="kcal" label="média por dia" />
          <Stat value={s.avgProtein != null ? String(s.avgProtein) : '—'} unit="g" label="proteína média" />
          <Stat value={String(seq)} label={seq === 1 ? 'dia seguido' : 'dias seguidos'} />
        </StatRow>
        <Row gap="md">
          <Row gap={6}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.primary }} />
            <Text variant="caption" muted>
              na meta (85–110%)
            </Text>
          </Row>
          <Row gap={6}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.accent }} />
            <Text variant="caption" muted>
              fora da faixa
            </Text>
          </Row>
        </Row>
      </Card>

      <SectionHeader title="Corpo" icon="body-outline" />
      <Card padded={false} gap={0}>
        <ListItem
          icon="resize-outline"
          title="Medidas"
          subtitle={
            lastM
              ? `${MEASURE_FIELDS.filter((f) => lastM.values[f]).slice(0, 3).map((f) => `${MEASURE_LABEL[f].split(' ')[0]} ${fmt(lastM.values[f]!)} cm`).join(' · ')}${waist != null ? ` · cintura ${signed(waist)} cm` : ''}`
              : 'Cintura e quadril mostram o que a balança esconde'
          }
          chevron
          onPress={() => router.push('/medidas')}
        />
        <ListItem
          icon="images-outline"
          title="Fotos de progresso"
          subtitle={photoList.length ? `${photoList.length} fotos · última em ${formatDayMonth(photoList[0].date)} · só no seu aparelho` : 'Frente, lado e costas, a cada 2–4 semanas'}
          chevron
          onPress={() => router.push('/fotos')}
        />
      </Card>

      <SectionHeader title="Metas ao longo do tempo" icon="git-commit-outline" />
      {goals?.history.length ? (
        <Card padded={false} gap={0}>
          {[...goals.history]
            .reverse()
            .slice(0, 6)
            .map((h, i) => (
              <Row key={`${h.date}-${i}`} gap="md" style={{ paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <View style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: i === 0 ? colors.primary : colors.borderStrong }} />
                <Col flex={1} gap={2}>
                  <Text variant="bodyStrong">{REASON[h.reason] ?? h.reason}</Text>
                  <Text variant="caption" muted>
                    {formatDayMonth(h.date)}
                    {h.note ? ` · ${h.note}` : ''}
                  </Text>
                </Col>
                <Text variant="small">
                  {Math.round(h.kcal)} kcal · P {Math.round(h.protein)} g
                </Text>
              </Row>
            ))}
        </Card>
      ) : (
        <EmptyState icon="git-commit-outline" title="Sem histórico ainda" />
      )}
      {lastCheckin && (
        <Text variant="caption" muted>
          Último ajuste semanal: {formatDayMonth(lastCheckin.date)} — {lastCheckin.message}
        </Text>
      )}
    </Screen>
  );
}
