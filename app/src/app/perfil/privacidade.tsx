import { useRouter } from 'expo-router';
import { useState } from 'react';
import { deleteAccount, exportData, signOut } from '@/features/account';
import { useAIStatus } from '@/features/ai/client';
import { useSession } from '@/lib/sync';
import { cloudEnabled } from '@/lib/supabase';
import { useProfile } from '@/state/profile';
import { Button, Card, Col, ListItem, Notice, Screen, SectionHeader, Text, ToggleRow, dialog, space, toast } from '@/ui';

export default function PrivacyScreen() {
  const router = useRouter();
  const settings = useProfile((s) => s.settings);
  const setSettings = useProfile((s) => s.setSettings);
  const user = useSession((s) => s.user);
  const ai = useAIStatus();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message || 'Algo deu errado.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <Card tone="soft" gap={space.sm}>
        <Text variant="h3">O que fica onde</Text>
        <Text variant="small">
          • <Text variant="small" weight="bold">No aparelho:</Text> tudo, inclusive as fotos de progresso, que nunca saem daqui.
        </Text>
        <Text variant="small">
          • <Text variant="small" weight="bold">Na nuvem</Text> (só com conta): perfil, metas, diário, cardápios, peso, medidas, despensa e alimentos criados, para usar em outro aparelho.
        </Text>
        <Text variant="small">
          • <Text variant="small" weight="bold">Na IA</Text> (só quando você usa): o texto ou a foto da refeição e um resumo do seu dia, sem nome nem e-mail.
        </Text>
      </Card>

      <SectionHeader title="Inteligência artificial" />
      <Card padded={false} gap={0} style={{ paddingHorizontal: space.lg }}>
        <ToggleRow
          icon="sparkles-outline"
          title="Permitir envio para a IA"
          subtitle={
            settings.aiConsent
              ? 'Ligado. As análises de foto e texto e o coach podem usar a IA.'
              : 'Desligado. O app pergunta antes da primeira vez. Sem IA, o registro e o coach usam só o que está no aparelho.'
          }
          value={settings.aiConsent}
          onChange={(aiConsent) => setSettings({ aiConsent })}
        />
      </Card>
      <Text variant="caption" muted>
        A IA é de um provedor externo, contratado pela API. Pelas regras dele, o que é enviado pela API não é usado para treinar modelos. Fotos são reduzidas antes do envio e não ficam guardadas no nosso servidor.
        {ai === 'no-server' ? ' Nesta versão de testes a IA ainda não está ligada.' : ''}
      </Text>

      <SectionHeader title="Seus dados" />
      <Card padded={false} gap={0} style={{ paddingHorizontal: space.lg }}>
        <ListItem
          icon="download-outline"
          title="Baixar meus dados"
          subtitle="Um arquivo com tudo o que o app guarda sobre você (JSON)."
          chevron
          onPress={() =>
            void run('export', async () => {
              const how = await exportData();
              if (how === 'downloaded') toast.success('Arquivo baixado.');
            })
          }
        />
        <ListItem
          icon="trash-outline"
          danger
          title="Apagar os dados deste aparelho"
          subtitle={user ? 'Sai da conta e limpa este aparelho. A cópia na nuvem continua.' : 'Apaga tudo e volta para o começo. Não dá para desfazer.'}
          onPress={() =>
            void run('wipe', async () => {
              const ok = await dialog.confirm('Apagar tudo deste aparelho?', user ? 'Você sai da conta. Seus dados continuam na nuvem e voltam quando entrar de novo.' : 'Perfil, diário, cardápios, peso e fotos serão apagados. Se quiser guardar, baixe seus dados antes.', {
                confirm: 'Apagar',
                danger: true,
                icon: 'trash-outline',
              });
              if (!ok) return;
              await signOut({ wipe: true });
              router.replace('/inicio');
            })
          }
        />
      </Card>

      {cloudEnabled && user && (
        <>
          <SectionHeader title="Conta" />
          <Notice tone="danger" title="Excluir conta">
            Apaga a conta e todos os seus dados na nuvem e neste aparelho. Não dá para desfazer.
          </Notice>
          <Button
            title="Excluir minha conta"
            variant="danger"
            icon="trash-outline"
            loading={busy === 'delete'}
            onPress={() =>
              void run('delete', async () => {
                const ok = await dialog.confirm('Excluir a conta de vez?', `Isso apaga ${user.email ?? 'sua conta'} e todos os dados. Se quiser guardar, baixe seus dados antes.`, {
                  confirm: 'Excluir',
                  danger: true,
                  icon: 'warning-outline',
                });
                if (!ok) return;
                await deleteAccount();
                toast.success('Conta excluída.');
                router.replace('/inicio');
              })
            }
          />
        </>
      )}

      <Col gap="xs" style={{ marginTop: space.md }}>
        <Button title="Termos e política de privacidade" variant="ghost" onPress={() => router.push('/sobre')} />
      </Col>
    </Screen>
  );
}
