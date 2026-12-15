import Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import type { z } from 'npm:zod@4';
import { admin } from './auth.ts';
import { HttpError } from './http.ts';

/**
 * Acesso ao Claude, com:
 *  - modelo configurável pela variável AI_MODEL;
 *  - plano B automático no servidor quando o modelo recusa um pedido (fallbacks: "default");
 *  - cache do prompt de sistema (o catálogo de alimentos é grande e não muda);
 *  - limites por usuário/dia e teto de gasto mensal, com registro em ai_usage.
 * A chave (ANTHROPIC_API_KEY) fica só nos segredos do Supabase.
 */

export const MODEL = Deno.env.get('AI_MODEL') || 'claude-opus-5-5';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

const DAILY_LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') || 30);
const MONTHLY_BUDGET_USD = Number(Deno.env.get('AI_MONTHLY_BUDGET_USD') || 3);

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) throw new HttpError(503, 'A IA ainda não foi ativada neste servidor.', 'no_key');
  client ??= new Anthropic({ apiKey });
  return client;
}

// Preço por milhão de tokens (USD). Modelos fora da lista usam o mais caro, para o teto nunca estourar.
const PRICES: Record<string, { in: number; out: number; read: number; write: number }> = {
  'claude-opus-5-5': { in: 4, out: 20, read: 0.4, write: 5 },
  'claude-opus-5': { in: 5, out: 25, read: 0.5, write: 6.25 },
  'claude-opus-4-8': { in: 5, out: 25, read: 0.5, write: 6.25 },
  'claude-sonnet-5-5': { in: 2, out: 10, read: 0.2, write: 2.5 },
  'claude-sonnet-5': { in: 2, out: 10, read: 0.2, write: 2.5 },
  'claude-haiku-5-5': { in: 0.1, out: 0.5, read: 0.01, write: 0.125 },
};
const PRICE_DEFAULT = { in: 5, out: 25, read: 0.5, write: 6.25 };

interface UsageLike {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  model?: string | null;
}

function priceOf(u: UsageLike, fallbackModel: string): number {
  const p = PRICES[u.model ?? fallbackModel] ?? PRICE_DEFAULT;
  return (
    (u.input_tokens * p.in +
      u.output_tokens * p.out +
      (u.cache_read_input_tokens ?? 0) * p.read +
      (u.cache_creation_input_tokens ?? 0) * p.write) /
    1e6
  );
}

/** Custo total de uma resposta, somando as tentativas (inclusive a do modelo de plano B). */
export function costOf(usage: UsageLike & { iterations?: UsageLike[] | null }, model: string): number {
  const its = usage.iterations?.filter((i) => 'input_tokens' in i) ?? [];
  if (its.length) return its.reduce((s, i) => s + priceOf(i, model), 0);
  return priceOf(usage, model);
}

function startOfDayBR(): string {
  // Dia no horário de Brasília (UTC-3, sem horário de verão desde 2019).
  const now = new Date(Date.now() - 3 * 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() + 3 * 3600_000).toISOString();
}

function startOfMonthUTC(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

/** Bloqueia se o usuário passou do limite diário ou se o projeto passou do teto de gasto do mês. */
export async function checkLimits(userId: string): Promise<{ usedToday: number; limit: number }> {
  const { count, error } = await admin
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfDayBR());
  if (error) throw error;
  const usedToday = count ?? 0;
  if (usedToday >= DAILY_LIMIT) {
    throw new HttpError(429, `Você usou os ${DAILY_LIMIT} pedidos de IA de hoje. Amanhã libera de novo.`, 'daily_limit');
  }
  const { data: spent, error: e2 } = await admin.rpc('ai_spend_since', { since: startOfMonthUTC() });
  if (e2) throw e2;
  if (Number(spent ?? 0) >= MONTHLY_BUDGET_USD) {
    throw new HttpError(429, 'A IA atingiu o limite de uso deste mês. Os outros recursos do app seguem funcionando.', 'budget');
  }
  return { usedToday, limit: DAILY_LIMIT };
}

export async function logUsage(
  userId: string,
  fn: string,
  res: { model: string; usage: UsageLike & { iterations?: UsageLike[] | null } } | null,
  extra: { refused?: boolean; ms?: number } = {},
) {
  const u = res?.usage;
  const fallback = !!u?.iterations?.some((i: any) => i.type === 'fallback_message');
  await admin.from('ai_usage').insert({
    user_id: userId,
    fn,
    model: res?.model ?? MODEL,
    input_tokens: u?.input_tokens ?? 0,
    output_tokens: u?.output_tokens ?? 0,
    cache_read_tokens: u?.cache_read_input_tokens ?? 0,
    cache_write_tokens: u?.cache_creation_input_tokens ?? 0,
    cost_usd: u ? costOf(u, MODEL) : 0,
    refused: !!extra.refused,
    fallback,
    ms: extra.ms ?? null,
  });
}

type Effort = 'low' | 'medium' | 'high';

export interface StructuredRequest<T> {
  userId: string;
  fn: string;
  /** Prompt de sistema estável (vai para o cache). */
  system: string;
  content: Anthropic.Beta.Messages.BetaContentBlockParam[];
  schema: Record<string, unknown>;
  validate: z.ZodType<T>;
  effort?: Effort;
  maxTokens?: number;
}

/** Pedido com saída em JSON garantida pelo esquema (structured outputs) + validação. */
export async function structured<T>(r: StructuredRequest<T>): Promise<T> {
  const started = Date.now();
  const res = await anthropic().beta.messages.create({
    model: MODEL,
    max_tokens: r.maxTokens ?? 6000,
    betas: [FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: r.effort ?? 'low', format: { type: 'json_schema', schema: r.schema } },
    system: [{ type: 'text', text: r.system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: r.content }],
  });
  const refused = res.stop_reason === 'refusal';
  await logUsage(r.userId, r.fn, res as any, { refused, ms: Date.now() - started });
  if (refused) {
    throw new HttpError(422, 'Não consegui analisar isso. Tente descrever de outro jeito.', 'refusal');
  }
  if (res.stop_reason === 'max_tokens') {
    throw new HttpError(422, 'A descrição ficou longa demais. Tente registrar em partes.', 'too_long');
  }
  const text = res.content
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new HttpError(502, 'A resposta da IA veio incompleta. Tente de novo.', 'bad_output');
  }
  const parsed = r.validate.safeParse(data);
  if (!parsed.success) throw new HttpError(502, 'A resposta da IA veio num formato inesperado. Tente de novo.', 'bad_output');
  return parsed.data;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Conversa com streaming. Devolve um corpo de resposta em NDJSON:
 *   {"t":"text","v":"..."}  pedaços de texto
 *   {"t":"done"}            fim normal
 *   {"t":"error","msg":"..."} erro (o app descarta o texto parcial)
 */
export function streamChat(opts: {
  userId: string;
  fn: string;
  system: string;
  history: ChatTurn[];
  /** Blocos da última mensagem do usuário (contexto + pergunta). */
  last: Anthropic.Beta.Messages.BetaContentBlockParam[];
  effort?: Effort;
  maxTokens?: number;
}): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const line = (o: unknown) => enc.encode(JSON.stringify(o) + '\n');
  return new ReadableStream({
    async start(controller) {
      const started = Date.now();
      let final: any = null;
      let refused = false;
      try {
        const stream = await anthropic().beta.messages.create({
          model: MODEL,
          max_tokens: opts.maxTokens ?? 8000,
          betas: [FALLBACK_BETA],
          fallbacks: 'default',
          output_config: { effort: opts.effort ?? 'medium' },
          system: [{ type: 'text', text: opts.system, cache_control: { type: 'ephemeral' } }],
          messages: [
            ...opts.history.map((m) => ({ role: m.role, content: m.text })),
            { role: 'user' as const, content: opts.last },
          ],
          stream: true,
        });
        let model = MODEL;
        let usage: any = {};
        for await (const ev of stream) {
          if (ev.type === 'message_start') {
            model = ev.message.model;
            usage = { ...ev.message.usage };
          } else if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
            controller.enqueue(line({ t: 'text', v: ev.delta.text }));
          } else if (ev.type === 'message_delta') {
            usage = { ...usage, ...ev.usage };
            if (ev.delta.stop_reason === 'refusal') refused = true;
          }
        }
        final = { model, usage };
        if (refused) {
          controller.enqueue(line({ t: 'error', msg: 'Não posso ajudar com isso por aqui. Se for algo de saúde, procure um profissional.', code: 'refusal' }));
        } else {
          controller.enqueue(line({ t: 'done' }));
        }
      } catch (e) {
        console.error(e);
        const status = (e as { status?: number })?.status;
        const msg =
          e instanceof HttpError
            ? e.message
            : status === 429 || status === 529
              ? 'O serviço de IA está ocupado agora. Tente de novo em alguns segundos.'
              : 'Não consegui responder agora. Tente de novo.';
        controller.enqueue(line({ t: 'error', msg }));
      } finally {
        try {
          await logUsage(opts.userId, opts.fn, final, { refused, ms: Date.now() - started });
        } catch (e) {
          console.error('ai_usage', e);
        }
        controller.close();
      }
    },
  });
}
