// Cria conta com e-mail e senha já confirmada.
// Motivo: o envio de e-mail padrão do Supabase só entrega para a equipe do projeto; até configurar um SMTP próprio,
// a confirmação por e-mail travaria o cadastro. Quando houver SMTP, troque por supabase.auth.signUp no app.
import { admin } from '../_shared/auth.ts';
import { HttpError, json, serve } from '../_shared/http.ts';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

serve(async (_req, body) => {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL.test(email) || email.length > 200) throw new HttpError(400, 'E-mail inválido.', 'email');
  if (password.length < 8 || password.length > 72) throw new HttpError(400, 'A senha precisa ter de 8 a 72 caracteres.', 'password');
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) {
      throw new HttpError(409, 'Já existe uma conta com esse e-mail. Tente entrar.', 'exists');
    }
    throw new HttpError(400, 'Não foi possível criar a conta agora.', 'signup');
  }
  return json({ ok: true });
});
