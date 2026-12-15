import Constants from 'expo-constants';
import { Linking } from 'react-native';
import { BRAND, DISCLAIMER } from '@/brand';
import { MAX_AGE, MIN_AGE } from '@/core/screening';
import { Card, Col, Notice, Screen, SectionHeader, Text, space } from '@/ui';

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <SectionHeader title={title} />
      <Card gap={space.sm}>
        {items.map((t) => (
          <Text key={t} variant="small">
            • {t}
          </Text>
        ))}
      </Card>
    </>
  );
}

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen>
      <Col gap="xs">
        <Text variant="title">{BRAND.name}</Text>
        <Text muted>{BRAND.tagline}</Text>
      </Col>
      <Notice tone="info" title="O que o app é (e o que não é)">
        {DISCLAIMER}
      </Notice>

      <Section
        title="Para quem é"
        items={[
          `Adultos de ${MIN_AGE} a ${MAX_AGE} anos, saudáveis, que treinam e querem organizar a alimentação.`,
          'Não é para gestantes ou lactantes, pessoas com diabetes, doença renal, do fígado ou do coração, histórico de transtorno alimentar, uso de remédio para emagrecer ou cirurgia bariátrica. Nesses casos a dieta faz parte do tratamento e precisa de nutricionista e médico.',
          'Se algo mudar na sua saúde, pare de seguir as metas do app e procure um profissional.',
        ]}
      />

      <Section
        title="Termos de uso (resumo)"
        items={[
          'As metas são estimativas feitas com fórmulas aceitas na literatura (gasto em repouso de Mifflin-St Jeor, proteína por quilo, limites mínimos de calorias) e ajustadas pela sua evolução. São um ponto de partida, não uma prescrição.',
          'As sugestões da IA podem errar: confira as porções antes de salvar. Você decide o que come.',
          'O app não promete resultado. O ritmo de mudança depende de sono, treino, constância e de fatores individuais.',
          'Você pode parar de usar, baixar seus dados e apagar a conta quando quiser.',
          'Versão de testes: funções e textos podem mudar antes do lançamento.',
        ]}
      />

      <Section
        title="Privacidade (LGPD)"
        items={[
          'Usamos seus dados só para montar e ajustar o seu plano. Não vendemos dados e não mostramos anúncios.',
          'Dados de saúde que você informa (peso, medidas, respostas da triagem) são tratados como dados sensíveis, com o seu consentimento.',
          'Fotos de progresso ficam só no seu aparelho.',
          'A IA só recebe algo quando você usa uma função de IA, e só depois de você permitir. Dá para desligar em Privacidade.',
          'Seus direitos: ver, corrigir, baixar e apagar seus dados, e retirar o consentimento. Tudo isso está em Perfil > Privacidade.',
          `Contato: ${BRAND.supportEmail}`,
        ]}
      />

      <SectionHeader title="Fontes" />
      <Card gap={space.sm}>
        <Text variant="small">
          • Tabela Brasileira de Composição de Alimentos (TACO), NEPA/Unicamp, complementada com rótulos de produtos e a base USDA FoodData Central para itens que não estão na TACO.
        </Text>
        <Text variant="small">
          • Produtos por código de barras:{' '}
          <Text variant="small" color="primary" onPress={() => void Linking.openURL('https://world.openfoodfacts.org')}>
            Open Food Facts
          </Text>
          , base aberta e colaborativa (licença ODbL). Os valores vêm dos rótulos enviados pela comunidade e podem ter erros.
        </Text>
        <Text variant="small">• Preços de mercado: estimativas próprias, para referência. Use “Comprei” e o preço pago para o app aprender os seus.</Text>
      </Card>

      <Text variant="caption" faint center style={{ marginTop: space.lg }}>
        {BRAND.name} · versão {version} (testes)
      </Text>
    </Screen>
  );
}
