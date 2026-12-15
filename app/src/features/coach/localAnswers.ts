import { today } from '@/core/dates';
import { normalize } from '@/core/search';
import { sumMacros } from '@/core/food';
import { MEAL_DEFAULT_TIME, MEAL_LABEL } from '@/core/types';
import { slotsForMeals } from '@/core/nutrition/meals';
import { getCatalog } from '@/features/engine';
import { targetsForDate } from '@/features/goals';
import { buildInsights, proteinIdeas } from '@/features/insights';
import { useDiary } from '@/state/diary';
import { live } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';

/** Perguntas rápidas respondidas no aparelho (sem IA). */
export const QUICK_QUESTIONS = [
  { id: 'falta', text: 'Quanto falta pra bater a meta hoje?' },
  { id: 'agora', text: 'O que eu como agora?' },
  { id: 'proteina', text: 'Ideias pra bater a proteína' },
  { id: 'quilo', text: 'Como montar o prato no por quilo?' },
  { id: 'balanca', text: 'Por que meu peso sobe e desce?' },
] as const;

const r = Math.round;

export function answerLocally(question: string, date = today(), now = new Date()): string {
  const q = normalize(question);
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return 'Termine o cadastro para eu conseguir ajudar com números.';
  const t = targetsForDate(goals, profile, date);
  const entries = live(useDiary.getState().entries).filter((e) => e.date === date);
  const eaten = sumMacros(entries.map((e) => e.macros));

  if (/falta|quanto|meta|sobra|resta/.test(q)) {
    const left = { kcal: t.kcal - eaten.kcal, p: t.protein - eaten.protein, c: t.carbs - eaten.carbs, f: t.fat - eaten.fat };
    if (!entries.length) return `Você ainda não registrou nada hoje. Sua meta é **${r(t.kcal)} kcal**, com **${r(t.protein)} g de proteína**, ${r(t.carbs)} g de carboidrato e ${r(t.fat)} g de gordura.\n[[acao:registrar]]`;
    if (left.kcal <= 0) return `Você já chegou na meta de calorias de hoje (${r(eaten.kcal)} de ${r(t.kcal)} kcal).${left.p > 10 ? ` Ainda faltam ${r(left.p)} g de proteína: se for comer algo, prefira algo magro e proteico.` : ' Bom trabalho!'}`;
    return `Faltam **${r(left.kcal)} kcal** hoje:\n- Proteína: ${r(Math.max(0, left.p))} g\n- Carboidrato: ${r(Math.max(0, left.c))} g\n- Gordura: ${r(Math.max(0, left.f))} g\n[[acao:cardapio]]`;
  }

  if (/agora|proxim|jantar|almoco|lanche|cafe/.test(q)) {
    const minutes = now.getHours() * 60 + now.getMinutes();
    const logged = new Set(entries.map((e) => e.slot));
    const slots = slotsForMeals(profile.mealsPerDay);
    const next = slots.find((s) => !logged.has(s) && MEAL_DEFAULT_TIME[s] >= minutes - 90) ?? slots.find((s) => !logged.has(s));
    const meal = next ? usePlans.getState().days[date]?.meals.find((m) => m.slot === next) : undefined;
    if (!next) return 'Você já registrou todas as refeições de hoje. Se ainda estiver com fome, uma fruta ou um iogurte resolvem sem pesar.';
    if (!meal) return `A próxima é o ${MEAL_LABEL[next].toLowerCase()}. Abra o montador para ver uma sugestão com as suas metas.\n[[acao:montar:${next}]]`;
    const catalog = getCatalog();
    const items = meal.plate.items.map((it) => `- ${catalog.get(it.foodId)?.name ?? it.foodId}: ${it.grams} g`).join('\n');
    return `Para o ${MEAL_LABEL[next].toLowerCase()}, o cardápio de hoje sugere:\n${items}\nNão tem algum item? No montador você troca por outro equivalente.\n[[acao:montar:${next}]]`;
  }

  if (/proteina|whey|frango|ovo/.test(q)) {
    const ideas = proteinIdeas(4);
    return `Boas fontes práticas pra você (com a proteína de cada porção):\n${ideas.map((i) => `- ${i.text}`).join('\n')}\nDistribuir a proteína em 3 a 5 refeições funciona melhor do que concentrar tudo numa só.`;
  }

  if (/quilo|restaurante|buffet|self/.test(q)) {
    const lunch = slotsForMeals(profile.mealsPerDay).includes('almoco') ? 'almoco' : 'jantar';
    return `No por quilo, monte assim:\n- **Metade do prato** de salada e legumes (pouco molho).\n- **Um quarto** de proteína: grelhados primeiro; frituras e empanados só de vez em quando.\n- **Um quarto** de carboidrato: arroz com feijão já é ótimo.\nDepois, fotografe e anote o peso da balança: o app registra pra você.\n[[acao:montar:${lunch}]]`;
  }

  if (/balanca|peso|oscila|sobe|desce|inchad/.test(q)) {
    return 'O peso do dia varia 1 a 2 kg por água, sal, carboidrato, intestino e ciclo menstrual. Por isso o app usa a **tendência** (uma média que suaviza esses picos) e só sugere mudar as calorias no ajuste semanal, com pelo menos duas semanas de dados.\nPese-se nas mesmas condições: de manhã, depois do banheiro, antes de comer.\n[[acao:pesar]]';
  }

  const tips = buildInsights(date, now).slice(0, 2);
  return `Esta versão ainda não tem a IA ligada, então respondo só às perguntas rápidas. Enquanto isso, olha o que vi nos seus dados:\n${tips.map((x) => `- **${x.title}.** ${x.text}`).join('\n') || '- Tudo em dia por aqui!'}`;
}
