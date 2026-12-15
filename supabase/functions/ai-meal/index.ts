// Analisa uma refeição descrita em texto e/ou em foto (prato montado ou comida por quilo).
// Entrada: { text?, image?: base64, media_type?, mode: 'texto'|'prato'|'quilo', total_grams?, slot?, custom?: [{id,name,kcal}] }
// Saída:   { items: [...], question, notes, usage: { used, limit } }
import { checkLimits, structured } from '../_shared/ai.ts';
import { requireUser } from '../_shared/auth.ts';
import { FOOD_IDS } from '../_shared/catalog.ts';
import { clip, HttpError, json, serve } from '../_shared/http.ts';
import { MEAL_SYSTEM } from '../_shared/prompts.ts';
import { cleanMeal, MEAL_SCHEMA, MealOut } from '../_shared/schemas.ts';

const MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SLOT_LABEL: Record<string, string> = {
  cafe: 'café da manhã',
  lanche_manha: 'lanche da manhã',
  almoco: 'almoço',
  lanche_tarde: 'lanche da tarde',
  jantar: 'jantar',
  ceia: 'ceia',
};

serve(async (req, body) => {
  const user = await requireUser(req);
  const mode = ['texto', 'prato', 'quilo'].includes(body.mode) ? body.mode : 'texto';
  const text = clip(body.text, 1200).trim();
  const image = typeof body.image === 'string' ? body.image : '';
  if (mode === 'texto' && !text) throw new HttpError(400, 'Escreva o que você comeu.', 'empty');
  if (mode !== 'texto' && !image) throw new HttpError(400, 'Envie uma foto do prato.', 'empty');
  if (image && image.length > 2_800_000) throw new HttpError(413, 'A foto ficou grande demais. Tente de novo.', 'too_big');
  const mediaType = MEDIA.has(body.media_type) ? body.media_type : 'image/jpeg';
  const totalGrams = Number(body.total_grams) > 0 ? Math.min(3000, Math.round(Number(body.total_grams))) : 0;
  if (mode === 'quilo' && !totalGrams) throw new HttpError(400, 'Informe o peso da balança.', 'empty');

  // Alimentos cadastrados pela própria pessoa (vão fora do cache: mudam por usuário).
  const custom: { id: string; name: string; kcal: number }[] = Array.isArray(body.custom)
    ? body.custom
        .slice(0, 40)
        .filter((c: any) => typeof c?.id === 'string' && typeof c?.name === 'string')
        .map((c: any) => ({ id: c.id.slice(0, 60), name: c.name.slice(0, 60), kcal: Math.round(Number(c.kcal) || 0) }))
    : [];
  const customIds = new Set(custom.map((c) => c.id));

  const usage = await checkLimits(user.id);

  const parts: string[] = [];
  if (body.slot && SLOT_LABEL[body.slot]) parts.push(`Refeição: ${SLOT_LABEL[body.slot]}.`);
  if (custom.length) {
    parts.push(
      `Alimentos que a pessoa cadastrou (também valem como id):\n${custom.map((c) => `${c.id}|${c.name}|${c.kcal}`).join('\n')}`,
    );
  }
  if (mode === 'prato') {
    parts.push(
      'Foto de uma refeição. Identifique cada alimento e estime as gramas pelo tamanho no recipiente (prato raso comum tem cerca de 26 cm; colher de servir rasa de arroz ≈ 45 g).',
    );
  }
  if (mode === 'quilo') {
    parts.push(
      `Foto de um prato de restaurante por quilo. A balança marcou ${totalGrams} g de comida (sem o prato). Distribua esse peso entre os itens visíveis, de acordo com o volume de cada um; a soma das gramas deve dar ${totalGrams} g.`,
    );
  }
  if (text) parts.push(mode === 'texto' ? `O que a pessoa comeu: """${text}"""` : `Observação da pessoa: """${text}"""`);

  const content: any[] = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: mediaType, data: image } });
  content.push({ type: 'text', text: parts.join('\n\n') });

  const out = await structured({
    userId: user.id,
    fn: `ai-meal:${mode}`,
    system: MEAL_SYSTEM,
    content,
    schema: MEAL_SCHEMA,
    validate: MealOut,
    effort: 'low',
  });
  const clean = cleanMeal(out, (id) => FOOD_IDS.has(id) || customIds.has(id));

  // Por quilo: garante que a soma bate com a balança.
  if (mode === 'quilo' && clean.items.length) {
    const sum = clean.items.reduce((s, i) => s + i.grams, 0);
    if (sum > 0 && Math.abs(sum - totalGrams) > 5) {
      for (const i of clean.items) i.grams = Math.max(1, Math.round((i.grams * totalGrams) / sum));
    }
  }

  return json({ ...clean, usage: { used: usage.usedToday + 1, limit: usage.limit } });
});
