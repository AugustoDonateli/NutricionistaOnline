import { addDays, today, weekdayName } from '@/core/dates';
import { sumMacros } from '@/core/food';
import { trendSeries, weeklyRate } from '@/core/progress/progress';
import { MEAL_LABEL, type Macros } from '@/core/types';
import { MARKET_BY_ID } from '@/data/catalog';
import { getCatalog } from '@/features/engine';
import { isTrainingDay, targetsForDate } from '@/features/goals';
import { BUDGET_OPTIONS, DIET_OPTIONS, EXPERIENCE_OPTIONS, GOAL_OPTIONS, RESTRICTION_OPTIONS, TRAINING_TIME_OPTIONS } from '@/features/profileOptions';
import { useDiary } from '@/state/diary';
import { usePantry } from '@/state/pantry';
import { live } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';

const label = <T extends string>(opts: { value: T; label: string }[], v: T) => opts.find((o) => o.value === v)?.label ?? v;
const r = (n: number) => Math.round(n);
const mac = (m: Macros) => `${r(m.kcal)} kcal, P ${r(m.protein)} g, C ${r(m.carbs)} g, G ${r(m.fat)} g`;

/**
 * Resumo do momento da pessoa para o coach (texto compacto, sem nome nem e-mail).
 * Inclui só o que ajuda a responder: metas, consumo de hoje, cardápio, últimos dias, peso e despensa.
 */
export function coachContext(date = today(), now = new Date()): string {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return 'Pessoa ainda não terminou o cadastro.';
  const catalog = getCatalog();
  const lines: string[] = [];
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const training = isTrainingDay(profile, date);
  lines.push(`Agora: ${weekdayName(date)}, ${hhmm}. Hoje é dia de ${training ? 'treino' : 'descanso'}.`);

  const dislikes = profile.dislikes.map((id) => catalog.get(id)?.name).filter(Boolean).slice(0, 20);
  lines.push(
    [
      `Perfil: ${profile.sex === 'male' ? 'homem' : 'mulher'}, ${profile.age} anos, ${profile.heightCm} cm`,
      `objetivo: ${label(GOAL_OPTIONS, profile.goal).toLowerCase()}`,
      `experiência: ${label(EXPERIENCE_OPTIONS, profile.experience).toLowerCase()}`,
      `treina ${profile.trainingDays}x/semana (${label(TRAINING_TIME_OPTIONS, profile.trainingTime).toLowerCase()})`,
      `${profile.mealsPerDay} refeições/dia`,
      `dieta: ${label(DIET_OPTIONS, profile.dietStyle).toLowerCase()}`,
      profile.restrictions.length ? `restrições: ${profile.restrictions.map((x) => label(RESTRICTION_OPTIONS, x)).join(', ')}` : '',
      `orçamento: ${label(BUDGET_OPTIONS, profile.budget).toLowerCase()}`,
      `suplementos: ${profile.useSupplements ? 'usa' : 'não usa'}`,
    ]
      .filter(Boolean)
      .join('; ') + '.',
  );
  if (dislikes.length) lines.push(`Não come: ${dislikes.join(', ')}.`);

  const t = targetsForDate(goals, profile, date);
  lines.push(`Metas de hoje: ${mac(t)}, fibra ${t.fiber} g, água ${(t.waterMl / 1000).toFixed(1)} L. Metas definidas pelo app (${goals.mode === 'manual' ? 'ajustadas à mão' : 'automáticas'}).`);

  const entries = live(useDiary.getState().entries).filter((e) => e.date === date);
  const eaten = sumMacros(entries.map((e) => e.macros));
  if (entries.length) {
    const bySlot = new Map<string, string[]>();
    for (const e of entries) bySlot.set(e.slot, [...(bySlot.get(e.slot) ?? []), e.foodId === 'rapido' ? `${r(e.macros.kcal)} kcal avulsas` : `${e.name} ${e.grams} g`]);
    lines.push(`Já comeu hoje (${mac(eaten)}):`);
    for (const [slot, items] of bySlot) lines.push(`- ${MEAL_LABEL[slot as keyof typeof MEAL_LABEL]}: ${items.join(', ')}`);
    lines.push(
      `Falta hoje: ${r(t.kcal - eaten.kcal)} kcal, P ${r(t.protein - eaten.protein)} g, C ${r(t.carbs - eaten.carbs)} g, G ${r(t.fat - eaten.fat)} g.`,
    );
  } else {
    lines.push('Ainda não registrou nada hoje.');
  }
  const water = useDiary.getState().water[date] ?? 0;
  if (water) lines.push(`Água hoje: ${(water / 1000).toFixed(1)} L.`);

  const plan = usePlans.getState().days[date];
  if (plan && !plan.deleted && plan.meals.length) {
    lines.push('Cardápio sugerido pelo app para hoje:');
    for (const m of plan.meals) {
      const items = m.plate.items.map((it) => `${catalog.get(it.foodId)?.name ?? it.foodId} ${it.grams} g`).join(', ');
      lines.push(`- ${MEAL_LABEL[m.slot]}${plan.followed[m.slot] ? ' (já comeu)' : ''}: ${items}`);
    }
  }

  // Últimos 7 dias
  const from = addDays(date, -7);
  const week = live(useDiary.getState().entries).filter((e) => e.date >= from && e.date < date);
  const days = new Map<string, Macros>();
  for (const e of week) {
    const d = days.get(e.date) ?? { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    days.set(e.date, { kcal: d.kcal + e.macros.kcal, protein: d.protein + e.macros.protein, carbs: d.carbs + e.macros.carbs, fat: d.fat + e.macros.fat });
  }
  if (days.size) {
    const vals = [...days.values()];
    const avg = (k: keyof Macros) => r(vals.reduce((s, v) => s + v[k], 0) / vals.length);
    lines.push(`Últimos 7 dias: registrou ${days.size} dias; média ${avg('kcal')} kcal e ${avg('protein')} g de proteína nos dias registrados.`);
  } else {
    lines.push('Últimos 7 dias: sem registros.');
  }

  const weights = live(useProgress.getState().weights).map((w) => ({ date: w.date, kg: w.kg }));
  const trend = trendSeries(weights);
  if (trend.length) {
    const last = trend[trend.length - 1];
    const rate = weeklyRate(trend);
    lines.push(
      `Peso: tendência ${last.trend.toFixed(1)} kg (última pesagem ${last.kg.toFixed(1)} kg em ${last.date})${rate != null ? `; ritmo ${rate >= 0 ? '+' : ''}${rate.toFixed(2)} kg/semana` : ''}.`,
    );
  } else {
    lines.push(`Peso informado no cadastro: ${profile.weightKg} kg.`);
  }

  const pantry = Object.values(usePantry.getState().items)
    .filter((p) => p.grams > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 30)
    .map((p) => {
      const name = MARKET_BY_ID.get(p.marketId)?.name ?? p.marketId;
      return p.grams >= 1000 ? `${name} ${(p.grams / 1000).toFixed(1)} kg` : `${name} ${p.grams} g`;
    });
  if (pantry.length) lines.push(`Despensa: ${pantry.join(', ')}.`);

  return lines.join('\n');
}
