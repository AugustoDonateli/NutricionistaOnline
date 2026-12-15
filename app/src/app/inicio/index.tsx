import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND, DISCLAIMER } from '@/brand';
import { cloudEnabled } from '@/lib/supabase';
import { Button, Col, Icon, Row, Text, colors, radius, space, type IconName } from '@/ui';
import { PlateView } from '@/features/plate/PlateView';
import { baseCatalog } from '@/data/catalog';

const DEMO = [
  { foodId: 'arroz-branco', grams: 140, slotKey: 'base' },
  { foodId: 'feijao-carioca', grams: 100, slotKey: 'leg' },
  { foodId: 'frango-grelhado', grams: 130, slotKey: 'prot' },
  { foodId: 'alface', grams: 40, slotKey: 'sal' },
  { foodId: 'tomate', grams: 60, slotKey: 'sal2' },
  { foodId: 'brocolis', grams: 70, slotKey: 'leg2' },
];

function Bullet({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <Row gap="md" align="flex-start">
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color="primary" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="small" muted>
          {text}
        </Text>
      </View>
    </Row>
  );
}

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: space.xl, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, gap: space.lg }}>
        <Row gap="sm">
          <View style={{ width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="restaurant" size={18} color={colors.white} />
          </View>
          <Text variant="h2">{BRAND.name}</Text>
        </Row>
        <View style={{ alignItems: 'center', marginVertical: space.sm }}>
          <PlateView items={DEMO} container="prato" catalog={baseCatalog} size={220} seed="boas-vindas" />
        </View>
        <Text variant="display">Seu prato do dia, montado para o seu treino.</Text>
        <Col gap="md">
          <Bullet icon="calculator-outline" title="Metas calculadas para você" text="Calorias e proteína pelo seu corpo, treino e objetivo, com a conta explicada." />
          <Bullet icon="grid-outline" title="Monte o prato como um quebra-cabeça" text="Troque peças, ajuste porções e veja tudo se reequilibrar na hora." />
          <Bullet icon="cart-outline" title="Com o que você tem em casa" text="Usa sua despensa e gera a lista de compras da semana." />
        </Col>
        <View style={{ flex: 1 }} />
        <Col gap="sm">
          <Button title="Começar agora" size="lg" iconRight="arrow-forward" onPress={() => router.push('/inicio/objetivo')} full />
          {cloudEnabled && <Button title="Já tenho conta" variant="ghost" onPress={() => router.push('/conta')} full />}
          <Text variant="caption" faint center>
            {DISCLAIMER}
          </Text>
        </Col>
      </View>
    </View>
  );
}
