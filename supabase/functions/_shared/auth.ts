import { createClient, type User } from 'npm:@supabase/supabase-js@2';
import { HttpError } from './http.ts';

/** Cliente com a chave de serviço: só existe no servidor, nunca vai para o app. */
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Exige usuário logado (token do Supabase Auth no cabeçalho Authorization). */
export async function requireUser(req: Request): Promise<User> {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new HttpError(401, 'Entre na sua conta para usar a IA.', 'auth');
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'Sua sessão expirou. Entre de novo.', 'auth');
  return data.user;
}
