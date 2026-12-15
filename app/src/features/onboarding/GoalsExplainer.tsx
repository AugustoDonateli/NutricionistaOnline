import { View } from 'react-native';
import { ROUTINE_LABEL } from '@/core/nutrition/energy';
import { GOAL_LABEL, PACE_LIMITS, defaultPace, withKcalCorrection, type TargetsResult } from '@/core/nutrition/targets';
import { splitTrainingRest } from '@/core/nutrition/targets';
import type { UserProfile } from '@/state/profile';
import { Card, Col, Divider, Row, Segmented, Slider, Stat, StatRow, Text, colors, space } from '@/ui';

const n = (v: number, d = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Row justify="space-between" gap="md">
      <Text variant={strong ? 'bodyStrong' : 'small'} muted={!strong} style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant={strong ? 'bodyStrong' : 'small'} style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
    </Row>
  );
}

/** Mostra as metas com a conta explicada, e deixa ajustar o ritmo. */
export function GoalsExplainer({
  profile,
  result,
  onChange,
  learnedKcal = 0,
}: {
  profile: UserProfile;
  result: TargetsResult;
  onChange: (p: Partial<UserProfile>) => void;
  /** Correção que os ajustes semanais já aprenderam (kcal). Entra na meta final. */
  learnedKcal?: number;
}) {
  const t = withKcalCorrection(result, learnedKcal);
  const paceGoal = profile.goal === 'lose' || profile.goal === 'gain' ? profile.goal : null;
  const pace = profile.pacePct ?? (paceGoal ? defaultPace(profile.goal, profile.experience) : 0);
  const split = splitTrainingRest(t, profile.trainingWeekdays.length, true);
  const deficit = result.kcalDelta;
  return (
    <>
      <Card tone="soft" gap={space.md}>
        <Text variant="overline" color="primaryDark">
          {GOAL_LABEL[profile.goal]}
        </Text>
        <Text variant="display">{n(t.kcal)} kcal por dia</Text>
        <StatRow>
          <Stat value={`${t.protein}`} unit="g" label="Proteína" color={colors.protein} />
          <Stat value={`${t.carbs}`} unit="g" label="Carboidratos" color={colors.carbs} />
          <Stat value={`${t.fat}`} unit="g" label="Gorduras" color={colors.fat} />
          <Stat value={`${t.fiber}`} unit="g" label="Fibras" color={colors.fiber} />
          <Stat value={n(t.waterMl / 1000, 1)} unit="L" label="Água" color={colors.water} />
        </StatRow>
      </Card>

      {paceGoal && (
        <Card gap={space.sm}>
          <Row justify="space-between">
            <Text variant="h3">Ritmo</Text>
            <Text variant="bodyStrong" color="primary">
              {n(pace, 2)}% do peso por semana
            </Text>
          </Row>
          <Slider
            value={pace}
            min={PACE_LIMITS[paceGoal].min}
            max={PACE_LIMITS[paceGoal].max}
            step={0.05}
            marks={[defaultPace(profile.goal, profile.experience)]}
            onChange={(v) => onChange({ pacePct: Math.round(v * 100) / 100 })}
          />
          <Row justify="space-between">
            <Text variant="caption" faint>
              Mais tranquilo
            </Text>
            <Text variant="caption" faint>
              Mais rápido
            </Text>
          </Row>
          <Text variant="small" muted>
            {paceGoal === 'lose'
              ? `Cerca de ${n(Math.abs(result.expectedKgPerWeek), 2)} kg a menos por semana. Ritmos mais lentos preservam mais músculo e são mais fáceis de manter.`
              : `Cerca de ${n(result.expectedKgPerWeek, 2)} kg a mais por semana. Ganhar mais rápido que isso costuma virar gordura.`}
          </Text>
        </Card>
      )}

      <Card gap={space.sm}>
        <Text variant="h3">Como chegamos nesse número</Text>
        <Line label="Metabolismo em repouso (fórmula de Mifflin-St Jeor)" value={`${n(result.bmr)} kcal`} />
        <Line label={`Atividade: ${ROUTINE_LABEL[profile.routine].toLowerCase()} + ${profile.trainingDays} treinos por semana`} value={`× ${n(result.activityFactor, 2)}`} />
        <Line label="Gasto estimado do dia" value={`${n(result.tdee)} kcal`} strong />
        <Line label={deficit < 0 ? 'Déficit para perder gordura' : deficit > 0 ? 'Superávit para ganhar massa' : 'Ajuste'} value={`${deficit > 0 ? '+' : ''}${n(deficit)} kcal`} />
        {learnedKcal !== 0 && (
          <>
            <Line label="Correção pelo seu peso real (ajustes semanais)" value={`${learnedKcal > 0 ? '+' : ''}${n(t.kcal - result.targets.kcal)} kcal`} />
            <Line label="Meta do dia" value={`${n(t.kcal)} kcal`} strong />
          </>
        )}
        <Divider />
        <Line label={`Proteína: ${n(result.proteinPerKg, 1)} g por kg${result.referenceWeightKg !== profile.weightKg ? ` (sobre ${n(result.referenceWeightKg, 1)} kg de referência)` : ''}`} value={`${t.protein} g`} />
        <Line label="Gorduras: cerca de 25% das calorias" value={`${t.fat} g`} />
        <Line label="Carboidratos: o restante, para render no treino" value={`${t.carbs} g`} />
        {result.notes.length > 0 && (
          <View style={{ gap: 4, marginTop: space.xs }}>
            {result.notes.map((note, i) => (
              <Text key={i} variant="small" color="info">
                • {note}
              </Text>
            ))}
          </View>
        )}
        <Text variant="caption" faint>
          É um ponto de partida. A cada semana o app compara seu peso real com o esperado e sugere ajustes.
        </Text>
      </Card>

      {profile.trainingWeekdays.length > 0 && profile.trainingWeekdays.length < 7 && (
        <Card gap={space.sm}>
          <Text variant="h3">Mais carboidrato nos dias de treino?</Text>
          <Text variant="small" muted>
            Mesmo total na semana, mas com mais energia quando você treina: {split.training.carbs} g de carboidrato nos dias de treino e {split.rest.carbs} g nos de descanso.
          </Text>
          <Segmented
            options={[
              { value: 'nao', label: 'Igual todo dia' },
              { value: 'sim', label: 'Variar por treino' },
            ]}
            value={profile.carbCycling ? 'sim' : 'nao'}
            onChange={(v) => onChange({ carbCycling: v === 'sim' })}
          />
        </Card>
      )}
      <Col />
    </>
  );
}
