import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { today } from '@/core/dates';
import { BRAND } from '@/brand';
import { AIError, streamAI, useAIStatus } from '@/features/ai/client';
import { coachContext } from '@/features/ai/context';
import { parseCoachText } from '@/features/coach/actions';
import { answerLocally, QUICK_QUESTIONS } from '@/features/coach/localAnswers';
import { RichText } from '@/features/coach/RichText';
import { buildInsights, type Insight } from '@/features/insights';
import { uid } from '@/lib/id';
import { useCoach, type CoachMessage } from '@/state/coach';
import { live } from '@/state/persist';
import { Badge, Button, Card, Col, Field, Icon, IconButton, Row, Screen, Text, colors, dialog, radius, space, toast } from '@/ui';

const AI_QUESTIONS = [
  'O que eu janto pra fechar a proteína de hoje?',
  'Vou comer fora hoje. Como escolho no restaurante?',
  'Monta uma lista de compras barata pra semana',
  'Treino cedo e acordo sem fome. O que faço?',
];

function InsightCard({ insight }: { insight: Insight }) {
  const router = useRouter();
  const tone = { soft: colors.primarySoft, accent: colors.accentSoft, warning: colors.warningSoft, info: colors.infoSoft }[insight.tone];
  return (
    <Card gap={space.sm} style={{ width: 280 }}>
      <Row gap="sm">
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={insight.icon} size={17} color="text" />
        </View>
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
          {insight.title}
        </Text>
      </Row>
      <Text variant="small" muted>
        {insight.text}
      </Text>
      {insight.action && (
        <Button title={insight.action.label} size="sm" variant="soft" onPress={() => router.push(insight.action!.href as never)} style={{ alignSelf: 'flex-start' }} />
      )}
    </Card>
  );
}

function Bubble({ m, onRetry }: { m: Pick<CoachMessage, 'role' | 'text' | 'failed' | 'local'>; onRetry?: () => void }) {
  const router = useRouter();
  const mine = m.role === 'user';
  const { body, actions } = mine ? { body: m.text, actions: [] } : parseCoachText(m.text);
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: space.xs }}>
      <View
        style={{
          maxWidth: '88%',
          paddingHorizontal: space.md,
          paddingVertical: space.sm + 2,
          borderRadius: radius.lg,
          borderBottomRightRadius: mine ? 6 : radius.lg,
          borderBottomLeftRadius: mine ? radius.lg : 6,
          backgroundColor: mine ? colors.primary : colors.surface,
          borderWidth: mine ? 0 : 1,
          borderColor: colors.border,
          opacity: m.failed ? 0.6 : 1,
        }}
      >
        <RichText text={body || '…'} color={mine ? '#fff' : undefined} />
      </View>
      {m.failed && (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text variant="caption" style={{ color: colors.danger }}>
            Não enviada · toque para tentar de novo
          </Text>
        </Pressable>
      )}
      {m.local && !mine && (
        <Text variant="caption" muted>
          Resposta automática (sem IA)
        </Text>
      )}
      {actions.length > 0 && (
        <Row gap="xs" wrap>
          {actions.map((a) => (
            <Button key={a.href} title={a.label} size="sm" variant="secondary" icon="arrow-forward" onPress={() => router.push(a.href as never)} />
          ))}
        </Row>
      )}
    </View>
  );
}

export default function Coach() {
  const status = useAIStatus();
  const ai = status === 'ok';
  const coll = useCoach((s) => s.messages);
  const messages = useMemo(() => live(coll).sort((a, b) => a.createdAt - b.createdAt), [coll]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [insights, setInsights] = useState<Insight[]>([]);
  const scroll = useRef<ScrollViewInstance>(null);
  const abort = useRef<AbortController | null>(null);

  useFocusEffect(
    useCallback(() => {
      setInsights(buildInsights());
    }, []),
  );
  useEffect(() => () => abort.current?.abort(), []);

  const toEnd = () => requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));

  const send = async (text: string, retryOf?: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    const store = useCoach.getState();
    if (retryOf) store.update(retryOf, { deleted: true });
    const userMsg: Omit<CoachMessage, 'updatedAt'> = { id: uid(), role: 'user', text: q, createdAt: Date.now() };
    store.add(userMsg);
    toEnd();
    if (!ai) {
      store.add({ id: uid(), role: 'assistant', text: answerLocally(q), createdAt: Date.now() + 1, local: true });
      toEnd();
      return;
    }
    setBusy(true);
    setStreaming('');
    abort.current = new AbortController();
    try {
      const history = [...messages, userMsg]
        .filter((m) => !m.failed && !m.local)
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));
      const full = await streamAI(
        'ai-coach',
        { messages: history, context: coachContext() },
        (t) => {
          setStreaming(t);
          toEnd();
        },
        abort.current.signal,
      );
      useCoach.getState().add({ id: uid(), role: 'assistant', text: full, createdAt: Date.now() });
      useCoach.getState().countUse(today());
    } catch (e) {
      const err = e as AIError;
      if (err.code !== 'abort') {
        useCoach.getState().update(userMsg.id, { failed: true });
        toast.error(err.message || 'Não consegui responder agora.');
      } else {
        useCoach.getState().update(userMsg.id, { deleted: true });
      }
    } finally {
      setBusy(false);
      setStreaming(null);
      toEnd();
    }
  };

  const clear = async () => {
    if (await dialog.confirm('Apagar a conversa?', 'As mensagens somem deste aparelho.', { confirm: 'Apagar', danger: true })) useCoach.getState().clear();
  };

  const empty = messages.length === 0;
  const suggestions = ai ? AI_QUESTIONS : QUICK_QUESTIONS.map((x) => x.text);

  return (
    <Screen
      title="Coach"
      subtitle={ai ? 'Pergunte qualquer coisa sobre a sua alimentação' : 'Dicas e respostas rápidas com os seus dados'}
      safeTop
      scroll={false}
      padded={false}
      headerRight={messages.length ? <IconButton icon="trash-outline" label="Apagar conversa" onPress={clear} /> : undefined}
      contentStyle={{ paddingHorizontal: 0 }}
      footer={
        <Col gap="sm">
          {!empty && !busy && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
              {suggestions.map((s) => (
                <Pressable key={s} onPress={() => send(s)} style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}>
                  <Text variant="small">{s}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Row gap="sm" align="flex-end">
            <View style={{ flex: 1 }}>
              <Field
                placeholder={ai ? 'Escreva sua pergunta…' : 'Pergunte (respostas automáticas)'}
                value={input}
                onChangeText={setInput}
                multiline
                maxLength={1000}
                onSubmitEditing={() => send(input)}
                blurOnSubmit
                returnKeyType="send"
              />
            </View>
            {busy ? (
              <IconButton icon="stop-circle-outline" label="Parar" onPress={() => abort.current?.abort()} />
            ) : (
              <IconButton icon="send" label="Enviar" color="#fff" bg={input.trim() ? colors.primary : colors.borderStrong} onPress={() => send(input)} />
            )}
          </Row>
        </Col>
      }
    >
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => !empty && toEnd()}>
        {insights.length > 0 && (
          <Col gap="sm">
            <Row gap="sm" px="lg" style={{ paddingTop: space.sm }}>
              <Text variant="overline" muted>
                Para hoje
              </Text>
              <Badge label={String(insights.length)} tone="neutral" />
            </Row>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
              {insights.map((i) => (
                <InsightCard key={i.id} insight={i} />
              ))}
            </ScrollView>
          </Col>
        )}

        <Col gap="md" px="lg">
          {empty && (
            <Card tone="soft" gap={space.sm}>
              <Row gap="sm">
                <Icon name="chatbubbles-outline" size={22} color="primary" />
                <Text variant="h3">Oi! Sou o coach do {BRAND.name}.</Text>
              </Row>
              <Text variant="small">
                {ai
                  ? 'Conheço suas metas, o que você comeu hoje, seu cardápio e sua despensa. Pergunte o que comer, como ajustar uma refeição, o que pedir no restaurante…'
                  : 'Nesta versão a IA ainda não está ligada. Toque numa pergunta abaixo e eu respondo com base nos seus dados.'}
              </Text>
              <Col gap="xs" style={{ marginTop: space.xs }}>
                {suggestions.map((s) => (
                  <Button key={s} title={s} variant="secondary" size="sm" onPress={() => send(s)} style={{ alignSelf: 'flex-start' }} />
                ))}
              </Col>
              {status === 'no-account' && (
                <Text variant="caption" muted>
                  Entre na sua conta (Perfil &gt; Conta) para conversar com a IA.
                </Text>
              )}
            </Card>
          )}
          {messages.map((m) => (
            <Bubble key={m.id} m={m} onRetry={() => send(m.text, m.id)} />
          ))}
          {streaming != null && (
            <View style={{ alignItems: 'flex-start' }}>
              {streaming ? (
                <Bubble m={{ role: 'assistant', text: streaming }} />
              ) : (
                <Row gap="sm" style={{ padding: space.sm }}>
                  <ActivityIndicator color={colors.primary} />
                  <Text variant="small" muted>
                    Pensando…
                  </Text>
                </Row>
              )}
            </View>
          )}
          <Text variant="caption" muted center>
            O coach orienta sobre alimentação para pessoas saudáveis e não substitui nutricionista ou médico.
          </Text>
        </Col>
      </ScrollView>
    </Screen>
  );
}
