import { useRouter } from 'expo-router';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { screen } from '@/core/screening';
import { healthAnswers } from '@/features/profileOptions';
import { useProfile } from '@/state/profile';
import { Button, Card, Col, Icon, Screen, Text, colors, space } from '@/ui';

export default function Blocked() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const draft = useProfile((s) => s.draft);
  const result = screen(healthAnswers(draft));
  const blocked = result.reasons.filter((r) => r.severity === 'blocked');
  const mentionsCvv = blocked.some((r) => r.message.includes('188'));
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Screen
        maxWidth={600}
        footer={
          <Col gap="sm">
            {mentionsCvv && <Button title="Ligar para o CVV (188)" variant="accent" icon="call" onPress={() => void Linking.openURL('tel:188')} full />}
            <Button title="Revisar minhas respostas" variant="secondary" onPress={() => router.back()} full />
          </Col>
        }
      >
        <View style={{ alignItems: 'center', gap: space.md, marginTop: space.xl }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="heart" size={34} color="primary" />
          </View>
          <Text variant="title" center>
            Você merece um cuidado individual
          </Text>
          <Text muted center>
            Pelo que você contou, um plano automático não é a escolha mais segura agora. Isso não é um julgamento: é que o seu caso pede um profissional olhando de perto.
          </Text>
        </View>
        <Col gap="sm">
          {blocked.map((r) => (
            <Card key={r.code} tone="soft">
              <Text>{r.message}</Text>
            </Card>
          ))}
        </Col>
        <Card tone="outline">
          <Text variant="bodyStrong">Como encontrar ajuda</Text>
          <Text variant="small" muted>
            • Nutricionistas: procure no site do Conselho Regional de Nutrição do seu estado ou em convênios e planos de saúde.{'\n'}• Pelo SUS: procure a Unidade Básica de Saúde mais perto de você.{'\n'}• Se estiver em sofrimento emocional, o CVV atende 24 horas, de graça, pelo 188 ou em cvv.org.br.
          </Text>
        </Card>
      </Screen>
    </View>
  );
}
