import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { screen } from '@/core/screening';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { CONDITION_OPTIONS, healthAnswers } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, Card, Chip, Col, Notice, Row, Segmented, Text, space } from '@/ui';

type BoolKey = 'pregnantOrLactating' | 'eatingDisorderHistory' | 'compensatoryBehaviors' | 'lossOfControl' | 'weightLossMedication' | 'bariatricSurgery' | 'medicalDiet';

const QUESTIONS: { key: BoolKey; text: string; femaleOnly?: boolean }[] = [
  { key: 'pregnantOrLactating', text: 'Você está grávida ou amamentando?', femaleOnly: true },
  { key: 'eatingDisorderHistory', text: 'Já teve diagnóstico de transtorno alimentar (anorexia, bulimia, compulsão)?' },
  { key: 'compensatoryBehaviors', text: 'Nos últimos meses, provocou vômito ou usou laxante ou diurético para controlar o peso?' },
  { key: 'lossOfControl', text: 'Com frequência sente que perde o controle do quanto come, ou sente muita culpa depois de comer?' },
  { key: 'weightLossMedication', text: 'Usa remédio para emagrecer (ex.: semaglutida, tirzepatida, sibutramina)?' },
  { key: 'bariatricSurgery', text: 'Já fez cirurgia bariátrica?' },
  { key: 'medicalDiet', text: 'Algum médico já indicou uma dieta específica por motivo de saúde?' },
];

function YesNo({ value, onChange }: { value: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <View style={{ width: 150 }}>
      <Segmented
        options={[
          { value: 'nao', label: 'Não' },
          { value: 'sim', label: 'Sim' },
        ]}
        value={value === true ? 'sim' : value === false ? 'nao' : ('' as 'nao')}
        onChange={(v) => onChange(v === 'sim')}
      />
    </View>
  );
}

export default function HealthStep() {
  const router = useRouter();
  const draft = useProfile((s) => s.draft);
  const setDraft = useProfile((s) => s.setDraft);
  const h = draft.health ?? {};
  const qs = QUESTIONS.filter((q) => !q.femaleOnly || draft.sex === 'female');
  const answeredAll = qs.every((q) => h[q.key] != null) && h.conditions != null;
  const set = (p: Partial<typeof h>) => setDraft({ health: { ...h, ...p } });
  const conditions = h.conditions ?? [];

  const next = () => {
    const result = screen(healthAnswers(draft));
    if (result.status === 'blocked') router.push('/inicio/bloqueado');
    else router.push('/inicio/prato');
  };

  return (
    <OnboardingFrame
      step="saude"
      title="Algumas perguntas de saúde"
      subtitle="O app é feito para adultos saudáveis que treinam. Se você precisa de um cuidado individual, vamos te dizer com sinceridade."
      footer={<Button title="Continuar" size="lg" full disabled={!answeredAll} onPress={next} />}
    >
      <Card gap={space.md}>
        <Text variant="bodyStrong">Você tem alguma destas condições?</Text>
        <Row gap="sm" wrap>
          {CONDITION_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              selected={conditions.includes(o.value)}
              onPress={() => set({ conditions: conditions.includes(o.value) ? conditions.filter((c) => c !== o.value) : [...conditions, o.value] })}
            />
          ))}
          <Chip label="Nenhuma" selected={h.conditions != null && conditions.length === 0} onPress={() => set({ conditions: [] })} />
        </Row>
      </Card>
      {qs.map((q) => (
        <Card key={q.key} gap={space.sm}>
          <Text>{q.text}</Text>
          <YesNo value={h[q.key]} onChange={(v) => set({ [q.key]: v })} />
        </Card>
      ))}
      <Notice tone="info" title="Suas respostas são privadas">
        Ficam guardadas no seu aparelho (e na sua conta, se você criar uma) e servem só para a sua segurança.
      </Notice>
      <Col />
    </OnboardingFrame>
  );
}
