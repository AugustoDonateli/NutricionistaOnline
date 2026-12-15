import { useRouter } from 'expo-router';
import { useState } from 'react';
import { PreferencesForm } from '@/features/onboarding/PreferencesForm';
import { applyProfileChange } from '@/features/goals';
import { remindersSupported, syncReminders } from '@/features/reminders';
import { useProfile, type UserProfile } from '@/state/profile';
import { Button, Screen, Text, toast } from '@/ui';

export default function PreferencesScreen() {
  const router = useRouter();
  const saved = useProfile((s) => s.profile)!;
  const [p, setP] = useState<UserProfile>(saved);
  const changed = JSON.stringify(p) !== JSON.stringify(saved);
  return (
    <Screen
      footer={
        <Button
          title="Salvar"
          icon="checkmark"
          size="lg"
          full
          disabled={!changed}
          onPress={() => {
            // Preferências não mudam as calorias: só o que entra no cardápio.
            applyProfileChange(p, { recompute: false });
            if (remindersSupported && p.mealsPerDay !== saved.mealsPerDay) void syncReminders();
            toast.success('Preferências salvas. O cardápio de amanhã em diante já segue elas.');
            router.back();
          }}
        />
      }
    >
      <PreferencesForm value={p} onChange={(x) => setP((cur) => ({ ...cur, ...(x as Partial<UserProfile>) }))} />
      <Text variant="caption" muted>
        O cardápio de hoje fica como está, porque você pode já ter comido parte dele. Para trocar agora, use "Gerar de novo" no Cardápio.
      </Text>
    </Screen>
  );
}
