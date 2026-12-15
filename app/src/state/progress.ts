import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CheckinAction } from '@/core/progress/progress';
import type { Macros } from '@/core/types';
import { drop, patch, put, storage, type Coll, type Rec } from './persist';

export interface WeightRec extends Rec {
  date: string;
  kg: number;
}

export const MEASURE_FIELDS = ['cintura', 'abdomen', 'quadril', 'peito', 'braco', 'coxa'] as const;
export type MeasureField = (typeof MEASURE_FIELDS)[number];
export const MEASURE_LABEL: Record<MeasureField, string> = {
  cintura: 'Cintura',
  abdomen: 'Abdômen (umbigo)',
  quadril: 'Quadril',
  peito: 'Peitoral',
  braco: 'Braço (contraído)',
  coxa: 'Coxa',
};

export interface MeasureRec extends Rec {
  date: string;
  values: Partial<Record<MeasureField, number>>;
}

export type PhotoPose = 'frente' | 'lado' | 'costas';

export interface PhotoRec extends Rec {
  date: string;
  pose: PhotoPose;
  /** Caminho local (celular) ou data URL (navegador). Nunca enviado sem o usuário pedir. */
  uri: string;
  remotePath?: string;
}

export interface CheckinRec extends Rec {
  /** Segunda-feira da semana avaliada. */
  weekStart: string;
  date: string;
  action: CheckinAction;
  message: string;
  before: Macros;
  after: Macros;
  trendKg: number | null;
  weeklyRateKg: number | null;
  tdeeEstimate: number;
  /** null = ainda não respondeu. */
  accepted: boolean | null;
  /** Como foi a semana (autoavaliação). */
  feeling?: { hunger: number; energy: number; adherence: number };
}

interface ProgressState {
  weights: Coll<WeightRec>;
  measures: Coll<MeasureRec>;
  photos: Coll<PhotoRec>;
  checkins: Coll<CheckinRec>;
  addWeight: (w: Omit<WeightRec, 'updatedAt'>) => void;
  removeWeight: (id: string) => void;
  addMeasure: (m: Omit<MeasureRec, 'updatedAt'>) => void;
  removeMeasure: (id: string) => void;
  addPhoto: (p: Omit<PhotoRec, 'updatedAt'>) => void;
  removePhoto: (id: string) => void;
  saveCheckin: (c: Omit<CheckinRec, 'updatedAt'>) => void;
  answerCheckin: (id: string, accepted: boolean) => void;
  replaceAll: (s: Partial<Pick<ProgressState, 'weights' | 'measures' | 'photos' | 'checkins'>>) => void;
  reset: () => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      weights: {},
      measures: {},
      photos: {},
      checkins: {},
      addWeight: (w) =>
        set((s) => {
          // uma pesagem por dia: substitui a do mesmo dia
          let weights = s.weights;
          for (const r of Object.values(weights)) if (!r.deleted && r.date === w.date && r.id !== w.id) weights = drop(weights, r.id);
          return { weights: put(weights, w) };
        }),
      removeWeight: (id) => set((s) => ({ weights: drop(s.weights, id) })),
      addMeasure: (m) => set((s) => ({ measures: put(s.measures, m) })),
      removeMeasure: (id) => set((s) => ({ measures: drop(s.measures, id) })),
      addPhoto: (p) => set((s) => ({ photos: put(s.photos, p) })),
      removePhoto: (id) => set((s) => ({ photos: drop(s.photos, id) })),
      saveCheckin: (c) => set((s) => ({ checkins: put(s.checkins, c) })),
      answerCheckin: (id, accepted) => set((s) => ({ checkins: patch(s.checkins, id, { accepted }) })),
      replaceAll: (p) => set(p),
      reset: () => set({ weights: {}, measures: {}, photos: {}, checkins: {} }),
    }),
    { name: 'prato.progress', storage, version: 1 },
  ),
);
