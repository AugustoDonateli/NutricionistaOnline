import { Link, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { computeTargets } from '@/core/nutrition/targets';
import { screen } from '@/core/screening';
import { DISCLAIMER } from '@/brand';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { GoalsExplainer } from '@/features/onboarding/GoalsExplainer';
import { finishOnboarding } from '@/features/onboarding/finish';
import { draftToProfile, healthAnswers } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, Icon, Notice, Row, Text, colors, space } from '@/ui';

export default function GoalsStep() {
  const router = useRouter();
  const draft = useProfile((s) => s.draft);
  const setDraft = useProfile((s) => s.setDraft);
  const [accepted, setAccepted] = useState(false);
  const profile = draftToProfile(draft);
  const result = useMemo(() => computeTargets(profile), [JSON.stringify(profile)]);
  const caution = screen(healthAnswers(draft)).reasons.filter((r) => r.severity === 'caution');
  return (
    <OnboardingFrame
      step="metas"
      title="Suas metas"
      subtitle="Calculadas para você. Dá para ajustar o ritmo agora e qualquer coisa depois."
      footer={
        <>
          <Pressable onPress={() => setAccepted((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: accepted }}>
            <Row gap="sm" align="flex-start">
              <Icon name={accepted ? 'checkbox' : 'square-outline'} size={22} color={accepted ? colors.primary : colors.textMuted} />
              <Text variant="small" style={{ flex: 1 }}>
                Entendi que o app é educativo, para adultos saudáveis, e não substitui nutricionista ou médico.{' '}
                <Link href="/sobre" style={{ color: colors.primary, fontWeight: '600' }}>
                  Ler termos
                </Link>
              </Text>
            </Row>
          </Pressable>
          <Button
            title="Começar meu plano"
            size="lg"
            full
            icon="checkmark"
            disabled={!accepted}
            onPress={() => {
              finishOnboarding();
              router.replace('/');
            }}
          />
        </>
      }
    >
      {caution.map((c) => (
        <Notice key={c.code} tone="warning">
          {c.message}
        </Notice>
      ))}
      <GoalsExplainer profile={profile} result={result} onChange={setDraft} />
      <Text variant="caption" faint style={{ marginTop: space.sm }}>
        {DISCLAIMER}
      </Text>
    </OnboardingFrame>
  );
}
