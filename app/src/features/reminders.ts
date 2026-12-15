import { Platform } from 'react-native';
import { MEAL_DEFAULT_TIME, MEAL_LABEL } from '@/core/types';
import { slotsForMeals } from '@/core/nutrition/meals';
import { BRAND } from '@/brand';
import { useProfile, type Settings } from '@/state/profile';

export const DEFAULT_REMINDER_TIMES: NonNullable<Settings['reminderTimes']> = { weighIn: 7 * 60, checkinWeekday: 0, checkin: 8 * 60 };

/** Lembretes só existem no app (no navegador não há agendamento confiável). */
export const remindersSupported = Platform.OS !== 'web';

type NotificationsModule = typeof import('expo-notifications');
let mod: NotificationsModule | null = null;
async function N(): Promise<NotificationsModule | null> {
  if (!remindersSupported) return null;
  if (!mod) {
    mod = await import('expo-notifications');
    mod.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      await mod.setNotificationChannelAsync('lembretes', { name: 'Lembretes', importance: mod.AndroidImportance.DEFAULT });
    }
  }
  return mod;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const n = await N();
  if (!n) return false;
  const cur = await n.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await n.requestPermissionsAsync();
  return res.granted;
}

/** Converte 0 = segunda ... 6 = domingo para o formato do sistema (1 = domingo ... 7 = sábado). */
const toSystemWeekday = (d: number) => ((d + 1) % 7) + 1;

export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const MEAL_TEXT: Record<string, string> = {
  cafe: 'Seu café da manhã já está montado no cardápio.',
  lanche_manha: 'Um lanche agora ajuda a chegar na proteína do dia.',
  almoco: 'Hora do almoço: confira o prato de hoje.',
  lanche_tarde: 'Lanche da tarde: veja a sugestão do dia.',
  jantar: 'Jantar: veja quanto falta para fechar o dia.',
  ceia: 'Ceia leve, se ainda couber nas metas de hoje.',
};

/**
 * Refaz todos os lembretes a partir das configurações atuais.
 * Cancela tudo e agenda de novo: simples e sem duplicados.
 */
export async function syncReminders(): Promise<{ scheduled: number; permission: boolean }> {
  const n = await N();
  if (!n) return { scheduled: 0, permission: false };
  const { settings, profile } = useProfile.getState();
  await n.cancelAllScheduledNotificationsAsync();
  const r = settings.reminders;
  if (!r.meals && !r.weighIn && !r.checkin) return { scheduled: 0, permission: true };
  const ok = await ensureNotificationPermission();
  if (!ok) return { scheduled: 0, permission: false };
  const times = { ...DEFAULT_REMINDER_TIMES, ...settings.reminderTimes };
  const channel = Platform.OS === 'android' ? { channelId: 'lembretes' } : {};
  let count = 0;
  const T = n.SchedulableTriggerInputTypes;

  if (r.meals && profile) {
    for (const slot of slotsForMeals(profile.mealsPerDay)) {
      const at = MEAL_DEFAULT_TIME[slot];
      await n.scheduleNotificationAsync({
        content: { title: MEAL_LABEL[slot], body: MEAL_TEXT[slot] ?? 'Veja a próxima refeição.', data: { href: '/cardapio' } },
        trigger: { type: T.DAILY, hour: Math.floor(at / 60), minute: at % 60, ...channel },
      });
      count++;
    }
  }
  if (r.weighIn) {
    await n.scheduleNotificationAsync({
      content: { title: 'Pesagem', body: 'Logo ao acordar, antes de comer: é o melhor horário para comparar.', data: { href: '/peso' } },
      trigger: { type: T.DAILY, hour: Math.floor(times.weighIn / 60), minute: times.weighIn % 60, ...channel },
    });
    count++;
  }
  if (r.checkin) {
    await n.scheduleNotificationAsync({
      content: { title: 'Ajuste da semana', body: `O ${BRAND.name} olhou sua semana e tem uma sugestão para as metas.`, data: { href: '/checkin' } },
      trigger: { type: T.WEEKLY, weekday: toSystemWeekday(times.checkinWeekday), hour: Math.floor(times.checkin / 60), minute: times.checkin % 60, ...channel },
    });
    count++;
  }
  return { scheduled: count, permission: true };
}

/** Abre a tela certa quando a pessoa toca no lembrete. */
export async function listenReminderTaps(open: (href: string) => void): Promise<() => void> {
  const n = await N();
  if (!n) return () => {};
  const sub = n.addNotificationResponseReceivedListener((res) => {
    const href = res.notification.request.content.data?.href;
    if (typeof href === 'string') open(href);
  });
  return () => sub.remove();
}
