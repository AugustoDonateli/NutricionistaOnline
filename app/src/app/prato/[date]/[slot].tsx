import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { householdMeasure, macrosFor, slotKind } from '@/core/food';
import { relativeDayLabel } from '@/core/dates';
import { addItem, rebalance, removeItem, setPortion, swapOptions, toggleLock, TEMPLATES, templatesFor, type Plate } from '@/core/plate/compose';
import { FIT_LABEL } from '@/core/plate/solver';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { buildComposeContext, ensureDayPlan, followMeal, priceFor, regenerateMeal, unfollowMeal, updateMealPlate, useCatalog, setMealLocked } from '@/features/engine';
import { PlateView } from '@/features/plate/PlateView';
import { SharePlateButton } from '@/features/plate/SharePlate';
import { uid } from '@/lib/id';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import {
  Badge,
  Button,
  Card,
  Chip,
  Col,
  Divider,
  Icon,
  IconButton,
  ListItem,
  MacroLine,
  ProgressBar,
  Row,
  Screen,
  Sheet,
  Slider,
  Text,
  colors,
  dialog,
  macroColor,
  macroLabel,
  space,
  toast,
} from '@/ui';

const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');

function MacroCompare({ plate }: { plate: Plate }) {
  const keys = ['kcal', 'protein', 'carbs', 'fat'] as const;
  return (
    <Row gap="md" wrap style={{ rowGap: space.sm }}>
      {keys.map((k) => {
        const v = plate.totals[k];
        const t = plate.targets[k];
        const diff = v - t;
        return (
          <View key={k} style={{ flex: 1, minWidth: 70, gap: 4 }}>
            <Text variant="caption" muted>
              {macroLabel[k]}
            </Text>
            <ProgressBar value={v} max={t} color={macroColor[k]} height={6} />
            <Text variant="label" style={{ fontVariant: ['tabular-nums'] }}>
              {fmt(v)}
              <Text variant="caption" faint>
                {' '}
                / {fmt(t)}
                {k === 'kcal' ? '' : ' g'}
              </Text>
            </Text>
            {Math.abs(diff) >= (k === 'kcal' ? 25 : 3) && (
              <Text variant="caption" style={{ color: Math.abs(diff) / Math.max(t, 1) > 0.15 ? colors.warning : colors.textFaint }}>
                {diff > 0 ? '+' : '−'}
                {fmt(Math.abs(diff))}
                {k === 'kcal' ? ' kcal' : ' g'}
              </Text>
            )}
          </View>
        );
      })}
    </Row>
  );
}

export default function PlateBuilder() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date: string; slot: MealSlot }>();
  const date = params.date;
  const slot = params.slot;
  const { width } = useWindowDimensions();
  const { index: catalog } = useCatalog();
  const plan = usePlans((s) => s.days[date]);
  const favorites = usePlans((s) => s.favorites);
  const patchProfile = useProfile((s) => s.patchProfile);
  const profile = useProfile((s) => s.profile);
  const [selected, setSelected] = useState<number | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const undo = useRef<Plate[]>([]);
  const [, force] = useState(0);
  const [dragGrams, setDragGrams] = useState<number | null>(null);

  useEffect(() => {
    if (!plan || plan.deleted || !plan.meals.length) ensureDayPlan(date);
  }, [date, plan]);

  const meal = plan?.meals.find((m) => m.slot === slot);
  const plate = meal?.plate;
  const followed = !!plan?.followed[slot];
  const kind = slotKind(slot);
  const ctx = useMemo(() => buildComposeContext(date, 'montador'), [date, profile, plate]);
  const swaps = useMemo(() => (swapOpen && plate && ctx && selected != null ? swapOptions(plate, selected, kind, ctx, 8) : []), [swapOpen, plate, ctx, selected, kind]);
  const templates = useMemo(() => (ctx ? templatesFor(kind, ctx, meal?.tag) : []), [ctx, kind, meal?.tag]);

  if (!plate || !ctx) {
    return (
      <Screen>
        <Stack.Screen options={{ title: MEAL_LABEL[slot] ?? 'Montador' }} />
        <Text muted>Montando seu prato…</Text>
      </Screen>
    );
  }

  const commit = (next: Plate, keepSelection = true) => {
    undo.current.push(plate);
    if (undo.current.length > 30) undo.current.shift();
    updateMealPlate(date, slot, next);
    if (!keepSelection) setSelected(null);
    force((x) => x + 1);
  };

  const sel = selected != null ? plate.items[selected] : null;
  const selFood = sel ? catalog.get(sel.foodId) : null;
  const shownGrams = dragGrams ?? sel?.grams ?? 0;
  const hm = selFood ? householdMeasure(selFood, shownGrams) : null;
  const plateSize = Math.min(width - 32, 400);
  const isFav = Object.values(favorites).some((f) => !f.deleted && JSON.stringify(f.plate.items.map((i) => i.foodId).sort()) === JSON.stringify(plate.items.map((i) => i.foodId).sort()));

  return (
    <Screen
      footer={
        <Row gap="sm">
          {followed ? (
            <Button title="Desfazer registro" variant="secondary" icon="arrow-undo" style={{ flex: 1 }} onPress={() => unfollowMeal(date, slot)} />
          ) : (
            <Button
              title="Comi este prato"
              icon="checkmark-circle"
              style={{ flex: 1 }}
              onPress={() => {
                followMeal(date, slot);
                toast.success(`${MEAL_LABEL[slot]} registrado`, { label: 'Desfazer', onPress: () => unfollowMeal(date, slot) });
                router.back();
              }}
            />
          )}
        </Row>
      }
    >
      <Stack.Screen
        options={{
          title: `${MEAL_LABEL[slot]} · ${relativeDayLabel(date)}`,
          headerRight: () => (
            <Row gap={0}>
              <IconButton
                icon="arrow-undo-outline"
                label="Desfazer"
                disabled={!undo.current.length}
                color={undo.current.length ? colors.text : colors.textFaint}
                onPress={() => {
                  const prev = undo.current.pop();
                  if (prev) {
                    updateMealPlate(date, slot, prev);
                    force((x) => x + 1);
                  }
                }}
              />
              <SharePlateButton plate={plate} title={MEAL_LABEL[slot]} />
            </Row>
          ),
        }}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {templates.map((t) => (
          <Chip
            key={t.id}
            label={t.label}
            size="sm"
            selected={t.id === plate.templateId}
            onPress={() => {
              undo.current.push(plate);
              regenerateMeal(date, slot, t.id);
              setSelected(null);
            }}
          />
        ))}
      </ScrollView>

      <View style={{ alignItems: 'center' }}>
        <PlateView
          items={plate.items}
          container={plate.container}
          catalog={catalog}
          size={plateSize}
          selected={selected}
          onItemPress={(i) => {
            setDragGrams(null);
            setSelected((cur) => (cur === i ? null : i));
          }}
          labels
          seed={`${date}${slot}`}
        />
      </View>

      <Card gap={space.md}>
        <Row justify="space-between">
          <Text variant="h3">Total do prato</Text>
          <Row gap="sm">
            <Text variant="caption" muted>
              ≈ R$ {plate.cost.toFixed(2).replace('.', ',')}
            </Text>
            <Badge label={FIT_LABEL[plate.fit]} tone={plate.fit === 'great' || plate.fit === 'good' ? 'soft' : plate.fit === 'fair' ? 'warning' : 'danger'} />
          </Row>
        </Row>
        <MacroCompare plate={plate} />
      </Card>

      {sel && selFood ? (
        <Card gap={space.md} style={{ borderWidth: 2, borderColor: colors.accent }}>
          <Row justify="space-between" align="flex-start">
            <Col flex={1} gap={2}>
              <Text variant="h3">{selFood.name}</Text>
              <Text variant="small" muted>
                {hm ? `${hm.text} · ` : ''}
                {fmt(shownGrams)} g
              </Text>
            </Col>
            <IconButton icon="close" label="Fechar" onPress={() => setSelected(null)} />
          </Row>
          <Slider
            value={shownGrams}
            min={selFood.portion[0]}
            max={Math.max(selFood.portion[2], sel.grams)}
            step={selFood.step}
            marks={[selFood.portion[1]]}
            onChange={setDragGrams}
            onEnd={(g) => {
              setDragGrams(null);
              commit(setPortion(plate, selected!, g, { catalog, price: priceFor }));
            }}
          />
          <MacroLine m={macrosFor(selFood, shownGrams)} />
          <Text variant="caption" faint>
            Ao mudar a porção, este item fica travado e os outros se ajustam para bater a meta.
          </Text>
          <Row gap="sm" wrap>
            <Button title="Trocar" icon="swap-horizontal" size="sm" onPress={() => setSwapOpen(true)} />
            <Button
              title={sel.locked ? 'Destravar' : 'Travar porção'}
              icon={sel.locked ? 'lock-open-outline' : 'lock-closed-outline'}
              variant="secondary"
              size="sm"
              onPress={() => commit(toggleLock(plate, selected!))}
            />
            <Button title="Tirar do prato" icon="trash-outline" variant="danger" size="sm" onPress={() => commit(removeItem(plate, selected!, { catalog, price: priceFor }), false)} />
            <Button
              title="Não gosto"
              icon="thumbs-down-outline"
              variant="ghost"
              size="sm"
              onPress={async () => {
                const ok = await dialog.confirm('Tirar dos seus cardápios?', `"${selFood.name}" não vai mais aparecer nas sugestões. Dá para desfazer em Preferências.`, { confirm: 'Não sugerir mais' });
                if (!ok || !profile) return;
                patchProfile({ dislikes: Array.from(new Set([...profile.dislikes, selFood.id])) });
                const nextCtx = buildComposeContext(date, 'montador');
                const alt = nextCtx ? swapOptions(plate, selected!, kind, nextCtx, 1)[0] : null;
                commit(alt ?? removeItem(plate, selected!, { catalog, price: priceFor }));
                toast.info('Anotado. Trocamos por outra opção.');
              }}
            />
          </Row>
        </Card>
      ) : (
        <Card gap={0}>
          <Text variant="caption" muted style={{ marginBottom: space.xs }}>
            Toque numa peça do prato (ou na lista) para ajustar ou trocar.
          </Text>
          {plate.items.map((it, i) => {
            const f = catalog.get(it.foodId);
            if (!f) return null;
            const h = householdMeasure(f, it.grams);
            return (
              <View key={`${it.foodId}${i}`}>
                {i > 0 && <Divider />}
                <ListItem
                  compact
                  title={f.name}
                  subtitle={`${h ? h.text + ' · ' : ''}${it.grams} g · ${fmt(macrosFor(f, it.grams).kcal)} kcal`}
                  left={<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: f.look.color, borderWidth: 1, borderColor: colors.borderStrong }} />}
                  right={it.locked ? <Icon name="lock-closed" size={14} color="textFaint" /> : undefined}
                  chevron
                  onPress={() => setSelected(i)}
                />
              </View>
            );
          })}
        </Card>
      )}

      <Row gap="sm" wrap>
        <Button title="Adicionar alimento" icon="add" variant="secondary" size="sm" onPress={() => router.push({ pathname: '/alimento/buscar', params: { date, slot, mode: 'prato' } })} />
        <Button title="Reequilibrar" icon="refresh" variant="secondary" size="sm" onPress={() => commit(rebalance(plate, { catalog, price: priceFor }))} />
        <Button
          title="Outra opção"
          icon="shuffle"
          variant="secondary"
          size="sm"
          onPress={() => {
            undo.current.push(plate);
            regenerateMeal(date, slot);
            setSelected(null);
          }}
        />
        <Button title="Trocar modelo" icon="grid-outline" variant="ghost" size="sm" onPress={() => setTemplateOpen(true)} />
        <Button
          title={meal?.locked ? 'Destravar refeição' : 'Travar refeição'}
          icon={meal?.locked ? 'lock-open-outline' : 'lock-closed-outline'}
          variant="ghost"
          size="sm"
          onPress={() => {
            setMealLocked(date, slot, !meal?.locked);
            toast.info(meal?.locked ? 'Refeição destravada' : 'Refeição travada: não muda ao gerar o cardápio de novo');
          }}
        />
        <Button
          title={isFav ? 'Nos favoritos' : 'Favoritar'}
          icon={isFav ? 'star' : 'star-outline'}
          variant="ghost"
          size="sm"
          disabled={isFav}
          onPress={() => {
            const names = plate.items
              .slice(0, 3)
              .map((i) => catalog.get(i.foodId)?.name.split(',')[0].toLowerCase())
              .filter(Boolean);
            usePlans.getState().saveFavorite({ id: uid(), name: names.join(', '), kind, plate, createdAt: Date.now() });
            toast.success('Salvo nos favoritos');
          }}
        />
      </Row>

      <Sheet visible={swapOpen} onClose={() => setSwapOpen(false)} title={selFood ? `Trocar ${selFood.name.split(',')[0].toLowerCase()}` : 'Trocar'} subtitle="As porções já vêm recalculadas para bater a meta.">
        {swaps.length === 0 && <Text muted>Não encontramos substitutos para este item com suas preferências.</Text>}
        {swaps.map((p, k) => {
          const it = p.items[selected ?? 0];
          const f = it && catalog.get(it.foodId);
          if (!f) return null;
          const h = householdMeasure(f, it.grams);
          return (
            <ListItem
              key={k}
              title={f.name}
              subtitle={`${h ? h.text + ' · ' : ''}${it.grams} g · prato com ${fmt(p.totals.kcal)} kcal e ${fmt(p.totals.protein)} g de proteína`}
              left={<View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: f.look.color, borderWidth: 1, borderColor: colors.borderStrong }} />}
              right={<Badge label={FIT_LABEL[p.fit]} tone={p.fit === 'great' || p.fit === 'good' ? 'soft' : 'warning'} />}
              onPress={() => {
                commit(p);
                setSwapOpen(false);
              }}
            />
          );
        })}
      </Sheet>

      <Sheet visible={templateOpen} onClose={() => setTemplateOpen(false)} title="Tipo de refeição" subtitle="Monta de novo com outro modelo.">
        {templates.map((t) => (
          <ListItem
            key={t.id}
            title={t.label}
            icon={t.id === plate.templateId ? 'radio-button-on' : 'radio-button-off'}
            iconColor={t.id === plate.templateId ? colors.primary : undefined}
            onPress={() => {
              undo.current.push(plate);
              regenerateMeal(date, slot, t.id);
              setSelected(null);
              setTemplateOpen(false);
            }}
          />
        ))}
        {templates.length === 0 && <Text muted>Sem outros modelos para esta refeição.</Text>}
        <Text variant="caption" faint>
          {TEMPLATES.length} modelos no total; mostramos os que combinam com esta refeição e com suas preferências.
        </Text>
      </Sheet>
      {Platform.OS === 'web' && <View style={{ height: space.lg }} />}
    </Screen>
  );
}
