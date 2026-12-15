// Apaga a conta e todos os dados da pessoa na nuvem (direito de exclusão da LGPD).
// O registro de uso de IA fica anônimo (user_id vira nulo) para manter o controle de gasto do mês.
import { admin, requireUser } from '../_shared/auth.ts';
import { json, serve } from '../_shared/http.ts';

const TABLES = ['food_logs', 'day_plans', 'favorite_meals', 'weights', 'measurements', 'checkins', 'custom_foods'];

serve(async (req) => {
  const user = await requireUser(req, 'Entre na sua conta para apagá-la.');
  for (const t of TABLES) {
    const { error } = await admin.from(t).delete().eq('user_id', user.id);
    if (error) throw error;
  }
  for (const t of ['profiles', 'user_state']) {
    const { error } = await admin.from(t).delete().eq('id', user.id);
    if (error) throw error;
  }
  const { error: e2 } = await admin.auth.admin.deleteUser(user.id);
  if (e2) throw e2;
  return json({ ok: true });
});
