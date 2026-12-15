import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { today } from '@/core/dates';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { AIError, callAI, useAIStatus } from '@/features/ai/client';
import { AIUsageNote, logAnalyzed, MealReview } from '@/features/ai/MealReview';
import { parseMealLocally, type MealAnalysis, type MealItem } from '@/features/ai/meal';
import { live } from '@/state/persist';
import { useFoods } from '@/state/foods';
import { useProfile } from '@/state/profile';
import { Button, ChipGroup, Col, Field, Notice, Row, Screen, Text, space } from '@/ui';

const EXAMPLES = [
  '2 ovos mexidos, 1 pão francês com manteiga e café com leite',
  'Arroz, feijão, bife acebolado e salada',
  'Iogurte natural com banana e 2 colheres de aveia',
  'Marmita: 150 g de frango, 4 colheres de arroz e brócolis',
];

/** Contexto com os alimentos que a pessoa cadastrou (a IA pode usá-los pelo id). */
function customList() {
  return live(useFoods.getState().custom)
    .slice(0, 40)
    .map((f) => ({ id: f.id, name: f.brand ? `${f.name} (${f.brand})` : f.name, kcal: f.per100.kcal }));
}

export default function TextLog() {
  const router = useRouter();
  const p = useLocalSearchParams<{ date?: string; slot?: MealSlot }>();
  const date = p.date ?? today();
  const profile = useProfile((s) => s.profile);
  const slots = slotsForMeals(profile?.mealsPerDay ?? 5);
  const [slot, setSlot] = useState<MealSlot>(p.slot && slots.includes(p.slot) ? p.slot : 'almoco');
  const status = useAIStatus();
  const [text, setText] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MealAnalysis | null>(null);
  const [items, setItems] = useState<MealItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saveNew, setSaveNew] = useState(true);
  const abort = useRef<AbortController | null>(null);

  const analyze = async (withAnswer?: string) => {
    const full = withAnswer ? `${text}\n(Resposta à pergunta: ${withAnswer})` : text;
    if (!full.trim()) return;
    setError(null);
    if (status !== 'ok') {
      const r = parseMealLocally(full);
      setResult(r);
      setItems(r.items);
      return;
    }
    setLoading(true);
    abort.current = new AbortController();
    try {
      const r = await callAI<MealAnalysis>('ai-meal', { mode: 'texto', text: full, slot, custom: customList() }, abort.current.signal);
      setResult(r);
      setItems(r.items);
      setAnswer('');
    } catch (e) {
      const msg = e instanceof AIError ? e.message : 'Não foi possível analisar agora.';
      if ((e as AIError).code === 'abort') return;
      // Sem IA no momento: cai para o leitor local, avisando.
      const r = parseMealLocally(full);
      if (r.items.length) {
        setResult({ ...r, notes: `${msg} Usei a leitura sem IA.` });
        setItems(r.items);
      } else setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const confirm = () => {
    logAnalyzed(items, date, slot, { note: text.trim(), saveNew, source: result?.local ? 'manual' : 'ia' });
    router.back();
  };

  return (
    <Screen
      footer={
        result && items.length ? (
          <Row gap="sm">
            <Button title="Refazer" variant="secondary" icon="refresh" onPress={() => (setResult(null), setItems([]))} />
            <Button title={`Registrar no ${MEAL_LABEL[slot].toLowerCase()}`} icon="checkmark" size="lg" style={{ flex: 1 }} onPress={confirm} />
          </Row>
        ) : (
          <Button title={status === 'ok' ? 'Analisar com IA' : 'Ler refeição'} icon="sparkles" size="lg" full loading={loading} disabled={!text.trim()} onPress={() => analyze()} />
        )
      }
    >
      <ChipGroup size="sm" options={slots.map((s) => ({ value: s, label: MEAL_LABEL[s] }))} value={slot} onChange={setSlot} />
      <Field
        label="O que você comeu?"
        placeholder="Ex.: 2 ovos, 1 pão francês e café com leite"
        value={text}
        onChangeText={(t) => {
          setText(t);
          if (result) {
            setResult(null);
            setItems([]);
          }
        }}
        multiline
        numberOfLines={4}
        style={{ minHeight: 96, textAlignVertical: 'top', paddingTop: space.sm }}
        autoFocus
        maxLength={1200}
      />
      {status !== 'ok' && !result && (
        <Notice tone="soft" icon="information-circle-outline" title={status === 'no-account' ? 'Entre na conta para usar a IA' : 'Leitura sem IA'}>
          {status === 'no-account'
            ? 'Sem login, o app lê a sua frase com o catálogo (quantidades e medidas caseiras simples).'
            : 'Esta versão lê a frase usando o catálogo do app. Escreva quantidades: “2 ovos”, “150 g de frango”, “3 colheres de arroz”.'}
        </Notice>
      )}
      {!result && !text && (
        <Col gap="xs">
          <Text variant="label" muted>
            Exemplos
          </Text>
          {EXAMPLES.map((e) => (
            <Button key={e} title={e} variant="ghost" size="sm" onPress={() => setText(e)} style={{ alignSelf: 'flex-start' }} />
          ))}
        </Col>
      )}
      {error && (
        <Notice tone="danger" title="Não deu certo">
          {error}
        </Notice>
      )}
      {result && (
        <Col gap="md">
          {result.question ? (
            <Notice tone="accent" icon="help-circle-outline" title={result.question}>
              <Row gap="sm" style={{ marginTop: space.xs }}>
                <Field placeholder="Sua resposta" value={answer} onChangeText={setAnswer} style={{ flex: 1 }} />
                <Button title="Enviar" size="sm" disabled={!answer.trim()} loading={loading} onPress={() => analyze(answer.trim())} />
              </Row>
            </Notice>
          ) : null}
          {items.length ? (
            <MealReview items={items} onChange={setItems} />
          ) : (
            <Notice tone="warning" title="Não encontrei alimentos nessa frase">
              Tente com quantidades e nomes simples, ou use a busca.
            </Notice>
          )}
          {result.notes ? (
            <Text variant="small" muted>
              {result.notes}
            </Text>
          ) : null}
          {!result.local && items.some((i) => !i.food_id) && (
            <Button
              title={saveNew ? 'Itens estimados serão salvos em “meus alimentos”' : 'Não salvar itens estimados'}
              variant="ghost"
              size="sm"
              icon={saveNew ? 'checkbox' : 'square-outline'}
              onPress={() => setSaveNew((v) => !v)}
              style={{ alignSelf: 'flex-start' }}
            />
          )}
          <Row justify="space-between">
            <Text variant="caption" muted>
              Toque num item para ajustar a quantidade.
            </Text>
            <AIUsageNote usage={result.usage} />
          </Row>
          <Button title="Adicionar outro alimento pela busca" variant="secondary" icon="search" onPress={() => router.push({ pathname: '/alimento/buscar', params: { date, slot } })} />
        </Col>
      )}
    </Screen>
  );
}
