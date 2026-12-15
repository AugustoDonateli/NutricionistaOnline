import { fetch as expoFetch } from 'expo/fetch';
import { useSession } from '@/lib/sync';
import { cloudEnabled, functionUrl, publicKey, supabase } from '@/lib/supabase';
import { useProfile } from '@/state/profile';
import { dialog } from '@/ui/overlay';

/**
 * Cliente das funções de IA (rodam no servidor; a chave da Anthropic nunca vem para o app).
 * Sem servidor configurado, as telas usam os recursos locais (leitura de texto sem IA, dicas automáticas).
 */

export type AIStatus = 'ok' | 'no-server' | 'no-account';

/** Há servidor de IA configurado (pode ainda faltar login). */
export function aiAvailable(): boolean {
  return cloudEnabled;
}

export function aiStatus(): AIStatus {
  if (!cloudEnabled) return 'no-server';
  return useSession.getState().user ? 'ok' : 'no-account';
}

export function useAIStatus(): AIStatus {
  const user = useSession((s) => s.user);
  if (!cloudEnabled) return 'no-server';
  return user ? 'ok' : 'no-account';
}

export class AIError extends Error {
  constructor(
    message: string,
    public code: string = 'erro',
  ) {
    super(message);
  }
}

/**
 * Consentimento para usar IA (LGPD): na primeira vez, explica o que é enviado e pede permissão.
 * Sem nome e sem e-mail: só o texto/foto da refeição ou o resumo de metas e consumo.
 */
export async function ensureAIConsent(): Promise<boolean> {
  if (useProfile.getState().settings.aiConsent) return true;
  const ok = await dialog.confirm(
    'Usar a inteligência artificial?',
    'Para analisar textos e fotos e para o coach responder, o app envia ao provedor de IA (Anthropic) só o necessário: a descrição ou foto da refeição e um resumo das suas metas e do que você comeu. Seu nome e seu e-mail não são enviados. Você pode desligar quando quiser em Perfil > Privacidade.',
    { confirm: 'Permitir', cancel: 'Agora não', icon: 'sparkles' },
  );
  if (ok) useProfile.getState().setSettings({ aiConsent: true });
  return ok;
}

async function headers(): Promise<Record<string, string>> {
  if (!(await ensureAIConsent())) throw new AIError('Cancelado.', 'abort');
  if (!supabase) throw new AIError('A IA não está disponível nesta versão.', 'no-server');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AIError('Entre na sua conta para usar a IA.', 'auth');
  return { Authorization: `Bearer ${token}`, apikey: publicKey, 'Content-Type': 'application/json' };
}

/** Chamada simples (resposta JSON). */
export async function callAI<T>(fn: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const url = functionUrl(fn);
  if (!url) throw new AIError('A IA não está disponível nesta versão.', 'no-server');
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: await headers(), body: JSON.stringify(body), signal });
  } catch (e) {
    if (e instanceof AIError) throw e;
    if ((e as Error)?.name === 'AbortError') throw new AIError('Cancelado.', 'abort');
    throw new AIError('Sem conexão com o servidor. Confira a internet.', 'network');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new AIError(data?.error ?? 'Não foi possível falar com a IA agora.', data?.code ?? String(res.status));
  return data as T;
}

/**
 * Conversa com streaming (NDJSON). Chama onText com o texto acumulado a cada pedaço.
 * Em caso de erro no meio, lança AIError (o texto parcial deve ser descartado).
 */
export async function streamAI(fn: string, body: unknown, onText: (full: string) => void, signal?: AbortSignal): Promise<string> {
  const url = functionUrl(fn);
  if (!url) throw new AIError('A IA não está disponível nesta versão.', 'no-server');
  let res: Awaited<ReturnType<typeof expoFetch>>;
  try {
    res = await expoFetch(url, { method: 'POST', headers: await headers(), body: JSON.stringify(body), signal });
  } catch (e) {
    if (e instanceof AIError) throw e;
    if ((e as Error)?.name === 'AbortError') throw new AIError('Cancelado.', 'abort');
    throw new AIError('Sem conexão com o servidor. Confira a internet.', 'network');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new AIError(data?.error ?? 'Não foi possível falar com a IA agora.', data?.code ?? String(res.status));
  }
  let full = '';
  let buffer = '';
  let ended = false;
  const handle = (line: string) => {
    if (!line.trim()) return;
    let ev: { t: string; v?: string; msg?: string; code?: string };
    try {
      ev = JSON.parse(line);
    } catch {
      return;
    }
    if (ev.t === 'text' && ev.v) {
      full += ev.v;
      onText(full);
    } else if (ev.t === 'error') {
      throw new AIError(ev.msg ?? 'Não consegui responder agora.', ev.code ?? 'stream');
    } else if (ev.t === 'done') {
      ended = true;
    }
  };
  const reader = res.body?.getReader();
  if (reader) {
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let i: number;
      while ((i = buffer.indexOf('\n')) >= 0) {
        handle(buffer.slice(0, i));
        buffer = buffer.slice(i + 1);
      }
    }
  } else {
    buffer = await res.text();
  }
  for (const line of buffer.split('\n')) handle(line);
  if (!ended && !full) throw new AIError('A resposta foi interrompida. Tente de novo.', 'cut');
  return full;
}
