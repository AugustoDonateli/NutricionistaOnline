import { useMemo, useState } from 'react';
import { addDays, formatDayMonth, relativeDayLabel, today } from '@/core/dates';
import { LineChart } from '@/features/progress/LineChart';
import { weightTrend } from '@/features/progress/summary';
import { uid } from '@/lib/id';
import { live } from '@/state/persist';
import { useProgress } from '@/state/progress';
import { Button, Card, ChipGroup, Col, IconButton, Notice, NumberField, Row, Screen, SectionHeader, Text, colors, space, toast } from '@/ui';

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

export default function Weight() {
  const weights = useProgress((s) => s.weights);
  const [kg, setKg] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const list = useMemo(() => live(weights).sort((a, b) => b.date.localeCompare(a.date)), [weights]);
  const trend = useMemo(() => weightTrend(weights), [weights]);
  const trendByDate = new Map(trend.map((t) => [t.date, t.trend]));
  const existing = list.find((w) => w.date === date);
  const last = list[0];
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), -i));
  const valid = kg != null && kg >= 30 && kg <= 300;
  const jump = valid && last && last.date !== date ? Math.abs(kg! - last.kg) > 3 : false;

  const save = () => {
    useProgress.getState().addWeight({ id: existing?.id ?? uid(), date, kg: Math.round(kg! * 10) / 10 });
    toast.success(existing ? 'Pesagem atualizada' : 'Peso registrado');
    setKg(null);
  };

  return (
    <Screen>
      <Card gap={space.md}>
        <Text variant="h3">Registrar pesagem</Text>
        <ChipGroup size="sm" options={days.map((d) => ({ value: d, label: relativeDayLabel(d) }))} value={date} onChange={setDate} />
        <Row gap="sm" align="flex-end">
          <Col flex={1}>
            <NumberField
              label={existing ? `Já tem ${fmt(existing.kg)} kg neste dia — salvar substitui` : 'Peso'}
              value={kg}
              onChangeValue={setKg}
              decimals={1}
              suffix="kg"
              placeholder={last ? fmt(last.kg) : '70,0'}
            />
          </Col>
          <Button title="Salvar" icon="checkmark" disabled={!valid} onPress={save} />
        </Row>
        {jump && (
          <Notice tone="warning" title="Diferença grande desde a última pesagem">
            Confira o número. Se estiver certo, tudo bem: a tendência absorve variações pontuais.
          </Notice>
        )}
        <Text variant="caption" muted>
          Dica: pese de manhã, depois do banheiro e antes de comer, sempre na mesma balança. 2 a 7 pesagens por semana bastam.
        </Text>
      </Card>

      {trend.length >= 2 && (
        <Card>
          <LineChart points={trend.slice(-60).map((t) => ({ date: t.date, value: t.kg, line: t.trend }))} unit="kg" />
        </Card>
      )}

      <SectionHeader title="Histórico" subtitle="Pesagem e tendência de cada dia" />
      <Card padded={false} gap={0}>
        {list.length === 0 && (
          <Text variant="small" muted style={{ padding: space.lg }}>
            Nenhuma pesagem ainda.
          </Text>
        )}
        {list.slice(0, 60).map((w, i) => (
          <Row key={w.id} gap="md" style={{ paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <Text variant="body" style={{ flex: 1 }}>
              {formatDayMonth(w.date)}
            </Text>
            <Text variant="bodyStrong">{fmt(w.kg)} kg</Text>
            <Text variant="small" muted style={{ width: 92, textAlign: 'right' }}>
              tend. {trendByDate.has(w.date) ? fmt(trendByDate.get(w.date)!) : '—'}
            </Text>
            <IconButton
              icon="trash-outline"
              size={18}
              label="Apagar pesagem"
              color={colors.textMuted}
              onPress={() => {
                useProgress.getState().removeWeight(w.id);
                toast.info('Pesagem apagada', { label: 'Desfazer', onPress: () => useProgress.getState().addWeight({ id: uid(), date: w.date, kg: w.kg }) });
              }}
            />
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
