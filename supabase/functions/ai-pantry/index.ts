// Lê uma foto da despensa/geladeira, das compras ou de uma nota fiscal e devolve itens de mercado.
// Entrada: { image: base64, media_type?, note? }
// Saída:   { kind, items: [{ market_id, name, quantity_g, units, price_paid, confidence }], notes, usage }
import { checkLimits, structured } from '../_shared/ai.ts';
import { requireUser } from '../_shared/auth.ts';
import { MARKET_IDS } from '../_shared/catalog.ts';
import { clip, HttpError, json, serve } from '../_shared/http.ts';
import { PANTRY_SYSTEM } from '../_shared/prompts.ts';
import { cleanPantry, PANTRY_SCHEMA, PantryOut } from '../_shared/schemas.ts';

const MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp']);

serve(async (req, body) => {
  const user = await requireUser(req);
  const image = typeof body.image === 'string' ? body.image : '';
  if (!image) throw new HttpError(400, 'Envie uma foto.', 'empty');
  if (image.length > 2_800_000) throw new HttpError(413, 'A foto ficou grande demais. Tente de novo.', 'too_big');
  const mediaType = MEDIA.has(body.media_type) ? body.media_type : 'image/jpeg';
  const note = clip(body.note, 300).trim();

  const usage = await checkLimits(user.id);
  const out = await structured({
    userId: user.id,
    fn: 'ai-pantry',
    system: PANTRY_SYSTEM,
    content: [
      { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
      { type: 'text', text: note ? `Liste os alimentos da imagem. Observação da pessoa: """${note}"""` : 'Liste os alimentos da imagem.' },
    ],
    schema: PANTRY_SCHEMA,
    validate: PantryOut,
    effort: 'low',
    maxTokens: 10000,
  });
  return json({ ...cleanPantry(out, (id) => MARKET_IDS.has(id)), usage: { used: usage.usedToday + 1, limit: usage.limit } });
});
