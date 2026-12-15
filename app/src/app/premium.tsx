import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BRAND } from '@/brand';
import { Badge, Button, Card, Col, Icon, Row, Screen, Segmented, Text, colors, radius, space, toast } from '@/ui';

/**
 * Tela de planos. Nesta fase de testes tudo está liberado: ela existe para validar
 * a apresentação e a divisão grátis × premium. Preços são hipóteses (ver docs/plano-comercial.md).
 */
const FEATURES: { label: string; free: string | boolean; premium: string | boolean }[] = [
  { label: 'Metas calculadas e explicadas', free: true, premium: true },
  { label: 'Registro manual e por código de barras', free: true, premium: true },
  { label: 'Montador de prato', free: '5 pratos por semana', premium: 'Ilimitado' },
  { label: 'Cardápio da semana', free: 'Só o de hoje', premium: true },
  { label: 'Ajuste semanal das metas', free: false, premium: true },
  { label: 'Foto do prato e prato por quilo com IA', free: '3 por semana', premium: 'Até 30 por dia' },
  { label: 'Coach com IA', free: false, premium: true },
  { label: 'Despensa e lista de compras com custo', free: false, premium: true },
  { label: 'Fotos, medidas e gráficos de progresso', free: 'Básico', premium: true },
];

const PLANS = {
  anual: { price: 'R$ 179,90 por ano', perMonth: 'R$ 14,99 por mês', note: 'Economize 40%' },
  mensal: { price: 'R$ 24,90 por mês', perMonth: '', note: '' },
};

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Icon name="checkmark-circle" size={20} color="primary" />;
  if (v === false) return <Icon name="remove" size={18} color="textFaint" />;
  return (
    <Text variant="caption" center muted>
      {v}
    </Text>
  );
}

export default function PremiumScreen() {
  const router = useRouter();
  const [plan, setPlan] = useState<'anual' | 'mensal'>('anual');
  const p = PLANS[plan];
  return (
    <Screen
      footer={
        <Col gap="sm">
          <Button title="Começar 7 dias grátis" size="lg" full icon="star" onPress={() => toast.success('Durante os testes tudo já está liberado para você.')} />
          <Text variant="caption" muted center>
            Avisamos 2 dias antes de cobrar. Cancele em um toque, sem ligação.
          </Text>
        </Col>
      }
    >
      <Col gap="xs" style={{ alignItems: 'center' }}>
        <Badge label="Versão de testes: tudo liberado" tone="soft" icon="gift-outline" />
        <Text variant="title" center style={{ marginTop: space.sm }}>
          {BRAND.name} Premium
        </Text>
        <Text muted center>
          O mais perto de ter alguém montando seu prato todo dia, por uma fração do preço de uma consulta.
        </Text>
      </Col>

      <Segmented
        options={[
          { value: 'anual', label: 'Anual' },
          { value: 'mensal', label: 'Mensal' },
        ]}
        value={plan}
        onChange={setPlan}
      />
      <Card tone="soft" gap={space.xs} style={{ alignItems: 'center' }}>
        {p.note ? <Badge label={p.note} tone="accent" /> : null}
        <Text variant="display">{p.perMonth || p.price}</Text>
        {p.perMonth ? (
          <Text variant="small" muted>
            cobrado como {p.price} · preço em teste
          </Text>
        ) : null}
      </Card>

      <Card padded={false} gap={0}>
        <Row style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: colors.surfaceAlt, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}>
          <Text variant="overline" muted style={{ flex: 1 }}>
            Recurso
          </Text>
          <Text variant="overline" muted style={{ width: 84, textAlign: 'center' }}>
            Grátis
          </Text>
          <Text variant="overline" color="primaryDark" style={{ width: 84, textAlign: 'center' }}>
            Premium
          </Text>
        </Row>
        {FEATURES.map((f, i) => (
          <Row key={f.label} style={{ paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <Text variant="small" style={{ flex: 1 }}>
              {f.label}
            </Text>
            <View style={{ width: 84, alignItems: 'center' }}>
              <Cell v={f.free} />
            </View>
            <View style={{ width: 84, alignItems: 'center' }}>
              <Cell v={f.premium} />
            </View>
          </Row>
        ))}
      </Card>
      <Button title="Agora não" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
