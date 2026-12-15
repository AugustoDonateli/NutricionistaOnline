import { today } from '@/core/dates';
import { MEAL_SLOTS, MEAL_LABEL, type MealSlot } from '@/core/types';

/** Atalhos que o coach pode sugerir no fim da resposta: [[acao:ID]] ou [[acao:montar:almoco]]. */
const ACTIONS: Record<string, { label: string; href: string }> = {
  registrar: { label: 'Registrar refeição', href: '/registrar' },
  cardapio: { label: 'Ver cardápio', href: '/cardapio' },
  compras: { label: 'Lista de compras', href: '/compras' },
  despensa: { label: 'Minha despensa', href: '/despensa' },
  pesar: { label: 'Registrar peso', href: '/peso' },
  checkin: { label: 'Ajuste da semana', href: '/checkin' },
  metas: { label: 'Minhas metas', href: '/perfil/metas' },
};

const TAG = /\[\[\s*acao\s*:\s*([a-z_]+)(?:\s*:\s*([a-z_]+))?\s*\]\]/gi;

export function parseCoachText(text: string, date = today()): { body: string; actions: { label: string; href: string }[] } {
  const actions: { label: string; href: string }[] = [];
  const body = text
    .replace(TAG, (_, id: string, arg?: string) => {
      const key = id.toLowerCase();
      if (key === 'montar') {
        const slot = (MEAL_SLOTS as string[]).includes(arg ?? '') ? (arg as MealSlot) : 'almoco';
        actions.push({ label: `Montar ${MEAL_LABEL[slot].toLowerCase()}`, href: `/prato/${date}/${slot}` });
      } else if (ACTIONS[key]) actions.push(ACTIONS[key]);
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const seen = new Set<string>();
  return { body, actions: actions.filter((a) => !seen.has(a.href) && seen.add(a.href)).slice(0, 2) };
}
