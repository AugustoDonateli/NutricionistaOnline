import { bmi } from './nutrition/energy';
import type { Goal } from './types';

/**
 * Triagem de segurança.
 *
 * O app é uma ferramenta de autogestão para adultos saudáveis que treinam.
 * Quem está num grupo que precisa de acompanhamento individual é orientado,
 * com acolhimento, a procurar um profissional. As regras devem ser revisadas
 * pelo nutricionista responsável técnico.
 */

export type ChronicCondition = 'diabetes' | 'renal' | 'hepatica' | 'cardiaca' | 'outra';

export interface ScreeningAnswers {
  age: number;
  sex: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  goal: Goal;
  pregnantOrLactating: boolean;
  conditions: ChronicCondition[];
  eatingDisorderHistory: boolean;
  /** Vômito provocado, laxantes ou diuréticos para controlar o peso nos últimos meses. */
  compensatoryBehaviors: boolean;
  /** Sente que perde o controle sobre o quanto come, ou muita culpa ao comer. */
  lossOfControl: boolean;
  weightLossMedication: boolean;
  bariatricSurgery: boolean;
  /** Algum médico já indicou uma dieta específica por motivo de saúde. */
  medicalDiet: boolean;
}

export type ScreeningStatus = 'ok' | 'caution' | 'blocked';

export interface ScreeningReason {
  code: string;
  severity: 'caution' | 'blocked';
  message: string;
}

export interface ScreeningResult {
  status: ScreeningStatus;
  reasons: ScreeningReason[];
  bmi: number;
}

export const MIN_AGE = 18;
export const MAX_AGE = 59;

export function screen(a: ScreeningAnswers): ScreeningResult {
  const reasons: ScreeningReason[] = [];
  const b = bmi(a.weightKg, a.heightCm);
  const block = (code: string, message: string) => reasons.push({ code, severity: 'blocked', message });
  const caution = (code: string, message: string) => reasons.push({ code, severity: 'caution', message });

  if (a.age < MIN_AGE) {
    block('menor_de_idade', 'Para menores de 18 anos a alimentação precisa de acompanhamento de um nutricionista e do pediatra.');
  }
  if (a.age > MAX_AGE) {
    block('60_mais', 'A partir dos 60 anos as necessidades mudam bastante e o ideal é um acompanhamento individual com nutricionista.');
  }
  if (a.sex === 'female' && a.pregnantOrLactating) {
    block('gestante_lactante', 'Na gestação e na amamentação, a alimentação precisa ser planejada com nutricionista e acompanhada pelo pré-natal.');
  }
  const named: Record<ChronicCondition, string> = {
    diabetes: 'diabetes',
    renal: 'doença renal',
    hepatica: 'doença no fígado',
    cardiaca: 'doença cardíaca',
    outra: 'uma condição crônica',
  };
  for (const c of a.conditions) {
    block(`condicao_${c}`, `Com ${named[c]}, a dieta faz parte do tratamento e precisa ser individualizada por um nutricionista junto com seu médico.`);
  }
  if (a.eatingDisorderHistory) {
    block('transtorno_alimentar', 'Com histórico de transtorno alimentar, contar calorias pode fazer mal. O melhor caminho é um acompanhamento com nutricionista e psicólogo.');
  }
  if (a.compensatoryBehaviors) {
    block('comportamento_compensatorio', 'O que você contou merece um cuidado especial e acolhimento profissional. Procure um nutricionista e um psicólogo; se estiver em sofrimento, o CVV atende de graça pelo 188.');
  }
  if (a.weightLossMedication) {
    block('medicacao_emagrecer', 'Quem usa medicação para emagrecer precisa de um plano ajustado pelo médico e pelo nutricionista, para garantir proteína e nutrientes suficientes.');
  }
  if (a.bariatricSurgery) {
    block('bariatrica', 'Depois da cirurgia bariátrica a alimentação segue protocolos próprios e precisa do acompanhamento da sua equipe.');
  }
  if (a.goal === 'lose' && b < 18.5) {
    block('baixo_peso_perda', 'Seu IMC já está abaixo do recomendado, então perder peso não é indicado. Se quiser, escolha ganhar massa ou manter o peso.');
  }
  if (a.lossOfControl) {
    caution('perda_de_controle', 'Se você sente que perde o controle ao comer ou sente muita culpa, vale conversar com um profissional. Aqui vamos usar metas flexíveis e sem cobrança.');
  }
  if (a.medicalDiet) {
    caution('dieta_medica', 'Siga a orientação que seu médico deu. Use o app como apoio para organizar as refeições, sem contrariar essa orientação.');
  }
  if (b >= 40) {
    caution('imc_muito_alto', 'Com o IMC acima de 40, um acompanhamento médico e nutricional ajuda muito e deixa o processo mais seguro.');
  }

  const status: ScreeningStatus = reasons.some((r) => r.severity === 'blocked')
    ? 'blocked'
    : reasons.length
      ? 'caution'
      : 'ok';
  return { status, reasons, bmi: Math.round(b * 10) / 10 };
}
