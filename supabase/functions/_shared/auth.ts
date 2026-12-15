import { createClient, type User } from 'npm:@supabase/supabase-js@2';
import { HttpError } from './http.ts';

/** Chave de serviço: a antiga (JWT) ou a nova (sb_secret_...), conforme o projeto. */
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    return keys.default ?? Object.values(keys)[0] ?? '';
  } catch {
    return '';
  }
}

/** Cliente com a chave de serviço: só existe no servidor, nunca vai para o app. */
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Exige usuário logado (token do Supabase Auth no cabeçalho Authorization). */
export async function requireUser(req: Request, loginMessage = 'Entre na sua conta para usar a IA.'): Promise<User> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new HttpError(401, loginMessage, 'auth');
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'Sua sessão expirou. Entre de novo.', 'auth');
  return data.user;
}
