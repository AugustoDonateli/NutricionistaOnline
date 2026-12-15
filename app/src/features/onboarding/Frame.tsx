import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, ProgressBar, Row, Screen, Text, colors, space } from '@/ui';

export const ONBOARDING_STEPS = ['objetivo', 'corpo', 'treino', 'saude', 'prato', 'preferencias', 'metas'] as const;

export function OnboardingFrame({
  step,
  title,
  subtitle,
  children,
  footer,
  back = true,
}: {
  step: (typeof ONBOARDING_STEPS)[number];
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  back?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const idx = ONBOARDING_STEPS.indexOf(step);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>
        <Row gap="sm">
          {back ? (
            <IconButton icon="chevron-back" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))} />
          ) : (
            <View style={{ width: 40 }} />
          )}
          <View style={{ flex: 1 }}>
            <ProgressBar value={idx + 1} max={ONBOARDING_STEPS.length} height={6} />
          </View>
          <Text variant="caption" muted style={{ width: 40, textAlign: 'right' }}>
            {idx + 1}/{ONBOARDING_STEPS.length}
          </Text>
        </Row>
      </View>
      <Screen maxWidth={640} footer={footer}>
        <View style={{ gap: space.xs }}>
          <Text variant="title">{title}</Text>
          {subtitle && <Text muted>{subtitle}</Text>}
        </View>
        {children}
      </Screen>
    </View>
  );
}
