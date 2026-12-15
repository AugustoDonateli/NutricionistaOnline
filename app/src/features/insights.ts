import { addDays, daysBetween, today } from '@/core/dates';
import { householdMeasure, isAllowed, sumMacros, type Food } from '@/core/food';
import { MEAL_DEFAULT_TIME, MEAL_LABEL } from '@/core/types';
import { slotsForMeals } from '@/core/nutrition/meals';
import { getCatalog, streak } from '@/features/engine';
import { checkinDue } from '@/features/checkin';
import { isTrainingDay, targetsForDate } from '@/features/goals';
import { useDiary } from '@/state/diary';
import { usePantry } from '@/state/pantry';
import { live } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';
import type { IconName } from '@/ui/Icon';

/**
 * Dicas automáticas do coach, calculadas no aparelho (funcionam sem IA e sem internet).
 * Cada dica é curta, baseada nos dados da pessoa e, quando possível, leva a uma ação.
 */
export interface Insight {
  id: string;
  icon: IconName;
  tone: 'soft' | 'accent' | 'warning' | 'info';
  title: string;
  text: string;
  action?: { label: string; href: string };
  /** Maior = mais importante. */
  priority: number;
}

/** Fontes de proteína práticas que a pessoa come (despensa primeiro). */
export function proteinIdeas(limit = 3): { food: Food; grams: number; protein: number; text: string }[] {
  const { profile } = useProfile.getState();
  if (!profile) return [];
  const catalog = getCatalog();
  const pantryFoods = new Set(Object.values(usePantry.getState().items).filter((p) => p.grams > 0).map((p) => p.marketId));
  const candidates: Food[] = [];
  for (const id of ['frango-grelhado', 'ovo-cozido', 'iogurte-natural', 'atum-agua', 'patinho-moido', 'whey', 'tofu', 'tilapia', 'frango-desfiado', 'clara']) {
    const f = catalog.get(id);
    if (f) candidates.push(f);
  }
  for (const f of catalog.all()) {
    if (candidates.length > 40) break;
    if (f.roles.includes('protein_main') || f.roles.includes('protein_light')) candidates.push(f);
  }
  const seen = new Set<string>();
  return candidates
    .filter((f) => !seen.has(f.id) && seen.add(f.id) && isAllowed(f, profile) && f.per100.p >= 8)
    .map((f) => {
      const grams = f.unit ? f.unit.g * Math.max(1, Math.round(f.portion[1] / f.unit.g)) : f.portion[1];
      const protein = (f.per100.p * grams) / 100;
      const hm = householdMeasure(f, grams);
      const inPantry = f.market ? pantryFoods.has(f.market.id) : false;
      return { food: f, grams, protein, text: `${hm?.text ?? `${grams} g`} de ${f.name.toLowerCase()} (${Math.round(protein)} g)`, score: (inPantry ? 50 : 0) + f.pop * 20 + protein / 5 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function buildInsights(date = today(), now = new Date()): Insight[] {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return [];
  const out: Insight[] = [];
  const minutes = now.getHours() * 60 + now.getMinutes();
  const targets = targetsForDate(goals, profile, date);
  const entriesColl = useDiary.getState().entries;
  const entries = live(entriesColl).filter((e) => e.date === date);
  const eaten = sumMacros(entries.map((e) => e.macros));
  const slots = slotsForMeals(profile.mealsPerDay);
  const loggedSlots = new Set(entries.map((e) => e.slot));
  const training = isTrainingDay(profile, date);

  // Ajuste semanal disponível
  if (checkinDue(date)) {
    out.push({
      id: 'checkin',
      icon: 'analytics-outline',
      tone: 'accent',
      title: 'Seu ajuste da semana está pronto',
      text: 'Leva 1 minuto: o app olha seu peso e o que você comeu e diz se vale mexer nas calorias.',
      action: { label: 'Fazer o ajuste', href: '/checkin' },
      priority: 90,
    });
  }

  // Nada registrado ainda, já passou da primeira refeição
  const first = slots[0];
  if (!entries.length && minutes > MEAL_DEFAULT_TIME[first] + 150) {
    out.push({
      id: 'nada-hoje',
      icon: 'create-outline',
      tone: 'info',
      title: 'Ainda sem registros hoje',
      text: 'Registrar mesmo que aproximado já ajuda o app a acertar suas metas. Que tal começar pelo que você comeu de manhã?',
      action: { label: 'Registrar agora', href: '/registrar' },
      priority: 70,
    });
  }

  // Proteína: quanto falta e ideias concretas
  const proteinLeft = targets.protein - eaten.protein;
  const remainingSlots = slots.filter((s) => !loggedSlots.has(s) && MEAL_DEFAULT_TIME[s] >= minutes - 60).length;
  if (entries.length && proteinLeft > 25 && minutes >= 14 * 60) {
    const ideas = proteinIdeas(2);
    out.push({
      id: 'proteina',
      icon: 'barbell-outline',
      tone: 'warning',
      title: `Faltam ${Math.round(proteinLeft)} g de proteína`,
      text:
        (remainingSlots <= 1 ? 'Sobrou pouca refeição no dia: vale caprichar na próxima. ' : `Dá para dividir entre as ${remainingSlots} refeições que faltam. `) +
        (ideas.length ? `Ideias: ${ideas.map((i) => i.text).join(' ou ')}.` : ''),
      action: { label: 'Montar a próxima refeição', href: '/cardapio' },
      priority: 80,
    });
  }

  // Passou bastante das calorias
  if (eaten.kcal > targets.kcal * 1.12) {
    out.push({
      id: 'acima',
      icon: 'trending-up-outline',
      tone: 'info',
      title: `Hoje passou ${Math.round(eaten.kcal - targets.kcal)} kcal da meta`,
      text: 'Acontece. Um dia não muda o resultado: o que conta é a média da semana. Não precisa compensar amanhã; só volte ao plano.',
      priority: 50,
    });
  }

  // Dia de treino: refeição pré-treino
  if (training && profile.trainingTime !== 'variado') {
    const window = { manha: [5 * 60, 9 * 60], tarde: [11 * 60, 16 * 60], noite: [15 * 60, 19 * 60 + 30] }[profile.trainingTime];
    if (minutes >= window[0] && minutes <= window[1]) {
      out.push({
        id: 'pre-treino',
        icon: 'flash-outline',
        tone: 'soft',
        title: 'Dia de treino',
        text: 'Uma refeição com carboidrato e um pouco de proteína 1 a 3 horas antes ajuda no rendimento (ex.: pão com ovo, banana com iogurte, arroz com frango).',
        priority: 40,
      });
    }
  }

  // Água
  const water = useDiary.getState().water[date] ?? 0;
  if (minutes >= 15 * 60 && water < targets.waterMl * 0.4) {
    out.push({
      id: 'agua',
      icon: 'water-outline',
      tone: 'info',
      title: 'Bora de água',
      text: `Você marcou ${(water / 1000).toFixed(1)} L de ${(targets.waterMl / 1000).toFixed(1)} L. Deixe uma garrafa por perto no treino e no trabalho.`,
      priority: 35,
    });
  }

  // Fibra (só no fim do dia, com registros completos)
  if (entries.length >= 3 && minutes >= 19 * 60 && eaten.fiber < targets.fiber * 0.5) {
    out.push({
      id: 'fibra',
      icon: 'leaf-outline',
      tone: 'soft',
      title: 'Pouca fibra hoje',
      text: 'Feijão, frutas com casca, aveia e salada ajudam na saciedade e no intestino. Amanhã, tente uma porção extra de um deles.',
      priority: 25,
    });
  }

  // Pesagem
  const weights = live(useProgress.getState().weights).sort((a, b) => (a.date < b.date ? 1 : -1));
  const lastW = weights[0];
  if (!lastW || daysBetween(lastW.date, date) >= 7) {
    out.push({
      id: 'peso',
      icon: 'scale-outline',
      tone: 'info',
      title: lastW ? 'Faz uma semana sem pesar' : 'Registre seu peso',
      text: 'Pese de manhã, depois do banheiro, antes de comer. O app usa a média (tendência) e ignora as oscilações do dia a dia.',
      action: { label: 'Registrar peso', href: '/peso' },
      priority: 45,
    });
  }

  // Constância
  const s = streak(entriesColl, date);
  if (s >= 3) {
    out.push({
      id: 'sequencia',
      icon: 'flame-outline',
      tone: 'accent',
      title: `${s} dias seguidos registrando`,
      text: s >= 14 ? 'Isso é constância de verdade. É assim que o resultado aparece.' : 'Constância vale mais que perfeição. Continue assim!',
      priority: 20,
    });
  } else {
    const last7 = new Set(live(entriesColl).filter((e) => e.date >= addDays(date, -7) && e.date < date).map((e) => e.date));
    if (daysBetween(goals.startedAt, date) >= 7 && last7.size < 4) {
      out.push({
        id: 'constancia',
        icon: 'calendar-outline',
        tone: 'info',
        title: `${last7.size} de 7 dias registrados`,
        text: 'Com 4 ou mais dias registrados na semana, o ajuste automático fica confiável. Dica: “Comi este prato” registra o cardápio com um toque.',
        priority: 30,
      });
    }
  }

  // Próxima refeição do cardápio
  const plan = usePlans.getState().days[date];
  const next = slots.find((sl) => !loggedSlots.has(sl) && MEAL_DEFAULT_TIME[sl] >= minutes - 60);
  const meal = next ? plan?.meals.find((m) => m.slot === next) : undefined;
  if (meal) {
    const catalog = getCatalog();
    const names = meal.plate.items.slice(0, 4).map((it) => catalog.get(it.foodId)?.name.toLowerCase()).filter(Boolean);
    out.push({
      id: 'proxima',
      icon: 'restaurant-outline',
      tone: 'soft',
      title: `Próxima: ${MEAL_LABEL[meal.slot].toLowerCase()}`,
      text: `Sugestão do cardápio: ${names.join(', ')}. Não tem algum item? Troque no montador.`,
      action: { label: 'Abrir no montador', href: `/prato/${date}/${meal.slot}` },
      priority: 55,
    });
  }

  return out.sort((a, b) => b.priority - a.priority);
}
