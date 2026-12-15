import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, today } from '@/core/dates';
import { macrosFor } from '@/core/food';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_LABEL, type MealSlot } from '@/core/types';
import { nextMealSlot } from '@/features/day';
import { getCatalog, logFoods, roundMacros, useDayEntries } from '@/features/engine';
import { aiAvailable } from '@/features/ai/client';
import { uid } from '@/lib/id';
import { useDiary, type LogEntry } from '@/state/diary';
import { live } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import {
  Badge,
  Button,
  Card,
  ChipGroup,
  Divider,
  EmptyState,
  Icon,
  IconButton,
  ListItem,
  MacroLine,
  NumberField,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  Text,
  colors,
  radius,
  space,
  toast,
  useIsWide,
  type IconName,
} from '@/ui';

function Tile({ icon, title, subtitle, onPress, badge }: { icon: IconName; title: string; subtitle: string; onPress: () => void; badge?: string }) {
  const wide = useIsWide();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: wide ? '31.5%' : '48%',
        flexGrow: 1,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderRadius: radius.lg,
        padding: space.lg,
        gap: space.sm,
        borderWidth: 1,
        borderColor: colors.border,
      })}
    >
      <Row justify="space-between" align="flex-start">
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={21} color="primary" />
        </View>
        {badge && <Badge label={badge} tone="accent" />}
      </Row>
      <Text variant="bodyStrong">{title}</Text>
      <Text variant="caption" muted>
        {subtitle}
      </Text>
    </Pressable>
  );
}

function EntrySheet({ entry, onClose }: { entry: LogEntry | null; onClose: () => void }) {
  const [grams, setGrams] = useState<number | null>(entry?.grams ?? null);
  const food = entry ? getCatalog().get(entry.foodId) : undefined;
  if (!entry) return null;
  // Alimentos fora do catálogo (ex.: estimados pela IA) são ajustados proporcionalmente.
  const scalable = !!food || (entry.foodId !== 'rapido' && entry.grams > 0);
  const macrosAt = (g: number) => {
    if (food) return macrosFor(food, g);
    if (entry.grams <= 0) return null;
    const k = g / entry.grams;
    const m = entry.macros;
    return { kcal: m.kcal * k, protein: m.protein * k, carbs: m.carbs * k, fat: m.fat * k, fiber: m.fiber * k };
  };
  return (
    <Sheet
      visible={!!entry}
      onClose={onClose}
      title={entry.name}
      subtitle={`${MEAL_LABEL[entry.slot]} · ${Math.round(entry.macros.kcal)} kcal`}
      footer={
        <Row gap="sm">
          <Button
            title="Apagar"
            variant="danger"
            icon="trash-outline"
            style={{ flex: 1 }}
            onPress={() => {
              useDiary.getState().remove(entry.id);
              toast.info('Registro apagado', { label: 'Desfazer', onPress: () => useDiary.getState().restore(entry) });
              onClose();
            }}
          />
          {scalable && (
            <Button
              title="Salvar"
              style={{ flex: 1 }}
              disabled={!grams}
              onPress={() => {
                useDiary.getState().update(entry.id, { grams: grams!, macros: roundMacros(macrosAt(grams!)!) });
                onClose();
              }}
            />
          )}
        </Row>
      }
    >
      {scalable ? (
        <>
          <NumberField label="Quantidade" suffix="g" value={grams} onChangeValue={setGrams} />
          {grams ? <MacroLine m={macrosAt(grams)!} /> : null}
        </>
      ) : (
        <MacroLine m={entry.macros} />
      )}
      {entry.note && (
        <Text variant="small" muted>
          Você escreveu: “{entry.note}”
        </Text>
      )}
    </Sheet>
  );
}

export default function LogHub() {
  const router = useRouter();
  const date = today();
  const profile = useProfile((s) => s.profile);
  const slots = slotsForMeals(profile?.mealsPerDay ?? 5);
  const day = useDayEntries(date);
  const [slot, setSlot] = useState<MealSlot>(() => nextMealSlot(slots, (s) => (day.bySlot.get(s)?.length ?? 0) > 0) ?? 'almoco');
  const [quickOpen, setQuickOpen] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [editing, setEditing] = useState<LogEntry | null>(null);
  const [qk, setQk] = useState<{ kcal: number | null; p: number | null; c: number | null; f: number | null; name: string }>({ kcal: null, p: null, c: null, f: null, name: '' });
  const favorites = usePlans((s) => s.favorites);
  const ai = aiAvailable();

  const copyYesterday = () => {
    const y = addDays(date, -1);
    const list = live(useDiary.getState().entries).filter((e) => e.date === y && e.slot === slot);
    if (!list.length) {
      toast.info(`Ontem não houve registro em ${MEAL_LABEL[slot]}.`);
      return;
    }
    useDiary.getState().add(list.map((e) => ({ ...e, id: uid(), date, createdAt: Date.now(), deleted: false })));
    toast.success(`${list.length} itens copiados de ontem`);
  };

  const saveQuick = () => {
    const kcal = qk.kcal ?? (qk.p ?? 0) * 4 + (qk.c ?? 0) * 4 + (qk.f ?? 0) * 9;
    useDiary.getState().add([
      {
        id: uid(),
        date,
        slot,
        foodId: 'rapido',
        grams: 0,
        name: qk.name.trim() || 'Calorias rápidas',
        macros: { kcal: Math.round(kcal), protein: qk.p ?? 0, carbs: qk.c ?? 0, fat: qk.f ?? 0, fiber: 0 },
        source: 'rapido',
        createdAt: Date.now(),
      },
    ]);
    setQuickOpen(false);
    setQk({ kcal: null, p: null, c: null, f: null, name: '' });
    toast.success('Registrado');
  };

  const favList = live(favorites);

  return (
    <Screen safeTop title="Registrar" subtitle="O que você comeu? Escolha a refeição e o jeito mais fácil.">
      <ChipGroup size="sm" options={slots.map((s) => ({ value: s, label: MEAL_LABEL[s] }))} value={slot} onChange={setSlot} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Tile icon="search" title="Buscar alimento" subtitle="Mais de 300 alimentos brasileiros" onPress={() => router.push({ pathname: '/alimento/buscar', params: { date, slot } })} />
        <Tile icon="sparkles" title="Escrever o que comi" subtitle="“2 ovos, pão francês e café com leite”" badge={ai ? 'IA' : undefined} onPress={() => router.push({ pathname: '/ia/texto', params: { date, slot } })} />
        <Tile icon="camera" title="Foto do prato" subtitle="A IA estima o que tem e quanto" badge={ai ? 'IA' : undefined} onPress={() => router.push({ pathname: '/ia/foto', params: { date, slot, mode: 'prato' } })} />
        <Tile icon="scale" title="Comida por quilo" subtitle="Foto + peso da balança do restaurante" badge={ai ? 'IA' : undefined} onPress={() => router.push({ pathname: '/ia/foto', params: { date, slot, mode: 'quilo' } })} />
        <Tile icon="barcode" title="Código de barras" subtitle="Produtos de mercado" onPress={() => router.push({ pathname: '/scanner', params: { date, slot } })} />
        <Tile icon="star" title="Refeição favorita" subtitle="Registre uma que você salvou" onPress={() => setFavOpen(true)} />
        <Tile icon="copy" title="Igual a ontem" subtitle={`Copia ${MEAL_LABEL[slot].toLowerCase()} de ontem`} onPress={copyYesterday} />
        <Tile icon="flash" title="Calorias rápidas" subtitle="Só o número, sem detalhar" onPress={() => setQuickOpen(true)} />
      </View>

      <SectionHeader title="Diário de hoje" subtitle={`${Math.round(day.totals.kcal)} kcal · proteína ${Math.round(day.totals.protein)} g`} icon="book-outline" />
      {day.list.length === 0 ? (
        <EmptyState icon="restaurant-outline" title="Nada registrado ainda" message="Use as opções acima ou toque em “Comi este prato” no seu cardápio." />
      ) : (
        slots
          .filter((s) => day.bySlot.get(s)?.length)
          .map((s) => (
            <Card key={s} gap={0}>
              <Row justify="space-between" style={{ marginBottom: space.xs }}>
                <Text variant="h3">{MEAL_LABEL[s]}</Text>
                <Text variant="small" muted>
                  {Math.round(day.bySlot.get(s)!.reduce((a, e) => a + e.macros.kcal, 0))} kcal
                </Text>
              </Row>
              {day.bySlot.get(s)!.map((e, i) => (
                <View key={e.id}>
                  {i > 0 && <Divider />}
                  <ListItem
                    compact
                    title={e.name}
                    subtitle={`${e.foodId === 'rapido' ? '' : `${e.grams} g · `}${Math.round(e.macros.kcal)} kcal · P ${Math.round(e.macros.protein)} g${e.source === 'ia' ? ' · via IA' : e.source === 'plano' ? ' · do cardápio' : ''}`}
                    onPress={() => setEditing(e)}
                    right={
                      <IconButton
                        icon="close"
                        size={18}
                        color={colors.textFaint}
                        label="Apagar"
                        onPress={() => {
                          useDiary.getState().remove(e.id);
                          toast.info('Registro apagado', { label: 'Desfazer', onPress: () => useDiary.getState().restore(e) });
                        }}
                      />
                    }
                  />
                </View>
              ))}
            </Card>
          ))
      )}

      <Sheet
        visible={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Calorias rápidas"
        subtitle={`Em ${MEAL_LABEL[slot]}. Use quando não der para detalhar.`}
        footer={<Button title="Registrar" full disabled={!qk.kcal && !qk.p && !qk.c && !qk.f} onPress={saveQuick} />}
      >
        <NumberField label="Calorias" suffix="kcal" value={qk.kcal} onChangeValue={(v) => setQk({ ...qk, kcal: v })} />
        <Row gap="sm">
          <View style={{ flex: 1 }}>
            <NumberField label="Proteína" suffix="g" value={qk.p} onChangeValue={(v) => setQk({ ...qk, p: v })} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField label="Carbo" suffix="g" value={qk.c} onChangeValue={(v) => setQk({ ...qk, c: v })} />
          </View>
          <View style={{ flex: 1 }}>
            <NumberField label="Gordura" suffix="g" value={qk.f} onChangeValue={(v) => setQk({ ...qk, f: v })} />
          </View>
        </Row>
      </Sheet>

      <Sheet visible={favOpen} onClose={() => setFavOpen(false)} title="Refeições favoritas" subtitle={`Registrar em ${MEAL_LABEL[slot]}`}>
        {favList.length === 0 && <Text muted>Você ainda não salvou nenhuma. No montador, toque em “Favoritar”.</Text>}
        {favList.map((f) => (
          <ListItem
            key={f.id}
            title={f.name}
            subtitle={`${Math.round(f.plate.totals.kcal)} kcal · P ${Math.round(f.plate.totals.protein)} g`}
            icon="star"
            iconColor={colors.accent}
            onPress={() => {
              const cat = getCatalog();
              logFoods(
                f.plate.items.map((it) => ({ food: cat.get(it.foodId)!, grams: it.grams })).filter((x) => x.food),
                date,
                slot,
                'manual',
              );
              setFavOpen(false);
              toast.success(`${f.name} registrado`);
            }}
          />
        ))}
      </Sheet>
      <EntrySheet key={editing?.id ?? 'none'} entry={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}
