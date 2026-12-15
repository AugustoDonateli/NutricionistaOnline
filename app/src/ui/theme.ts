import { Platform } from 'react-native';

/**
 * Tokens visuais provisórios (fase funcional).
 * O estilo definitivo será decidido depois; mudar aqui muda o app inteiro.
 */

export const colors = {
  bg: '#F6F7F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF2EC',
  border: '#E1E5DD',
  borderStrong: '#C9CFC3',
  text: '#17201A',
  textMuted: '#5D675F',
  textFaint: '#8C958D',
  primary: '#16794F',
  primaryDark: '#0F5C3B',
  primarySoft: '#E3F2E9',
  accent: '#F08A24',
  accentSoft: '#FDEEDC',
  danger: '#C8372D',
  dangerSoft: '#FBE6E3',
  warning: '#B7791F',
  warningSoft: '#FCF1DC',
  info: '#2F6FB2',
  infoSoft: '#E4EEF8',
  overlay: 'rgba(16, 24, 18, 0.45)',
  white: '#FFFFFF',
  // macros
  kcal: '#16794F',
  protein: '#D9534F',
  carbs: '#E0A526',
  fat: '#3E8ED0',
  fiber: '#7A9A3A',
  water: '#3BA7C9',
} as const;

export type ColorName = keyof typeof colors;

export const macroColor = {
  kcal: colors.kcal,
  protein: colors.protein,
  carbs: colors.carbs,
  fat: colors.fat,
} as const;

export const macroLabel = {
  kcal: 'Calorias',
  protein: 'Proteína',
  carbs: 'Carboidratos',
  fat: 'Gorduras',
} as const;

export const macroShort = {
  kcal: 'kcal',
  protein: 'P',
  carbs: 'C',
  fat: 'G',
} as const;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const font = {
  family: Platform.select({
    web: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    default: undefined,
  }),
  size: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    display: 32,
    hero: 40,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    black: '800',
  },
} as const;

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(20,30,22,0.06), 0 4px 14px rgba(20,30,22,0.05)' },
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
}) as object;

export const shadowStrong = Platform.select({
  web: { boxShadow: '0 8px 28px rgba(20,30,22,0.16)' },
  default: {
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
}) as object;

/** Largura máxima do conteúdo no computador. */
export const MAX_CONTENT_WIDTH = 760;
export const WIDE_BREAKPOINT = 960;
