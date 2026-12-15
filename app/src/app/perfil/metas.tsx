import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { bmrMifflin } from '@/core/nutrition/energy';
import { balanceManualTargets, computeTargets, minimumKcal, splitTrainingRest, withKcalCorrection } from '@/core/nutrition/targets';
import { buildGoals, learnedOffset, recomputeGoals, refreshFuturePlans, withNewTargets } from '@/features/goals';
import { GoalsExplainer } from '@/features/onboarding/GoalsExplainer';
import { useProfile, type UserProfile } from '@/state/profile';
import { Button, Card, Col, MacroLine, Notice, NumberField, Row, Screen, SectionHeader, Segmented, Text, ToggleRow, dialog, space, toast } from '@/ui';

type Mode = 'auto' | 'manual';
const fmt = (v: number) => Math.round(v).toLocaleString('pt-BR');

export default function GoalsScreen() {
  const router = useRouter();
  const saved = useProfile((s) => s.profile)!;
  const goals = useProfile((s) => s.goals)!;
  const [mode, setMode] = useState<Mode>(goals.mode);
  const [p, setP] = useState<UserProfile>(saved);
  const [manual, setManual] = useState({
    kcal: goals.base.kcal,
    protein: goals.base.protein,
    fat: goals.base.fat,
  });

  const result = useMemo(() => computeTargets(p), [JSON.stringify(p)]);
  const offset = learnedOffset(goals);
  const bmr = bmrMifflin(p.sex, p.weightKg, p.heightCm, p.age);
  const floor = minimumKcal(p.sex, bmr);
  const balanced = balanceManualTargets(manual);
  const perKg = (g: number) => g / p.weightKg;

  const manualIssues: { tone: 'danger' | 'warning'; text: string }[] = [];
  if (mode === 'manual') {
    if (manual.kcal < floor)
      manualIssues.push({
        tone: 'danger',
        text: `Abaixo de ${fmt(floor)} kcal o app não monta cardápio: para o seu corpo isso fica abaixo do mínimo seguro sem acompanhamento.`,
      });
    if (balanced.carbs === 0)
      manualIssues.push({
        tone: 'danger',
        text: 'Proteína e gordura já passam das calorias: não sobra nada para carboidrato. Aumente as calorias ou diminua as outras.',
      });
    if (perKg(manual.protein) < 1.2)
      manualIssues.push({
        tone: 'warning',
        text: `Proteína baixa para quem treina (${perKg(manual.protein).toFixed(1).replace('.', ',')} g por kg). O comum é entre 1,6 e 2,2 g por kg.`,
      });
    if (perKg(manual.protein) > 3)
      manualIssues.push({
        tone: 'warning',
        text: 'Proteína muito alta: acima de 3 g por kg não traz ganho extra de músculo.',
      });
    if (perKg(manual.fat) < 0.6)
      manualIssues.push({
        tone: 'warning',
        text: 'Gordura muito baixa: abaixo de 0,6 g por kg pode atrapalhar hormônios e a absorção de vitaminas.',
      });
    if (manual.kcal > result.tdee * 1.35)
      manualIssues.push({
        tone: 'warning',
        text: `Bem acima do seu gasto estimado (${fmt(result.tdee)} kcal): o ganho tende a vir mais como gordura.`,
      });
  }
  const blocked = manualIssues.some((i) => i.tone === 'danger');
  const preview = mode === 'auto' ? withKcalCorrection(result, offset) : balanced;
  const split = splitTrainingRest(preview, p.trainingWeekdays.length, true);

  const save = async () => {
    const st = useProfile.getState();
    if (mode === 'auto') {
      if (goals.mode === 'manual') {
        const ok = await dialog.confirm('Voltar para o automático?', 'As metas passam a ser calculadas pelos seus dados e corrigidas no ajuste semanal.', { confirm: 'Voltar' });
        if (!ok) return;
        st.setProfile(p);
        st.setGoals(buildGoals(p, st.goals, 'perfil'));
      } else {
        st.setProfile(p);
        st.setGoals(recomputeGoals(p, goals));
      }
    } else {
      st.setProfile(p);
      st.setGoals(withNewTargets(goals, balanced, 'manual', 'Metas definidas por você'));
    }
    refreshFuturePlans();
    toast.success('Metas salvas. Os próximos dias já seguem os números novos.');
    router.back();
  };

  return (
    <Screen footer={<Button title="Salvar metas" icon="checkmark" size="lg" full disabled={blocked} onPress={save} />}>
      <Segmented
        options={[
          { value: 'auto', label: 'Automáticas' },
          { value: 'manual', label: 'Do meu jeito' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'auto' ? (
        <>
          {offset !== 0 && (
            <Notice tone="info" title={`Ajuste aprendido: ${offset > 0 ? '+' : ''}${fmt(offset)} kcal`}>
              Pelo seu peso nas últimas semanas, seu gasto real está {offset > 0 ? 'acima' : 'abaixo'} da fórmula. Essa correção continua valendo mesmo se você mudar o ritmo ou seus dados.
            </Notice>
          )}
          <GoalsExplainer profile={p} result={result} learnedKcal={offset} onChange={(x) => setP((cur) => ({ ...cur, ...x }))} />
        </>
      ) : (
        <>
          <Notice tone="warning" title="Você assume o controle">
            No modo manual as metas não mudam quando você atualiza seus dados. O ajuste semanal continua sugerindo, e você decide. Os limites mínimos de segurança continuam valendo.
          </Notice>
          <Card gap={space.md}>
            <NumberField
              label="Calorias por dia"
              suffix="kcal"
              value={manual.kcal}
              onChangeValue={(v) => setManual((m) => ({ ...m, kcal: v ?? 0 }))}
              hint={`Gasto estimado: ${fmt(result.tdee)} kcal · mínimo: ${fmt(floor)} kcal`}
            />
            <Row gap="md" align="flex-start">
              <Col flex={1}>
                <NumberField
                  label="Proteína"
                  suffix="g"
                  value={manual.protein}
                  onChangeValue={(v) => setManual((m) => ({ ...m, protein: v ?? 0 }))}
                  hint={`${perKg(manual.protein).toFixed(1).replace('.', ',')} g/kg`}
                />
              </Col>
              <Col flex={1}>
                <NumberField
                  label="Gordura"
                  suffix="g"
                  value={manual.fat}
                  onChangeValue={(v) => setManual((m) => ({ ...m, fat: v ?? 0 }))}
                  hint={`${perKg(manual.fat).toFixed(1).replace('.', ',')} g/kg`}
                />
              </Col>
            </Row>
            <Row justify="space-between">
              <Text variant="label">Carboidrato (o que sobra)</Text>
              <Text variant="bodyStrong">{balanced.carbs} g</Text>
            </Row>
            <MacroLine m={balanced} />
          </Card>
          {manualIssues.map((i) => (
            <Notice key={i.text} tone={i.tone}>
              {i.text}
            </Notice>
          ))}
        </>
      )}

      {mode === 'manual' && (
        <>
          <SectionHeader title="Dia de treino × descanso" />
          <Card padded={false} gap={0} style={{ paddingHorizontal: space.lg }}>
            <ToggleRow
              icon="barbell-outline"
              title="Mais carboidrato nos dias de treino"
              subtitle="Mesmo total na semana: um pouco mais de energia quando treina, um pouco menos no descanso."
              value={p.carbCycling}
              onChange={(carbCycling) => setP((cur) => ({ ...cur, carbCycling }))}
            />
          </Card>
          {p.carbCycling && p.trainingWeekdays.length > 0 && p.trainingWeekdays.length < 7 && (
            <Row gap="md">
              <Card style={{ flex: 1 }} gap={space.xs}>
                <Text variant="overline" muted>
                  Treino ({p.trainingWeekdays.length}x)
                </Text>
                <Text variant="h3">{fmt(split.training.kcal)} kcal</Text>
                <Text variant="caption" muted>
                  {split.training.carbs} g de carboidrato
                </Text>
              </Card>
              <Card style={{ flex: 1 }} gap={space.xs}>
                <Text variant="overline" muted>
                  Descanso ({7 - p.trainingWeekdays.length}x)
                </Text>
                <Text variant="h3">{fmt(split.rest.kcal)} kcal</Text>
                <Text variant="caption" muted>
                  {split.rest.carbs} g de carboidrato
                </Text>
              </Card>
            </Row>
          )}
        </>
      )}
    </Screen>
  );
}
