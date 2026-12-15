import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { formatDayMonth, today } from '@/core/dates';
import { LineChart } from '@/features/progress/LineChart';
import { uid } from '@/lib/id';
import { live } from '@/state/persist';
import { MEASURE_FIELDS, MEASURE_LABEL, useProgress, type MeasureField } from '@/state/progress';
import { Button, Card, Col, IconButton, Notice, NumberField, Row, Screen, SectionHeader, Segmented, Text, colors, space, toast } from '@/ui';

const fmt = (n: number) => n.toFixed(1).replace('.', ',').replace(',0', '');
const HOW: Record<MeasureField, string> = {
  cintura: 'na parte mais fina do tronco, entre a costela e o umbigo',
  abdomen: 'na altura do umbigo, sem encolher a barriga',
  quadril: 'na parte mais larga do bumbum',
  peito: 'na linha dos mamilos, braços relaxados',
  braco: 'na parte mais grossa, com o bíceps contraído',
  coxa: 'na parte mais grossa, perto da virilha',
};

export default function Measures() {
  const measures = useProgress((s) => s.measures);
  const list = useMemo(() => live(measures).sort((a, b) => a.date.localeCompare(b.date)), [measures]);
  const last = list[list.length - 1];
  const first = list[0];
  const [values, setValues] = useState<Partial<Record<MeasureField, number | null>>>({});
  const [field, setField] = useState<MeasureField>('cintura');
  const filled = Object.values(values).filter((v) => v != null && v > 0).length;

  const save = () => {
    const clean: Partial<Record<MeasureField, number>> = {};
    for (const f of MEASURE_FIELDS) {
      const v = values[f];
      if (v != null && v >= 10 && v <= 250) clean[f] = Math.round(v * 10) / 10;
    }
    const sameDay = list.find((m) => m.date === today());
    useProgress.getState().addMeasure({ id: sameDay?.id ?? uid(), date: today(), values: { ...(sameDay?.values ?? {}), ...clean } });
    setValues({});
    toast.success('Medidas salvas');
  };

  const series = list.filter((m) => m.values[field] != null).map((m) => ({ date: m.date, value: m.values[field]! }));

  return (
    <Screen footer={<Button title="Salvar medidas de hoje" icon="checkmark" size="lg" full disabled={!filled} onPress={save} />}>
      <Notice tone="soft" icon="resize-outline" title="Como medir">
        Use fita métrica, de manhã, sem apertar a pele. Meça sempre no mesmo lugar, a cada 2 a 4 semanas. Não precisa preencher tudo: cintura já diz muito.
      </Notice>

      <Card gap={space.md}>
        {MEASURE_FIELDS.map((f) => (
          <View key={f} style={{ gap: 2 }}>
            <NumberField label={MEASURE_LABEL[f]} suffix="cm" decimals={1} value={values[f] ?? null} onChangeValue={(v) => setValues((s) => ({ ...s, [f]: v }))} placeholder={last?.values[f] ? fmt(last.values[f]!) : undefined} />
            <Text variant="caption" muted>
              Meça {HOW[f]}.
            </Text>
          </View>
        ))}
      </Card>

      {list.length > 0 && (
        <>
          <SectionHeader title="Evolução" />
          <Segmented options={MEASURE_FIELDS.slice(0, 4).map((f) => ({ value: f, label: MEASURE_LABEL[f].split(' ')[0] }))} value={MEASURE_FIELDS.slice(0, 4).includes(field) ? field : 'cintura'} onChange={setField} />
          <Card gap={space.sm}>
            {series.length >= 2 ? (
              <LineChart points={series} unit="cm" pointLabel={MEASURE_LABEL[field].split(' ')[0]} lineLabel="Medida" />
            ) : (
              <Text variant="small" muted>
                Com duas medições de {MEASURE_LABEL[field].toLowerCase()} aparece o gráfico.
              </Text>
            )}
            {first && last && first !== last && (
              <Row gap="sm" wrap>
                {MEASURE_FIELDS.filter((f) => first.values[f] && last.values[f]).map((f) => {
                  const d = last.values[f]! - first.values[f]!;
                  return (
                    <Text key={f} variant="small">
                      {MEASURE_LABEL[f].split(' ')[0]}: <Text variant="small" weight="semibold">{`${d > 0 ? '+' : ''}${fmt(d)} cm`}</Text>
                    </Text>
                  );
                })}
              </Row>
            )}
          </Card>

          <SectionHeader title="Registros" />
          <Card padded={false} gap={0}>
            {[...list].reverse().map((m, i) => (
              <Row key={m.id} gap="md" align="flex-start" style={{ paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Col flex={1} gap={2}>
                  <Text variant="bodyStrong">{formatDayMonth(m.date)}</Text>
                  <Text variant="small" muted>
                    {MEASURE_FIELDS.filter((f) => m.values[f]).map((f) => `${MEASURE_LABEL[f].split(' ')[0]} ${fmt(m.values[f]!)}`).join(' · ')}
                  </Text>
                </Col>
                <IconButton icon="trash-outline" size={18} color={colors.textMuted} label="Apagar medição" onPress={() => useProgress.getState().removeMeasure(m.id)} />
              </Row>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
