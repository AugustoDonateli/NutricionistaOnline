import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { today } from '@/core/dates';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { MARKET_BY_ID } from '@/data/catalog';
import { AIError, callAI, useAIStatus } from '@/features/ai/client';
import { AIUsageNote, logAnalyzed, MealReview } from '@/features/ai/MealReview';
import { parseMealLocally, type MealAnalysis, type MealItem } from '@/features/ai/meal';
import { photoToBase64, pickPhoto, type Photo } from '@/features/ai/photo';
import { PantryReview, type PantryAnalysis } from '@/features/ai/PantryReview';
import { useProfile } from '@/state/profile';
import { Badge, Button, Card, ChipGroup, Col, Field, Icon, Notice, NumberField, Row, Screen, Segmented, Text, colors, radius, space } from '@/ui';

type Mode = 'prato' | 'quilo' | 'despensa';

const INTRO: Record<Mode, { title: string; text: string; icon: 'restaurant-outline' | 'scale-outline' | 'basket-outline' }> = {
  prato: {
    title: 'Foto do prato',
    text: 'Tire a foto de cima, com o prato inteiro aparecendo. A IA identifica os alimentos e estima as porções; você confere antes de salvar.',
    icon: 'restaurant-outline',
  },
  quilo: {
    title: 'Comida por quilo',
    text: 'Fotografe o prato e digite o peso que a balança mostrou (sem o prato). A IA divide esse peso entre os alimentos.',
    icon: 'scale-outline',
  },
  despensa: {
    title: 'Despensa, compras ou nota fiscal',
    text: 'Fotografe a geladeira, os armários, as compras na mesa ou o cupom do mercado. Os itens vão para a sua despensa e os preços pagos atualizam a lista de compras.',
    icon: 'basket-outline',
  },
};

export default function PhotoLog() {
  const router = useRouter();
  const p = useLocalSearchParams<{ date?: string; slot?: MealSlot; mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(p.mode === 'quilo' || p.mode === 'despensa' ? p.mode : 'prato');
  const date = p.date ?? today();
  const profile = useProfile((s) => s.profile);
  const slots = slotsForMeals(profile?.mealsPerDay ?? 5);
  const [slot, setSlot] = useState<MealSlot>(p.slot && slots.includes(p.slot) ? p.slot : 'almoco');
  const status = useAIStatus();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meal, setMeal] = useState<MealAnalysis | null>(null);
  const [items, setItems] = useState<MealItem[]>([]);
  const [pantry, setPantry] = useState<PantryAnalysis | null>(null);
  const abort = useRef<AbortController | null>(null);
  const ai = status === 'ok';

  const reset = () => {
    setMeal(null);
    setItems([]);
    setPantry(null);
    setError(null);
  };

  const choose = async (src: 'camera' | 'library') => {
    const ph = await pickPhoto(src);
    if (ph) {
      setPhoto(ph);
      reset();
    }
  };

  /** Por quilo sem IA: a pessoa lista o que pegou e o app divide o peso pelas porções típicas. */
  const quiloLocal = () => {
    const r = parseMealLocally(note);
    const sum = r.items.reduce((s, i) => s + i.grams, 0);
    const scaled = sum > 0 && weight ? r.items.map((i) => ({ ...i, grams: Math.max(1, Math.round((i.grams * weight) / sum)), household: 'proporção estimada', confidence: 'media' as const })) : r.items;
    setMeal({ ...r, items: scaled, notes: r.notes || 'Dividi o peso pelas porções típicas de cada alimento. Ajuste se quiser.' });
    setItems(scaled);
  };

  const analyze = async () => {
    setError(null);
    if (!ai) {
      if (mode === 'quilo') quiloLocal();
      return;
    }
    if (!photo) return;
    setLoading(true);
    abort.current = new AbortController();
    try {
      const image = await photoToBase64(photo);
      if (mode === 'despensa') {
        const r = await callAI<PantryAnalysis>('ai-pantry', { image, media_type: 'image/jpeg', note }, abort.current.signal);
        setPantry(r);
      } else {
        const r = await callAI<MealAnalysis>(
          'ai-meal',
          { mode, image, media_type: 'image/jpeg', text: note, total_grams: mode === 'quilo' ? weight : undefined, slot },
          abort.current.signal,
        );
        setMeal(r);
        setItems(r.items);
      }
    } catch (e) {
      if ((e as AIError).code === 'abort') return;
      setError(e instanceof AIError ? e.message : 'Não foi possível analisar a foto agora.');
    } finally {
      setLoading(false);
    }
  };

  const intro = INTRO[mode];
  const needsWeight = mode === 'quilo' && !weight;
  const canAnalyze = ai ? !!photo && !needsWeight : mode === 'quilo' && !!weight && note.trim().length > 2;
  const hasResult = !!meal || !!pantry;

  const footer =
    meal && items.length ? (
      <Row gap="sm">
        <Button title="Refazer" variant="secondary" icon="refresh" onPress={reset} />
        <Button
          title={`Registrar no ${MEAL_LABEL[slot].toLowerCase()}`}
          icon="checkmark"
          size="lg"
          style={{ flex: 1 }}
          onPress={() => {
            logAnalyzed(items, date, slot, { note: mode === 'quilo' ? `Por quilo: ${weight} g` : 'Foto do prato', saveNew: false, source: meal.local ? 'manual' : 'ia' });
            router.back();
          }}
        />
      </Row>
    ) : pantry ? null : (
      <Button
        title={ai ? 'Analisar foto' : mode === 'quilo' ? 'Dividir o peso' : 'Analisar foto'}
        icon="sparkles"
        size="lg"
        full
        loading={loading}
        disabled={!canAnalyze}
        onPress={analyze}
      />
    );

  return (
    <Screen footer={footer}>
      {!hasResult && (
        <Segmented
          options={[
            { value: 'prato', label: 'Prato' },
            { value: 'quilo', label: 'Por quilo' },
            { value: 'despensa', label: 'Despensa / nota' },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m as Mode);
            reset();
          }}
        />
      )}
      {mode !== 'despensa' && !hasResult && (
        <ChipGroup size="sm" options={slots.map((s) => ({ value: s, label: MEAL_LABEL[s] }))} value={slot} onChange={setSlot} />
      )}

      {!hasResult && (
        <Card gap={space.sm}>
          <Row gap="sm">
            <Icon name={intro.icon} size={22} color="primary" />
            <Text variant="h3">{intro.title}</Text>
            {ai && <Badge label="IA" tone="accent" />}
          </Row>
          <Text variant="small" muted>
            {intro.text}
          </Text>
        </Card>
      )}

      {!ai && (
        <Notice tone="warning" icon="cloud-offline-outline" title={status === 'no-account' ? 'Entre na sua conta para analisar fotos' : 'Análise de foto indisponível nesta versão'}>
          {mode === 'quilo'
            ? 'Sem a IA, liste o que tem no prato e informe o peso: o app divide o peso pelas porções típicas.'
            : mode === 'despensa'
              ? 'Você pode montar a despensa à mão, item por item.'
              : 'Você pode registrar escrevendo o que comeu ou pela busca.'}
        </Notice>
      )}

      {(ai || mode !== 'quilo') && !hasResult && (
        <Col gap="sm">
          {photo ? (
            <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
              <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: Math.max(0.6, Math.min(1.6, photo.width / photo.height)) }} contentFit="cover" />
            </View>
          ) : (
            <View
              style={{
                height: 180,
                borderRadius: radius.lg,
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: colors.borderStrong,
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.sm,
              }}
            >
              <Icon name="camera-outline" size={36} color="textMuted" />
              <Text variant="small" muted>
                Nenhuma foto ainda
              </Text>
            </View>
          )}
          {ai && (
            <Row gap="sm">
              <Button title={photo ? 'Tirar outra' : 'Tirar foto'} icon="camera" variant="secondary" style={{ flex: 1 }} onPress={() => choose('camera')} />
              <Button title="Da galeria" icon="images-outline" variant="secondary" style={{ flex: 1 }} onPress={() => choose('library')} />
            </Row>
          )}
        </Col>
      )}

      {!ai && mode === 'despensa' && <Button title="Abrir minha despensa" icon="basket-outline" onPress={() => router.replace('/despensa')} />}
      {!ai && mode === 'prato' && (
        <Row gap="sm">
          <Button title="Escrever o que comi" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/ia/texto', params: { date, slot } })} />
          <Button title="Buscar" icon="search" variant="secondary" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/alimento/buscar', params: { date, slot } })} />
        </Row>
      )}

      {mode === 'quilo' && !hasResult && (
        <NumberField label="Peso na balança (sem o prato)" suffix="g" value={weight} onChangeValue={setWeight} hint="Muitos restaurantes já descontam o prato. Se não, tire uns 300 g." />
      )}
      {!hasResult && (ai || mode === 'quilo') && (
        <Field
          label={ai ? 'Observação (opcional)' : 'O que tem no prato?'}
          placeholder={ai ? 'Ex.: o frango era empanado; tinha farofa por baixo' : 'Ex.: arroz, feijão, frango grelhado, salada, farofa'}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={300}
        />
      )}

      {error && (
        <Notice tone="danger" title="Não deu certo">
          {error}
        </Notice>
      )}

      {meal && (
        <Col gap="md">
          {photo && (
            <Row gap="md">
              <Image source={{ uri: photo.uri }} style={{ width: 72, height: 72, borderRadius: radius.md }} contentFit="cover" />
              <Col flex={1} gap={2}>
                <Text variant="h3">{mode === 'quilo' ? `Prato de ${weight} g` : 'O que a IA viu'}</Text>
                <Text variant="small" muted>
                  Confira cada item. Toque para ajustar.
                </Text>
              </Col>
            </Row>
          )}
          {meal.question ? (
            <Notice tone="accent" icon="help-circle-outline" title={meal.question}>
              Se mudar algo, ajuste o item na lista ou escreva na observação e analise de novo.
            </Notice>
          ) : null}
          {items.length ? <MealReview items={items} onChange={setItems} /> : <Notice tone="warning" title="Não encontrei alimentos nesta foto" />}
          {meal.notes ? (
            <Text variant="small" muted>
              {meal.notes}
            </Text>
          ) : null}
          <AIUsageNote usage={meal.usage} />
        </Col>
      )}

      {pantry && (
        <PantryReview
          analysis={pantry}
          onDone={() => router.replace('/despensa')}
          onRetry={reset}
          marketName={(id) => MARKET_BY_ID.get(id)?.name}
        />
      )}
    </Screen>
  );
}
