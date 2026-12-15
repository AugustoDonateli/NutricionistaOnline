import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { today } from '@/core/dates';
import type { MealSlot } from '@/core/types';
import { makeCustomFood } from '@/features/customFood';
import { useFoods } from '@/state/foods';
import { Button, Card, Col, Field, Notice, NumberField, Row, Screen, Text, space, toast } from '@/ui';

export default function NewFood() {
  const router = useRouter();
  const p = useLocalSearchParams<{
    date?: string;
    slot?: MealSlot;
    name?: string;
    brand?: string;
    barcode?: string;
    kcal?: string;
    prot?: string;
    carb?: string;
    fat?: string;
    fib?: string;
    serving?: string;
    from?: string;
  }>();
  const num = (s?: string) => (s != null && s !== '' && Number.isFinite(Number(s)) ? Math.round(Number(s) * 10) / 10 : null);
  const [name, setName] = useState(p.name ?? '');
  const [brand, setBrand] = useState(p.brand ?? '');
  const [kcal, setKcal] = useState<number | null>(num(p.kcal));
  const [prot, setProt] = useState<number | null>(num(p.prot));
  const [carb, setCarb] = useState<number | null>(num(p.carb));
  const [fat, setFat] = useState<number | null>(num(p.fat));
  const [fib, setFib] = useState<number | null>(num(p.fib));
  const [serving, setServing] = useState<number | null>(num(p.serving));
  const saveCustom = useFoods((s) => s.saveCustom);

  const estimated = (prot ?? 0) * 4 + (carb ?? 0) * 4 + (fat ?? 0) * 9;
  const mismatch = kcal != null && estimated > 0 && Math.abs(estimated - kcal) / Math.max(kcal, 1) > 0.25;
  const ok = name.trim().length >= 2 && kcal != null && prot != null && carb != null && fat != null;

  const save = () => {
    const food = makeCustomFood({
      name,
      brand,
      barcode: p.barcode,
      per100: { kcal: kcal!, p: prot!, c: carb!, f: fat!, fib: fib ?? 0 },
      servingG: serving ?? undefined,
      source: p.from === 'off' ? 'off' : 'user',
    });
    saveCustom({ ...food, id: food.id });
    toast.success('Alimento salvo');
    router.replace({ pathname: '/alimento/[id]', params: { id: food.id, date: p.date ?? today(), slot: p.slot ?? 'almoco' } });
  };

  return (
    <Screen footer={<Button title="Salvar alimento" icon="checkmark" size="lg" full disabled={!ok} onPress={save} />}>
      {p.from === 'off' && (
        <Notice tone="info" title="Encontramos no Open Food Facts">
          Confira com o rótulo antes de salvar: a base é colaborativa e pode ter erros.
        </Notice>
      )}
      <Field label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Barra de proteína sabor cookies" />
      <Field label="Marca (opcional)" value={brand} onChangeText={setBrand} placeholder="Ex.: Marca X" />
      <Card gap={space.md}>
        <Text variant="h3">Informação nutricional por 100 g</Text>
        <Text variant="caption" faint>
          No rótulo, use a coluna “100 g” (ou faça a conta a partir da porção).
        </Text>
        <NumberField label="Calorias" suffix="kcal" decimals={1} value={kcal} onChangeValue={setKcal} />
        <Row gap="md">
          <Col flex={1}>
            <NumberField label="Proteínas" suffix="g" decimals={1} value={prot} onChangeValue={setProt} />
          </Col>
          <Col flex={1}>
            <NumberField label="Carboidratos" suffix="g" decimals={1} value={carb} onChangeValue={setCarb} />
          </Col>
        </Row>
        <Row gap="md">
          <Col flex={1}>
            <NumberField label="Gorduras totais" suffix="g" decimals={1} value={fat} onChangeValue={setFat} />
          </Col>
          <Col flex={1}>
            <NumberField label="Fibras" suffix="g" decimals={1} value={fib} onChangeValue={setFib} />
          </Col>
        </Row>
        {mismatch && (
          <Notice tone="warning">
            As calorias não batem com os macros (pela conta daria {Math.round(estimated)} kcal). Confira se usou a coluna de 100 g.
          </Notice>
        )}
      </Card>
      <NumberField label="Tamanho da porção do rótulo (opcional)" suffix="g" value={serving} onChangeValue={setServing} hint="Vira um atalho na hora de registrar." />
    </Screen>
  );
}
