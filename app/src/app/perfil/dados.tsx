import { useRouter } from 'expo-router';
import { useState } from 'react';
import { computeTargets } from '@/core/nutrition/targets';
import { applyProfileChange, buildGoals, defaultTrainingWeekdays } from '@/features/goals';
import { EXPERIENCE_OPTIONS, GOAL_OPTIONS, ROUTINE_OPTIONS, TRAINING_TIME_OPTIONS, validateBody } from '@/features/profileOptions';
import { useProfile, type UserProfile } from '@/state/profile';
import { Button, ChipGroup, ChoiceCards, Col, MultiChipGroup, Notice, NumberField, Row, Screen, SectionHeader, Text, dialog, toast } from '@/ui';

const DAYS = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }));
const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label, i) => ({ value: String(i), label }));

export default function MyData() {
  const router = useRouter();
  const saved = useProfile((s) => s.profile)!;
  const goals = useProfile((s) => s.goals);
  const [p, setP] = useState<UserProfile>(saved);
  const set = (x: Partial<UserProfile>) => setP((cur) => ({ ...cur, ...x }));
  const errors = validateBody(p);
  const ok = Object.keys(errors).length === 0;
  const changed = JSON.stringify(p) !== JSON.stringify(saved);
  const preview = ok ? computeTargets(p).targets : null;

  const save = async () => {
    if (goals?.mode === 'manual') {
      const recalc = await dialog.confirm('Suas metas estão no modo manual', 'Quer voltar para as metas automáticas, recalculadas com os dados novos?', { confirm: 'Recalcular', cancel: 'Manter as minhas' });
      applyProfileChange(p, { recompute: false });
      if (recalc) {
        const st = useProfile.getState();
        st.setGoals(buildGoals(p, st.goals, 'perfil'));
      }
    } else {
      applyProfileChange(p);
    }
    toast.success('Dados atualizados. Os próximos cardápios já seguem as metas novas.');
    router.back();
  };

  return (
    <Screen footer={<Button title="Salvar" icon="checkmark" size="lg" full disabled={!ok || !changed} onPress={save} />}>
      <SectionHeader title="Objetivo" />
      <ChoiceCards options={GOAL_OPTIONS} value={p.goal} onChange={(goal) => set({ goal, pacePct: undefined })} />

      <SectionHeader title="Corpo" />
      <NumberField label="Idade" suffix="anos" value={p.age} onChangeValue={(v) => set({ age: v ?? 0 })} error={errors.age} />
      <Row gap="md" align="flex-start">
        <Col flex={1}>
          <NumberField label="Altura" suffix="cm" value={p.heightCm} onChangeValue={(v) => set({ heightCm: v ?? 0 })} error={errors.heightCm} />
        </Col>
        <Col flex={1}>
          <NumberField label="Peso" suffix="kg" decimals={1} value={p.weightKg} onChangeValue={(v) => set({ weightKg: v ?? 0 })} error={errors.weightKg} />
        </Col>
      </Row>
      <Text variant="caption" muted>
        O peso daqui entra no cálculo das metas. Para acompanhar a evolução, use Progresso &gt; Registrar peso.
      </Text>

      <SectionHeader title="Treino" />
      <Col gap="sm">
        <Text variant="label">Treinos por semana</Text>
        <ChipGroup size="sm" options={DAYS} value={p.trainingDays} onChange={(n) => set({ trainingDays: n, trainingWeekdays: defaultTrainingWeekdays(n) })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Em quais dias?</Text>
        <MultiChipGroup
          size="sm"
          options={WEEKDAYS}
          value={p.trainingWeekdays.map(String)}
          onChange={(v) => {
            const days = v.map(Number).sort();
            set({ trainingWeekdays: days, trainingDays: Math.max(1, days.length) });
          }}
        />
        <Text variant="caption" muted>
          Nos dias de treino o cardápio coloca refeições de pré e pós-treino.
        </Text>
      </Col>
      <Col gap="sm">
        <Text variant="label">Horário</Text>
        <ChipGroup options={TRAINING_TIME_OPTIONS} value={p.trainingTime} onChange={(trainingTime) => set({ trainingTime })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Experiência</Text>
        <ChoiceCards options={EXPERIENCE_OPTIONS} value={p.experience} onChange={(experience) => set({ experience })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Rotina fora da academia</Text>
        <ChoiceCards options={ROUTINE_OPTIONS} value={p.routine} onChange={(routine) => set({ routine })} />
      </Col>
      <NumberField label="Cardio por semana" suffix="min" value={p.cardioMinutesWeek ?? 0} onChangeValue={(v) => set({ cardioMinutesWeek: v ?? 0 })} />

      {changed && preview && (
        <Notice tone="info" title={`Novas metas: ${Math.round(preview.kcal)} kcal · ${preview.protein} g de proteína`}>
          {goals?.mode === 'manual' ? 'Suas metas estão no modo manual: ao salvar, você escolhe se recalcula.' : 'Ao salvar, as metas e os próximos cardápios são recalculados.'}
        </Notice>
      )}
      <Text variant="caption" muted>
        Se algo mudou na sua saúde (gestação, diagnóstico novo, remédio de uso contínuo), procure um nutricionista ou médico: o app é feito para adultos saudáveis.
      </Text>
    </Screen>
  );
}
