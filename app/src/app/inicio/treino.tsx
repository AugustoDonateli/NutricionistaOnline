import { useRouter } from 'expo-router';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { defaultTrainingWeekdays } from '@/features/goals';
import { EXPERIENCE_OPTIONS, ROUTINE_OPTIONS, TRAINING_TIME_OPTIONS } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, ChipGroup, ChoiceCards, Col, NumberField, Text } from '@/ui';

const DAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: n === 0 ? 'Não treino' : `${n}x` }));

export default function TrainingStep() {
  const router = useRouter();
  const d = useProfile((s) => s.draft);
  const setDraft = useProfile((s) => s.setDraft);
  const ok = d.trainingDays != null && d.experience && d.routine && d.trainingTime;
  return (
    <OnboardingFrame
      step="treino"
      title="Seu treino e sua rotina"
      subtitle="Quanto você se mexe muda bastante quanto você precisa comer."
      footer={<Button title="Continuar" size="lg" full disabled={!ok} onPress={() => router.push('/inicio/saude')} />}
    >
      <Col gap="sm">
        <Text variant="label">Quantas vezes por semana você treina?</Text>
        <ChipGroup options={DAYS} value={d.trainingDays} onChange={(n) => setDraft({ trainingDays: n, trainingWeekdays: defaultTrainingWeekdays(n) })} size="sm" />
      </Col>
      <Col gap="sm">
        <Text variant="label">Normalmente em que horário?</Text>
        <ChipGroup options={TRAINING_TIME_OPTIONS} value={d.trainingTime} onChange={(trainingTime) => setDraft({ trainingTime })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Há quanto tempo você treina?</Text>
        <ChoiceCards options={EXPERIENCE_OPTIONS} value={d.experience} onChange={(experience) => setDraft({ experience })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Como é seu dia fora do treino?</Text>
        <ChoiceCards options={ROUTINE_OPTIONS} value={d.routine} onChange={(routine) => setDraft({ routine })} />
      </Col>
      <NumberField
        label="Cardio por semana (opcional)"
        hint="Corrida, bike, esteira… some os minutos da semana."
        suffix="min"
        value={d.cardioMinutesWeek}
        onChangeValue={(v) => setDraft({ cardioMinutesWeek: v ?? 0 })}
        placeholder="0"
      />
    </OnboardingFrame>
  );
}
