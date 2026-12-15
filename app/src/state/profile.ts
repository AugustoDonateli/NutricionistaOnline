import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ScreeningAnswers, ScreeningResult } from '@/core/screening';
import type { DailyTargets, TargetsResult } from '@/core/nutrition/targets';
import type { EngineProfile, Macros } from '@/core/types';
import { storage } from './persist';

export interface UserProfile extends EngineProfile {
  name?: string;
  /** Dias de treino na semana (0 = segunda ... 6 = domingo). */
  trainingWeekdays: number[];
  /** Mais carboidrato nos dias de treino. */
  carbCycling: boolean;
  createdAt: number;
}

export interface ScreeningRecord {
  answers: ScreeningAnswers;
  result: ScreeningResult;
  at: number;
}

export type GoalChangeReason = 'inicio' | 'perfil' | 'manual' | 'ajuste';

export interface GoalsHistoryItem extends Macros {
  date: string;
  reason: GoalChangeReason;
  note?: string;
}

export interface Goals {
  mode: 'auto' | 'manual';
  base: DailyTargets;
  computed: TargetsResult | null;
  /** Dia em que o plano começou (ou a última grande mudança de perfil). */
  startedAt: string;
  /** Última alteração de calorias (para o ajuste semanal esperar 2 semanas). */
  lastChangeAt: string;
  history: GoalsHistoryItem[];
}

export interface Settings {
  aiConsent: boolean;
  reminders: { meals: boolean; weighIn: boolean; checkin: boolean };
  /** Horários dos lembretes (minutos desde 0h) e dia do ajuste semanal (0 = segunda). */
  reminderTimes?: { weighIn: number; checkinWeekday: number; checkin: number };
  showKcalOnPlate: boolean;
}

export type OnboardingDraft = Partial<UserProfile> & { health?: Partial<ScreeningAnswers> };

export interface ProfileState {
  profile: UserProfile | null;
  /** Rascunho do cadastro em andamento. */
  draft: OnboardingDraft;
  screening: ScreeningRecord | null;
  goals: Goals | null;
  termsAcceptedAt: number | null;
  onboarded: boolean;
  settings: Settings;
  updatedAt: number;

  setDraft: (p: Partial<ProfileState['draft']>) => void;
  setScreening: (s: ScreeningRecord) => void;
  acceptTerms: () => void;
  setProfile: (p: UserProfile) => void;
  patchProfile: (p: Partial<UserProfile>) => void;
  setGoals: (g: Goals) => void;
  finishOnboarding: () => void;
  setSettings: (s: Partial<Settings>) => void;
  replaceAll: (s: Partial<ProfileState>) => void;
  reset: () => void;
}

const initial = {
  profile: null,
  draft: {},
  screening: null,
  goals: null,
  termsAcceptedAt: null,
  onboarded: false,
  settings: { aiConsent: false, reminders: { meals: false, weighIn: false, checkin: true }, showKcalOnPlate: true },
  updatedAt: 0,
};

export const useProfile = create<ProfileState>()(
  persist(
    (set) => ({
      ...initial,
      setDraft: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
      setScreening: (screening) => set({ screening, updatedAt: Date.now() }),
      acceptTerms: () => set({ termsAcceptedAt: Date.now(), updatedAt: Date.now() }),
      setProfile: (profile) => set({ profile, updatedAt: Date.now() }),
      patchProfile: (p) => set((s) => (s.profile ? { profile: { ...s.profile, ...p }, updatedAt: Date.now() } : s)),
      setGoals: (goals) => set({ goals, updatedAt: Date.now() }),
      finishOnboarding: () => set({ onboarded: true, draft: {}, updatedAt: Date.now() }),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p }, updatedAt: Date.now() })),
      replaceAll: (p) => set(p),
      reset: () => set({ ...initial }),
    }),
    { name: 'prato.profile', storage, version: 1 },
  ),
);
