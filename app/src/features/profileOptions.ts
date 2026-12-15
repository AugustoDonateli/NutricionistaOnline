import type { ChronicCondition, ScreeningAnswers } from '@/core/screening';
import type { BudgetLevel, DietStyle, Experience, Goal, Restriction, Routine, TrainingTime } from '@/core/types';
import type { IconName } from '@/ui';
import type { OnboardingDraft, UserProfile } from '@/state/profile';
import { defaultTrainingWeekdays } from './goals';

export const GOAL_OPTIONS: { value: Goal; label: string; description: string; icon: IconName }[] = [
  { value: 'lose', label: 'Perder gordura', description: 'Secar mantendo a massa muscular, sem passar fome.', icon: 'flame-outline' },
  { value: 'gain', label: 'Ganhar massa', description: 'Crescer com o mínimo de gordura possível.', icon: 'barbell-outline' },
  { value: 'recomp', label: 'Recomposição', description: 'Trocar gordura por músculo mantendo o peso parecido.', icon: 'swap-horizontal-outline' },
  { value: 'maintain', label: 'Manter o peso', description: 'Comer bem e com equilíbrio, sem mudar o peso.', icon: 'scale-outline' },
];

export const EXPERIENCE_OPTIONS: { value: Experience; label: string; description: string }[] = [
  { value: 'beginner', label: 'Iniciante', description: 'Menos de 1 ano treinando com regularidade.' },
  { value: 'intermediate', label: 'Intermediário', description: 'De 1 a 3 anos de treino consistente.' },
  { value: 'advanced', label: 'Avançado', description: 'Mais de 3 anos, já perto do seu limite natural.' },
];

export const ROUTINE_OPTIONS: { value: Routine; label: string; description: string; icon: IconName }[] = [
  { value: 'sedentary', label: 'Sentado quase o dia todo', description: 'Escritório, estudo, home office.', icon: 'desktop-outline' },
  { value: 'light', label: 'Levemente ativo', description: 'Anda um pouco, fica em pé parte do dia.', icon: 'walk-outline' },
  { value: 'active', label: 'Ativo', description: 'Em pé e andando a maior parte do dia (vendas, professor).', icon: 'bicycle-outline' },
  { value: 'very_active', label: 'Muito ativo', description: 'Trabalho físico pesado (obra, entregas a pé).', icon: 'hammer-outline' },
];

export const TRAINING_TIME_OPTIONS: { value: TrainingTime; label: string }[] = [
  { value: 'manha', label: 'Manhã' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noite', label: 'Noite' },
  { value: 'variado', label: 'Varia' },
];

export const DIET_OPTIONS: { value: DietStyle; label: string; description: string }[] = [
  { value: 'omnivore', label: 'Como de tudo', description: 'Carnes, peixes, ovos, leite e vegetais.' },
  { value: 'pescatarian', label: 'Sem carne vermelha e frango', description: 'Come peixes e frutos do mar, ovos e leite.' },
  { value: 'vegetarian', label: 'Vegetariano', description: 'Sem carnes e peixes. Come ovos e leite.' },
  { value: 'vegan', label: 'Vegano', description: 'Nada de origem animal.' },
];

export const RESTRICTION_OPTIONS: { value: Restriction; label: string }[] = [
  { value: 'lactose', label: 'Sem lactose' },
  { value: 'gluten', label: 'Sem glúten' },
];

export const BUDGET_OPTIONS: { value: BudgetLevel; label: string; description: string }[] = [
  { value: 'economico', label: 'Econômico', description: 'Prioriza arroz, feijão, ovo, frango e frutas da estação.' },
  { value: 'moderado', label: 'Equilibrado', description: 'Varia mais, com custo controlado.' },
  { value: 'livre', label: 'Sem limite', description: 'Escolhe pelo sabor e pela variedade.' },
];

export const CONDITION_OPTIONS: { value: ChronicCondition; label: string }[] = [
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'renal', label: 'Doença nos rins' },
  { value: 'hepatica', label: 'Doença no fígado' },
  { value: 'cardiaca', label: 'Doença no coração' },
  { value: 'outra', label: 'Outra condição crônica' },
];

/** Alimentos que muita gente não come (para a tela de preferências). Cada grupo marca vários itens. */
export const DISLIKE_GROUPS: { label: string; ids: string[] }[] = [
  { label: 'Fígado', ids: ["figado"] },
  { label: 'Peixe', ids: ["tilapia", "atum-agua", "atum-oleo", "salmao", "sardinha-lata", "merluza", "peixe-frito", "camarao", "sardinha", "salmao-pele", "abadejo", "bacalhau", "camarao-frito", "cacao", "corvina", "pescada-frita", "pintado", "merluza-frita", "manjuba-frita"] },
  { label: 'Sardinha', ids: ["sardinha-lata", "sardinha"] },
  { label: 'Atum', ids: ["atum-agua", "atum-oleo"] },
  { label: 'Ovo', ids: ["ovo-cozido", "ovo-mexido", "ovo-frito", "omelete", "clara", "ovo-codorna"] },
  { label: 'Carne vermelha', ids: ["patinho-moido", "patinho", "alcatra", "contra-file", "acem-moido", "hamburguer", "coxao-mole", "file-mignon", "maminha", "musculo", "picanha", "acem", "almondega", "bife-milanesa", "carne-seca", "costela", "picanha-magra", "pts", "tofu", "fraldinha", "lagarto", "bife-a-cavalo", "cupim", "figado", "paleta", "charque", "lingua"] },
  { label: 'Carne de porco', ids: ["lombo", "linguica-porco", "bacon", "bisteca", "linguica-frango", "pernil"] },
  { label: 'Brócolis', ids: ["brocolis"] },
  { label: 'Beterraba', ids: ["beterraba-cozida", "beterraba-crua"] },
  { label: 'Cenoura', ids: ["cenoura-crua", "cenoura-cozida"] },
  { label: 'Quiabo', ids: ["quiabo"] },
  { label: 'Jiló', ids: ["jilo"] },
  { label: 'Abobrinha', ids: ["abobrinha"] },
  { label: 'Berinjela', ids: ["berinjela"] },
  { label: 'Chuchu', ids: ["chuchu"] },
  { label: 'Tomate', ids: ["tomate"] },
  { label: 'Cebola', ids: ["cebola"] },
  { label: 'Mamão', ids: ["mamao", "mamao-formosa"] },
  { label: 'Banana', ids: ["banana", "banana-nanica", "banana-maca"] },
  { label: 'Abacate', ids: ["abacate"] },
  { label: 'Leite', ids: ["leite-integral", "leite-desnatado", "leite-sem-lactose", "leite-po", "leite-fermentado"] },
  { label: 'Iogurte', ids: ["iogurte-natural", "iogurte-grego", "iogurte-desnatado", "iogurte-proteico", "iogurte-morango"] },
  { label: 'Queijo', ids: ["queijo-minas", "mussarela", "queijo-prato", "ricota", "parmesao", "queijo-meia-cura"] },
  { label: 'Aveia', ids: ["aveia"] },
  { label: 'Pão integral', ids: ["pao-integral"] },
  { label: 'Batata-doce', ids: ["batata-doce"] },
  { label: 'Mandioca', ids: ["mandioca", "mandioca-frita"] },
  { label: 'Cuscuz', ids: ["cuscuz-milho", "cuscuz-paulista"] },
  { label: 'Grão-de-bico', ids: ["grao-de-bico"] },
  { label: 'Lentilha', ids: ["lentilha"] },
  { label: 'Whey', ids: ["whey", "barra-proteina"] },
];

export function draftToProfile(d: OnboardingDraft): UserProfile {
  const trainingDays = d.trainingDays ?? 4;
  return {
    sex: d.sex ?? 'male',
    age: d.age ?? 25,
    heightCm: d.heightCm ?? 170,
    weightKg: d.weightKg ?? 70,
    goal: d.goal ?? 'lose',
    pacePct: d.pacePct,
    experience: d.experience ?? 'beginner',
    routine: d.routine ?? 'light',
    trainingDays,
    trainingWeekdays: d.trainingWeekdays ?? defaultTrainingWeekdays(trainingDays),
    trainingTime: d.trainingTime ?? 'noite',
    cardioMinutesWeek: d.cardioMinutesWeek ?? 0,
    mealsPerDay: d.mealsPerDay ?? 5,
    dietStyle: d.dietStyle ?? 'omnivore',
    restrictions: d.restrictions ?? [],
    dislikes: d.dislikes ?? [],
    likes: d.likes ?? [],
    budget: d.budget ?? 'moderado',
    useSupplements: d.useSupplements ?? false,
    carbCycling: d.carbCycling ?? false,
    name: d.name,
    createdAt: d.createdAt ?? Date.now(),
  };
}

export function healthAnswers(d: OnboardingDraft): ScreeningAnswers {
  const p = draftToProfile(d);
  const h = d.health ?? {};
  return {
    age: p.age,
    sex: p.sex,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    goal: p.goal,
    pregnantOrLactating: h.pregnantOrLactating ?? false,
    conditions: h.conditions ?? [],
    eatingDisorderHistory: h.eatingDisorderHistory ?? false,
    compensatoryBehaviors: h.compensatoryBehaviors ?? false,
    lossOfControl: h.lossOfControl ?? false,
    weightLossMedication: h.weightLossMedication ?? false,
    bariatricSurgery: h.bariatricSurgery ?? false,
    medicalDiet: h.medicalDiet ?? false,
  };
}

export function validateBody(d: OnboardingDraft): Partial<Record<'age' | 'heightCm' | 'weightKg' | 'sex', string>> {
  const e: Partial<Record<'age' | 'heightCm' | 'weightKg' | 'sex', string>> = {};
  if (!d.sex) e.sex = 'Escolha uma opção.';
  if (d.age == null) e.age = 'Informe sua idade.';
  else if (d.age < 10 || d.age > 110) e.age = 'Idade inválida.';
  if (d.heightCm == null) e.heightCm = 'Informe sua altura.';
  else if (d.heightCm < 130 || d.heightCm > 230) e.heightCm = 'Use centímetros (ex.: 172).';
  if (d.weightKg == null) e.weightKg = 'Informe seu peso.';
  else if (d.weightKg < 35 || d.weightKg > 300) e.weightKg = 'Peso inválido.';
  return e;
}
