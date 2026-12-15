import { useRouter } from 'expo-router';
import { useState } from 'react';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { validateBody } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, Col, NumberField, Row, Segmented, Text } from '@/ui';

export default function BodyStep() {
  const router = useRouter();
  const draft = useProfile((s) => s.draft);
  const setDraft = useProfile((s) => s.setDraft);
  const [touched, setTouched] = useState(false);
  const errors = validateBody(draft);
  const ok = Object.keys(errors).length === 0;
  const show = (k: keyof typeof errors) => (touched ? errors[k] : undefined);
  return (
    <OnboardingFrame
      step="corpo"
      title="Sobre você"
      subtitle="Usamos estes dados só para calcular seu gasto de energia."
      footer={
        <Button
          title="Continuar"
          size="lg"
          full
          onPress={() => {
            setTouched(true);
            if (ok) router.push('/inicio/treino');
          }}
        />
      }
    >
      <Col gap="sm">
        <Text variant="label">Sexo biológico</Text>
        <Segmented
          options={[
            { value: 'female', label: 'Feminino' },
            { value: 'male', label: 'Masculino' },
          ]}
          value={draft.sex ?? ('' as 'male')}
          onChange={(sex) => setDraft({ sex })}
        />
        <Text variant="caption" faint>
          Entra na fórmula do gasto de energia (o metabolismo muda com o sexo biológico).
        </Text>
        {show('sex') && (
          <Text variant="small" color="danger">
            {errors.sex}
          </Text>
        )}
      </Col>
      <NumberField label="Idade" suffix="anos" value={draft.age} onChangeValue={(v) => setDraft({ age: v ?? undefined })} error={show('age')} placeholder="Ex.: 27" />
      <Row gap="md" align="flex-start">
        <Col flex={1}>
          <NumberField label="Altura" suffix="cm" value={draft.heightCm} onChangeValue={(v) => setDraft({ heightCm: v ?? undefined })} error={show('heightCm')} placeholder="172" />
        </Col>
        <Col flex={1}>
          <NumberField label="Peso" suffix="kg" decimals={1} value={draft.weightKg} onChangeValue={(v) => setDraft({ weightKg: v ?? undefined })} error={show('weightKg')} placeholder="78,5" />
        </Col>
      </Row>
    </OnboardingFrame>
  );
}
