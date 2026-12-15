import { useState } from 'react';
import { Linking } from 'react-native';
import { slotsForMeals } from '@/core/nutrition/meals';
import { MEAL_DEFAULT_TIME, MEAL_LABEL } from '@/core/types';
import { DEFAULT_REMINDER_TIMES, hhmm, remindersSupported, syncReminders } from '@/features/reminders';
import { useProfile, type Settings } from '@/state/profile';
import { Button, Card, ChipGroup, Col, Notice, Screen, SectionHeader, Text, ToggleRow, space, toast } from '@/ui';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label, value) => ({ value, label }));
const WEIGH_TIMES = [6, 6.5, 7, 7.5, 8, 9].map((h) => ({ value: h * 60, label: hhmm(h * 60) }));
const CHECKIN_TIMES = [7, 8, 9, 12, 18, 20].map((h) => ({ value: h * 60, label: hhmm(h * 60) }));

export default function RemindersScreen() {
  const settings = useProfile((s) => s.settings);
  const profile = useProfile((s) => s.profile)!;
  const setSettings = useProfile((s) => s.setSettings);
  const [denied, setDenied] = useState(false);
  const r = settings.reminders;
  const times = { ...DEFAULT_REMINDER_TIMES, ...settings.reminderTimes };

  const apply = async (patch: Partial<Settings>) => {
    setSettings(patch);
    if (!remindersSupported) return;
    const res = await syncReminders();
    setDenied(!res.permission && Object.values({ ...r, ...patch.reminders }).some(Boolean));
    if (res.permission && res.scheduled) toast.success(`${res.scheduled} lembrete${res.scheduled > 1 ? 's' : ''} agendado${res.scheduled > 1 ? 's' : ''}.`);
  };
  const setR = (k: keyof Settings['reminders'], v: boolean) => apply({ reminders: { ...r, [k]: v } });
  const setT = (k: keyof typeof times, v: number) => apply({ reminderTimes: { ...times, [k]: v } });

  const meals = slotsForMeals(profile.mealsPerDay);

  return (
    <Screen>
      {!remindersSupported && (
        <Notice tone="info" title="Lembretes funcionam no app do celular">
          No navegador não dá para agendar avisos. As escolhas ficam salvas e passam a valer quando você abrir pelo app.
        </Notice>
      )}
      {denied && (
        <Notice tone="warning" title="Notificações bloqueadas">
          Libere as notificações nas configurações do celular para receber os lembretes.
          {'\n'}
          <Text variant="small" color="primary" onPress={() => void Linking.openSettings()}>
            Abrir configurações
          </Text>
        </Notice>
      )}

      <Card padded={false} gap={0} style={{ paddingHorizontal: space.lg }}>
        <ToggleRow
          icon="restaurant-outline"
          title="Refeições"
          subtitle={meals.map((s) => `${MEAL_LABEL[s]} ${hhmm(MEAL_DEFAULT_TIME[s])}`).join(' · ')}
          value={r.meals}
          onChange={(v) => void setR('meals', v)}
        />
        <ToggleRow icon="scale-outline" title="Pesagem diária" subtitle={`Todo dia às ${hhmm(times.weighIn)}`} value={r.weighIn} onChange={(v) => void setR('weighIn', v)} />
        <ToggleRow
          icon="sync-outline"
          title="Ajuste da semana"
          subtitle={`${WEEKDAYS[times.checkinWeekday].label} às ${hhmm(times.checkin)}`}
          value={r.checkin}
          onChange={(v) => void setR('checkin', v)}
        />
      </Card>

      {r.weighIn && (
        <>
          <SectionHeader title="Horário da pesagem" />
          <ChipGroup size="sm" options={WEIGH_TIMES} value={times.weighIn} onChange={(v) => void setT('weighIn', v)} />
          <Text variant="caption" muted>
            Pesar todo dia no mesmo horário deixa a média mais confiável. O app usa a tendência, não o número de um dia.
          </Text>
        </>
      )}
      {r.checkin && (
        <Col gap="sm">
          <SectionHeader title="Dia do ajuste" />
          <ChipGroup size="sm" options={WEEKDAYS} value={times.checkinWeekday} onChange={(v) => void setT('checkinWeekday', v)} />
          <ChipGroup size="sm" options={CHECKIN_TIMES} value={times.checkin} onChange={(v) => void setT('checkin', v)} />
        </Col>
      )}

      {remindersSupported && (
        <Button
          title="Reagendar tudo"
          variant="ghost"
          icon="refresh"
          onPress={async () => {
            const res = await syncReminders();
            setDenied(!res.permission);
            toast.success(res.scheduled ? 'Lembretes reagendados.' : 'Nenhum lembrete ativo.');
          }}
        />
      )}
    </Screen>
  );
}
