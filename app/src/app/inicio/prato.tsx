import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { householdMeasure } from '@/core/food';
import { computeTargets } from '@/core/nutrition/targets';
import { distributeMeals, slotsForMeals } from '@/core/nutrition/meals';
import { composeMeal } from '@/core/plate/compose';
import { FIT_LABEL } from '@/core/plate/solver';
import { baseCatalog, defaultPrice } from '@/data/catalog';
import { OnboardingFrame } from '@/features/onboarding/Frame';
import { PlateView } from '@/features/plate/PlateView';
import { draftToProfile } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Badge, Button, Card, Col, Divider, MacroLine, Row, Stat, StatRow, Text, colors, space } from '@/ui';

export default function FirstPlate() {
  const router = useRouter();
  const draft = useProfile((s) => s.draft);
  const [variant, setVariant] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const { width } = useWindowDimensions();
  const profile = draftToProfile(draft);
  const result = useMemo(() => computeTargets(profile), [profile.sex, profile.age, profile.heightCm, profile.weightKg, profile.goal, profile.experience, profile.routine, profile.trainingDays, profile.cardioMinutesWeek]);
  const lunch = useMemo(() => {
    const meals = distributeMeals(result.targets, slotsForMeals(5), profile.trainingTime);
    const m = meals.find((x) => x.slot === 'almoco')!;
    const plate = composeMeal(
      { kind: 'almoco', targets: m.targets, tag: m.tag },
      {
        catalog: baseCatalog,
        filter: { dietStyle: 'omnivore', restrictions: [], dislikes: [] },
        likes: [],
        budget: 'moderado',
        pantry: new Map(),
        price: defaultPrice,
        recent: new Map(),
        seed: `primeiro|${variant}`,
      },
    );
    return { plate, target: m.targets };
  }, [result, variant, profile.trainingTime]);
  const t = result.targets;
  const plate = lunch.plate;
  const size = Math.min(320, width - 48);
  return (
    <OnboardingFrame
      step="prato"
      title="Seu primeiro prato"
      subtitle="Este é um almoço montado para as suas metas. Toque nas peças para ver cada alimento."
      footer={
        <Col gap="sm">
          <Button title="Quero personalizar meu plano" size="lg" iconRight="arrow-forward" full onPress={() => router.push('/inicio/preferencias')} />
          <Button title="Montar outra opção" variant="ghost" icon="shuffle" onPress={() => setVariant((v) => v + 1)} full />
        </Col>
      }
    >
      {plate && (
        <>
          <View style={{ alignItems: 'center' }}>
            <PlateView items={plate.items} container={plate.container} catalog={baseCatalog} size={size} selected={selected} onItemPress={setSelected} labels seed={`p${variant}`} />
          </View>
          <Card gap={space.sm}>
            <Row justify="space-between">
              <Text variant="h3">Almoço</Text>
              <Badge label={FIT_LABEL[plate.fit]} tone={plate.fit === 'great' || plate.fit === 'good' ? 'soft' : 'warning'} />
            </Row>
            {plate.items.map((it, i) => {
              const f = baseCatalog.get(it.foodId)!;
              const hm = householdMeasure(f, it.grams);
              return (
                <Row key={i} justify="space-between" style={{ paddingVertical: 4, backgroundColor: selected === i ? colors.accentSoft : undefined, borderRadius: 8 }}>
                  <Text style={{ flex: 1 }} numberOfLines={1}>
                    {f.name}
                  </Text>
                  <Text variant="small" muted>
                    {hm ? `${hm.text} · ` : ''}
                    {it.grams} g
                  </Text>
                </Row>
              );
            })}
            <Divider />
            <MacroLine m={plate.totals} />
          </Card>
        </>
      )}
      <Card tone="soft" gap={space.md}>
        <Text variant="h3">Suas metas iniciais por dia</Text>
        <StatRow>
          <Stat value={t.kcal.toLocaleString('pt-BR')} unit="kcal" label="Calorias" color={colors.kcal} />
          <Stat value={`${t.protein}`} unit="g" label="Proteína" color={colors.protein} />
          <Stat value={`${t.carbs}`} unit="g" label="Carboidratos" color={colors.carbs} />
          <Stat value={`${t.fat}`} unit="g" label="Gorduras" color={colors.fat} />
        </StatRow>
        <Text variant="small" muted>
          No próximo passo você conta o que come e o que não come, quantas refeições faz e quanto quer gastar. Depois mostramos a conta completa das metas.
        </Text>
      </Card>
    </OnboardingFrame>
  );
}
