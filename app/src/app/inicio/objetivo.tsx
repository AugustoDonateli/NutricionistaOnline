import { useRouter } from 'expo-router';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { GOAL_OPTIONS } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, ChoiceCards } from '@/ui';

export default function GoalStep() {
  const router = useRouter();
  const goal = useProfile((s) => s.draft.goal);
  const setDraft = useProfile((s) => s.setDraft);
  return (
    <OnboardingFrame
      step="objetivo"
      title="Qual é o seu objetivo agora?"
      subtitle="Dá para mudar depois, a qualquer momento."
      footer={<Button title="Continuar" disabled={!goal} onPress={() => router.push('/inicio/corpo')} full size="lg" />}
    >
      <ChoiceCards options={GOAL_OPTIONS} value={goal} onChange={(g) => setDraft({ goal: g, pacePct: undefined })} />
    </OnboardingFrame>
  );
}
