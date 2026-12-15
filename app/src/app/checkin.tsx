import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addDays, formatDayMonth, today } from '@/core/dates';
import type { Macros } from '@/core/types';
import { buildCheckin } from '@/features/checkin';
import { ensurePlans } from '@/features/engine';
import { withNewTargets } from '@/features/goals';
import { uid } from '@/lib/id';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';
import { Badge, Button, Card, ChipGroup, Col, EmptyState, Icon, Notice, ProgressBar, Row, Screen, SectionHeader, Stat, StatRow, Text, colors, space, toast } from '@/ui';

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const signed = (n: number, d = 2) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), d)}`;

const SCALE = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
];

const ACTION = {
  keep: { title: 'Manter as metas', icon: 'checkmark-circle-outline', tone: 'soft' },
  decrease: { title: 'Reduzir um pouco as calorias', icon: 'trending-down-outline', tone: 'accent' },
  increase: { title: 'Aumentar um pouco as calorias', icon: 'trending-up-outline', tone: 'accent' },
  wait: { title: 'Ainda não dá para ajustar', icon: 'hourglass-outline', tone: 'info' },
} as const;

function MacroDiff({ before, after }: { before: Macros; after: Macros }) {
  const rows: [string, keyof Macros, string][] = [
    ['Calorias', 'kcal', 'kcal'],
    ['Proteína', 'protein', 'g'],
    ['Carboidrato', 'carbs', 'g'],
    ['Gordura', 'fat', 'g'],
  ];
  return (
    <Col gap="xs">
      {rows.map(([label, k, unit]) => {
        const d = Math.round(after[k] - before[k]);
        return (
          <Row key={k} justify="space-between">
            <Text variant="small">{label}</Text>
            <Text variant="small">
              {Math.round(before[k]).toLocaleString('pt-BR')} → <Text variant="small" weight="semibold">{Math.round(after[k]).toLocaleString('pt-BR')} {unit}</Text>
              {d ? <Text variant="small" style={{ color: d > 0 ? colors.primary : colors.accent }}>{`  ${d > 0 ? '+' : ''}${d}`}</Text> : null}
            </Text>
          </Row>
        );
      })}
    </Col>
  );
}

export default function Checkin() {
  const router = useRouter();
  const goals = useProfile((s) => s.goals);
  const data = useMemo(() => buildCheckin(), [goals]);
  const [hunger, setHunger] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [adherence, setAdherence] = useState<number | null>(null);
  const already = useProgress((s) => Object.values(s.checkins).find((c) => !c.deleted && data && c.weekStart === data.weekStart));

  if (!data || !goals) return <EmptyState icon="analytics-outline" title="Termine o cadastro primeiro" />;
  const sug = data.suggestion;
  const a = ACTION[sug.action];
  const changes = sug.action === 'increase' || sug.action === 'decrease';
  const last = data.trend[data.trend.length - 1];
  const feeling = hunger && energy && adherence ? { hunger, energy, adherence } : undefined;

  // Muita fome + pouca energia num corte: sinal para não apertar mais.
  const struggling = feeling && feeling.hunger >= 4 && feeling.energy <= 2 && sug.action === 'decrease';

  const record = (accepted: boolean | null) => {
    useProgress.getState().saveCheckin({
      id: already?.id ?? uid(),
      weekStart: data.weekStart,
      date: today(),
      action: sug.action,
      message: sug.message,
      before: { kcal: goals.base.kcal, protein: goals.base.protein, carbs: goals.base.carbs, fat: goals.base.fat },
      after: sug.newTargets,
      trendKg: last?.trend ?? null,
      weeklyRateKg: data.rate,
      tdeeEstimate: data.expenditure.tdee,
      accepted,
      feeling,
    });
  };

  const apply = () => {
    record(true);
    useProfile.getState().setGoals(withNewTargets(goals, sug.newTargets, 'ajuste', `${sug.deltaKcal > 0 ? '+' : ''}${sug.deltaKcal} kcal`));
    // Refaz os cardápios de hoje em diante com as metas novas (mantém o que já foi comido ou travado).
    const days = Object.keys(usePlans.getState().days).filter((d) => d >= today());
    if (days.length) usePlans.getState().clearDays(days.filter((d) => d > today()));
    ensurePlans(Array.from({ length: 7 }, (_, i) => addDays(today(), i)).filter((d) => d > today()));
    toast.success('Metas atualizadas. O cardápio dos próximos dias já segue as novas metas.');
    router.back();
  };

  return (
    <Screen
      footer={
        changes ? (
          <Row gap="sm">
            <Button
              title="Manter como está"
              variant="secondary"
              onPress={() => {
                record(false);
                toast.info('Metas mantidas. Reavaliamos na próxima semana.');
                router.back();
              }}
            />
            <Button title="Aplicar ajuste" icon="checkmark" size="lg" style={{ flex: 1 }} onPress={apply} />
          </Row>
        ) : (
          <Button
            title="Entendi"
            icon="checkmark"
            size="lg"
            full
            onPress={() => {
              record(null);
              router.back();
            }}
          />
        )
      }
    >
      <Text variant="small" muted>
        Semana de {formatDayMonth(data.weekStart)} · o app compara o que você comeu com o que aconteceu com o seu peso de tendência.
      </Text>

      <Card gap={space.md} tone={a.tone === 'accent' ? 'accent' : 'default'}>
        <Row gap="sm">
          <Icon name={a.icon} size={26} color={a.tone === 'accent' ? 'accent' : 'primary'} />
          <Text variant="h2" style={{ flex: 1 }}>
            {a.title}
          </Text>
        </Row>
        <Text variant="body">{sug.message}</Text>
        {changes && <MacroDiff before={goals.base} after={sug.newTargets} />}
        {already && (
          <Badge label={already.accepted ? 'Você já aplicou o ajuste desta semana' : 'Você já viu o ajuste desta semana'} tone="info" icon="information-circle" />
        )}
      </Card>

      {struggling && (
        <Notice tone="warning" title="Fome alta e energia baixa">
          Pelo que você contou, talvez seja melhor manter as calorias por mais uma semana em vez de reduzir. Sono, proteína e fibra também ajudam na fome.
        </Notice>
      )}

      <SectionHeader title="Os números da semana" icon="stats-chart-outline" />
      <Card gap={space.md}>
        <StatRow>
          <Stat value={last ? fmt(last.trend) : '—'} unit="kg" label="peso de tendência" />
          <Stat value={data.rate != null ? signed(data.rate) : '—'} unit="kg/sem" label="ritmo real" />
          <Stat value={sug.targetRateKg ? signed(sug.targetRateKg) : '0'} unit="kg/sem" label="ritmo da meta" />
        </StatRow>
        <StatRow>
          <Stat value={`${data.loggedLast7}/7`} label="dias completos" />
          <Stat value={data.avgKcalLast7 != null ? data.avgKcalLast7.toLocaleString('pt-BR') : '—'} unit="kcal" label="média ingerida" />
          <Stat value={Math.round(data.expenditure.tdee).toLocaleString('pt-BR')} unit="kcal" label="gasto estimado" />
        </StatRow>
        <Col gap={4}>
          <Row justify="space-between">
            <Text variant="caption" muted>
              Quanto do gasto vem dos seus dados reais
            </Text>
            <Text variant="caption" muted>
              {Math.round(data.expenditure.dataWeight * 100)}%
            </Text>
          </Row>
          <ProgressBar value={data.expenditure.dataWeight} max={1} />
          <Text variant="caption" muted>
            {data.expenditure.method === 'formula'
              ? 'Por enquanto o gasto vem da fórmula. Com 2 a 3 semanas de registros e pesagens, passa a vir do seu corpo.'
              : 'O gasto mistura a fórmula com o que seus registros e seu peso mostram.'}
          </Text>
        </Col>
      </Card>

      <SectionHeader title="Como foi a semana?" subtitle="Opcional · ajuda a interpretar o ajuste" icon="happy-outline" />
      <Card gap={space.md}>
        <View style={{ gap: 6 }}>
          <Text variant="small">Fome (1 = nenhuma, 5 = muita)</Text>
          <ChipGroup size="sm" options={SCALE} value={hunger} onChange={setHunger} />
        </View>
        <View style={{ gap: 6 }}>
          <Text variant="small">Energia nos treinos (1 = péssima, 5 = ótima)</Text>
          <ChipGroup size="sm" options={SCALE} value={energy} onChange={setEnergy} />
        </View>
        <View style={{ gap: 6 }}>
          <Text variant="small">Quanto seguiu o plano (1 = quase nada, 5 = tudo)</Text>
          <ChipGroup size="sm" options={SCALE} value={adherence} onChange={setAdherence} />
        </View>
      </Card>

      <Text variant="caption" muted>
        O ajuste muda no máximo 200 kcal por semana, nunca abaixo do piso de segurança, e espera pelo menos 2 semanas entre mudanças. Perder mais de 1% do peso por semana sempre gera aumento.
      </Text>
    </Screen>
  );
}
