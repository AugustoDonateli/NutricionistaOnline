// Utilidades HTTP comuns às funções (CORS, respostas JSON e erros com mensagem para o usuário).

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Erro com status HTTP e mensagem já pronta para mostrar no app (em português). */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string = 'erro',
  ) {
    super(message);
  }
}

export function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });
}

/** Envolve o handler com CORS, leitura de JSON e tratamento de erro padronizado. */
export function serve(handler: (req: Request, body: any) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return json({ error: 'Método não suportado', code: 'method' }, 405);
    try {
      let body: any = {};
      const text = await req.text();
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          throw new HttpError(400, 'Pedido inválido.', 'bad_json');
        }
      }
      return await handler(req, body);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
      console.error(e);
      const status = (e as { status?: number })?.status;
      if (status === 429 || status === 529) {
        return json({ error: 'O serviço de IA está ocupado agora. Tente de novo em alguns segundos.', code: 'busy' }, 503);
      }
      return json({ error: 'Algo deu errado no servidor. Tente de novo.', code: 'internal' }, 500);
    }
  });
}

/** Limita um texto vindo do app (evita pedidos gigantes). */
export function clip(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}
