import { useRouter } from 'expo-router';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { PreferencesForm } from '@/features/onboarding/PreferencesForm';
import { useProfile } from '@/state/profile';
import { Button } from '@/ui';

export default function PreferencesStep() {
  const router = useRouter();
  const draft = useProfile((s) => s.draft);
  const setDraft = useProfile((s) => s.setDraft);
  return (
    <OnboardingFrame
      step="preferencias"
      title="Do seu jeito"
      subtitle="O cardápio só vai sugerir o que combina com você."
      footer={<Button title="Ver minhas metas" size="lg" full onPress={() => router.push('/inicio/metas')} />}
    >
      <PreferencesForm value={draft} onChange={setDraft} />
    </OnboardingFrame>
  );
}
