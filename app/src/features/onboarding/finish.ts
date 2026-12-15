import { today } from '@/core/dates';
import { screen } from '@/core/screening';
import { uid } from '@/lib/id';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';
import { ensureDayPlan } from '../engine';
import { buildGoals } from '../goals';
import { draftToProfile, healthAnswers } from '../profileOptions';

/** Conclui o cadastro: salva perfil, triagem, metas, primeira pesagem e gera o cardápio de hoje. */
export function finishOnboarding() {
  const st = useProfile.getState();
  const draft = st.draft;
  const profile = draftToProfile({ ...draft, createdAt: draft.createdAt ?? Date.now() });
  const answers = healthAnswers(draft);
  st.setScreening({ answers, result: screen(answers), at: Date.now() });
  st.setProfile(profile);
  st.setGoals(buildGoals(profile, null, 'inicio'));
  st.acceptTerms();
  useProgress.getState().addWeight({ id: uid(), date: today(), kg: profile.weightKg });
  ensureDayPlan(today());
  st.finishOnboarding();
}
