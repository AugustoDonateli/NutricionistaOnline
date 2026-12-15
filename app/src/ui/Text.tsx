import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { colors, font, type ColorName } from './theme';

type Variant = 'hero' | 'display' | 'title' | 'h2' | 'h3' | 'body' | 'bodyStrong' | 'small' | 'caption' | 'label' | 'overline' | 'number';

const variants: Record<Variant, TextStyle> = {
  hero: { fontSize: font.size.hero, fontWeight: font.weight.black, letterSpacing: -0.8, lineHeight: 46 },
  display: { fontSize: font.size.display, fontWeight: font.weight.bold, letterSpacing: -0.6, lineHeight: 38 },
  title: { fontSize: font.size.xxl, fontWeight: font.weight.bold, letterSpacing: -0.3, lineHeight: 30 },
  h2: { fontSize: font.size.xl, fontWeight: font.weight.bold, lineHeight: 26 },
  h3: { fontSize: font.size.lg, fontWeight: font.weight.semibold, lineHeight: 23 },
  body: { fontSize: font.size.md, fontWeight: font.weight.regular, lineHeight: 22 },
  bodyStrong: { fontSize: font.size.md, fontWeight: font.weight.semibold, lineHeight: 22 },
  small: { fontSize: font.size.sm, fontWeight: font.weight.regular, lineHeight: 18 },
  caption: { fontSize: font.size.xs, fontWeight: font.weight.medium, lineHeight: 15 },
  label: { fontSize: font.size.sm, fontWeight: font.weight.semibold, lineHeight: 18 },
  overline: { fontSize: font.size.xs, fontWeight: font.weight.bold, letterSpacing: 0.8, textTransform: 'uppercase', lineHeight: 15 },
  number: { fontSize: font.size.xl, fontWeight: font.weight.bold, fontVariant: ['tabular-nums'], lineHeight: 26 },
};

export interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: ColorName | (string & {});
  align?: TextStyle['textAlign'];
  weight?: keyof typeof font.weight;
  muted?: boolean;
  faint?: boolean;
  center?: boolean;
  size?: number;
}

export function Text({ variant = 'body', color, align, weight, muted, faint, center, size, style, ...rest }: TextProps) {
  const c = color ? (colors as Record<string, string>)[color] ?? color : muted ? colors.textMuted : faint ? colors.textFaint : colors.text;
  return (
    <RNText
      {...rest}
      style={[
        { color: c, fontFamily: font.family },
        variants[variant],
        weight && { fontWeight: font.weight[weight] },
        (align || center) && { textAlign: align ?? 'center' },
        size != null && { fontSize: size, lineHeight: Math.round(size * 1.25) },
        style,
      ]}
    />
  );
}
