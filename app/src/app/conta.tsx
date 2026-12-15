import { useRouter } from 'expo-router';
import { useState } from 'react';
import { BRAND } from '@/brand';
import { AccountError, resetPassword, signIn, signOut, signUp, validateCredentials } from '@/features/account';
import { syncNow, useSession } from '@/lib/sync';
import { cloudEnabled } from '@/lib/supabase';
import { useProfile } from '@/state/profile';
import { Button, Card, Col, EmptyState, Field, Icon, ListItem, Notice, Row, Screen, Segmented, Text, dialog, space, toast } from '@/ui';

function ago(ms: number | null) {
  if (!ms) return 'ainda não sincronizou';
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
}

export default function AccountScreen() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const status = useSession((s) => s.status);
  const lastSyncAt = useSession((s) => s.lastSyncAt);
  const syncError = useSession((s) => s.error);
  const onboarded = useProfile((s) => s.onboarded);
  const [mode, setMode] = useState<'entrar' | 'criar'>('criar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!cloudEnabled) {
    return (
      <Screen>
        <EmptyState
          icon="phone-portrait-outline"
          title="Tudo fica neste aparelho"
          message={`Nesta versão de testes o ${BRAND.name} ainda não tem contas. Seus dados ficam guardados aqui, e você pode baixar uma cópia em Privacidade.`}
        />
      </Screen>
    );
  }

  if (user) {
    return (
      <Screen>
        <Card gap={space.sm}>
          <Row gap="md">
            <Icon name="person-circle-outline" size={40} color="primary" />
            <Col flex={1} gap={2}>
              <Text variant="bodyStrong">{user.email}</Text>
              <Text variant="small" muted>
                {status === 'syncing' ? 'Sincronizando…' : status === 'error' ? 'Erro ao sincronizar' : `Sincronizado ${ago(lastSyncAt)}`}
              </Text>
            </Col>
          </Row>
          {status === 'error' && syncError && (
            <Notice tone="warning">Não consegui enviar tudo para a nuvem. Seus dados continuam seguros no aparelho; tento de novo sozinho.</Notice>
          )}
        </Card>
        <Card padded={false} gap={0} style={{ paddingHorizontal: space.lg }}>
          <ListItem icon="sync-outline" title="Sincronizar agora" onPress={() => void syncNow().then(() => toast.success('Sincronizado.'))} />
          <ListItem icon="shield-checkmark-outline" title="Privacidade e exclusão da conta" chevron onPress={() => router.push('/perfil/privacidade')} />
          <ListItem
            icon="log-out-outline"
            title="Sair da conta"
            subtitle="Seus dados continuam neste aparelho."
            onPress={async () => {
              const ok = await dialog.confirm('Sair da conta?', 'Os dados continuam neste aparelho. A IA fica indisponível até você entrar de novo.', { confirm: 'Sair' });
              if (!ok) return;
              await signOut();
              toast.success('Você saiu da conta.');
            }}
          />
        </Card>
      </Screen>
    );
  }

  const submit = async () => {
    setError(null);
    setInfo(null);
    const invalid = validateCredentials(email, password);
    if (invalid) return setError(invalid);
    setBusy(true);
    try {
      if (mode === 'criar') await signUp(email, password);
      else await signIn(email, password);
      toast.success(mode === 'criar' ? 'Conta criada. Seus dados já estão indo para a nuvem.' : 'Bem-vindo de volta.');
      if (router.canGoBack()) router.back();
      else router.replace(onboarded ? '/' : '/inicio');
    } catch (e) {
      const err = e as AccountError;
      if (err.code === 'confirm') setInfo(err.message);
      else setError(err.message);
      if (err.code === 'exists') setMode('entrar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button title={mode === 'criar' ? 'Criar conta' : 'Entrar'} size="lg" full loading={busy} onPress={submit} />}>
      <Col gap="xs">
        <Text variant="title">{mode === 'criar' ? 'Crie sua conta' : 'Entre na sua conta'}</Text>
        <Text muted>Com conta você usa a IA (foto, texto e coach) e guarda uma cópia dos dados para outro aparelho.</Text>
      </Col>
      <Segmented
        options={[
          { value: 'criar', label: 'Criar conta' },
          { value: 'entrar', label: 'Já tenho conta' },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError(null);
          setInfo(null);
        }}
      />
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" icon="mail-outline" />
      <Field
        label="Senha"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoComplete={mode === 'criar' ? 'new-password' : 'current-password'}
        textContentType={mode === 'criar' ? 'newPassword' : 'password'}
        icon="lock-closed-outline"
        hint={mode === 'criar' ? 'Pelo menos 8 caracteres.' : undefined}
        right={<Text variant="small" color="primary" onPress={() => setShow((s) => !s)}>{show ? 'Ocultar' : 'Mostrar'}</Text>}
        onSubmitEditing={submit}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      {info && <Notice tone="info">{info}</Notice>}
      {mode === 'entrar' && (
        <Button
          title="Esqueci a senha"
          variant="ghost"
          onPress={async () => {
            if (!/\S+@\S+/.test(email)) return setError('Escreva seu e-mail acima primeiro.');
            try {
              await resetPassword(email);
              setInfo('Se existir uma conta com esse e-mail, enviamos um link para criar uma senha nova.');
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        />
      )}
      <Text variant="caption" muted>
        Ao criar a conta você concorda com os termos e a política de privacidade.{' '}
        <Text variant="caption" color="primary" onPress={() => router.push('/sobre')}>
          Ler
        </Text>
      </Text>
    </Screen>
  );
}
