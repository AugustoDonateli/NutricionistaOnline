import { useRouter } from 'expo-router';
import { BRAND } from '@/brand';
import { GOAL_LABEL } from '@/core/nutrition/targets';
import { useAIStatus } from '@/features/ai/client';
import { useSession } from '@/lib/sync';
import { cloudEnabled } from '@/lib/supabase';
import { useProfile } from '@/state/profile';
import { Badge, Card, Col, ListItem, MacroLine, Row, Screen, SectionHeader, Text, space } from '@/ui';

export default function ProfileHub() {
  const router = useRouter();
  const profile = useProfile((s) => s.profile);
  const goals = useProfile((s) => s.goals);
  const settings = useProfile((s) => s.settings);
  const user = useSession((s) => s.user);
  const syncStatus = useSession((s) => s.status);
  const ai = useAIStatus();
  if (!profile || !goals) return null;
  const r = settings.reminders;
  const activeReminders = [r.meals && 'refeições', r.weighIn && 'pesagem', r.checkin && 'ajuste semanal'].filter(Boolean);

  return (
    <Screen>
      <Card tone="soft" gap={space.sm}>
        <Row justify="space-between">
          <Text variant="overline" color="primaryDark">
            {GOAL_LABEL[profile.goal]}
          </Text>
          <Badge label={goals.mode === 'manual' ? 'Metas manuais' : 'Metas automáticas'} tone={goals.mode === 'manual' ? 'warning' : 'soft'} />
        </Row>
        <Text variant="title">{Math.round(goals.base.kcal).toLocaleString('pt-BR')} kcal por dia</Text>
        <MacroLine m={goals.base} />
        <Text variant="caption" muted>
          {profile.sex === 'male' ? 'Homem' : 'Mulher'}, {profile.age} anos · {profile.heightCm} cm · {String(profile.weightKg).replace('.', ',')} kg · treina {profile.trainingDays}x por semana
        </Text>
      </Card>

      <SectionHeader title="Seu plano" />
      <Card padded={false} gap={0}>
        <ListItem icon="body-outline" title="Meus dados" subtitle="Objetivo, corpo e treino" chevron onPress={() => router.push('/perfil/dados')} />
        <ListItem icon="restaurant-outline" title="Preferências de comida" subtitle="Estilo, restrições, o que não come, orçamento" chevron onPress={() => router.push('/perfil/preferencias')} />
        <ListItem icon="speedometer-outline" title="Minhas metas" subtitle="Ritmo, ajuste manual, dia de treino com mais carboidrato" chevron onPress={() => router.push('/perfil/metas')} />
        <ListItem icon="notifications-outline" title="Lembretes" subtitle={activeReminders.length ? `Ativos: ${activeReminders.join(', ')}` : 'Desligados'} chevron onPress={() => router.push('/perfil/lembretes')} />
      </Card>

      <SectionHeader title="Conta e dados" />
      <Card padded={false} gap={0}>
        <ListItem
          icon="cloud-outline"
          title="Conta e sincronização"
          subtitle={!cloudEnabled ? 'Seus dados ficam neste aparelho' : user ? `${user.email ?? 'Conectado'} · ${syncStatus === 'error' ? 'erro ao sincronizar' : 'sincronizado'}` : 'Entre para usar a IA e guardar uma cópia na nuvem'}
          chevron
          onPress={() => router.push('/conta')}
        />
        <ListItem icon="shield-checkmark-outline" title="Privacidade e dados" subtitle={`Exportar, apagar${ai === 'ok' ? ', uso de IA' : ''}`} chevron onPress={() => router.push('/perfil/privacidade')} />
        <ListItem icon="star-outline" title={`${BRAND.name} Premium`} subtitle="Veja o que vem no plano completo" chevron onPress={() => router.push('/premium')} />
        <ListItem icon="information-circle-outline" title="Sobre, termos e fontes" chevron onPress={() => router.push('/sobre')} />
      </Card>

      <Col gap="xs" style={{ marginTop: space.md }}>
        <Text variant="caption" muted center>
          {BRAND.name} · versão de testes
        </Text>
      </Col>
    </Screen>
  );
}
