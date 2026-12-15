import { ActivityIndicator, Pressable, type PressableProps, type ViewStyle } from 'react-native';
import { haptic } from '@/lib/haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, radius, space } from './theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft' | 'accent';
type Size = 'sm' | 'md' | 'lg';

const palette: Record<Variant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: colors.primary, fg: colors.white, pressed: colors.primaryDark },
  accent: { bg: colors.accent, fg: colors.white, pressed: '#D9741A' },
  secondary: { bg: colors.surface, fg: colors.text, border: colors.borderStrong, pressed: colors.surfaceAlt },
  soft: { bg: colors.primarySoft, fg: colors.primaryDark, pressed: '#D2EADB' },
  ghost: { bg: 'transparent', fg: colors.primary, pressed: colors.surfaceAlt },
  danger: { bg: colors.dangerSoft, fg: colors.danger, pressed: '#F6D3CF' },
};

const sizes: Record<Size, { h: number; px: number; font: number; icon: number }> = {
  sm: { h: 34, px: space.md, font: 13, icon: 16 },
  md: { h: 46, px: space.lg, font: 15, icon: 18 },
  lg: { h: 54, px: space.xl, font: 17, icon: 20 },
};

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  full?: boolean;
  style?: ViewStyle;
}

export function Button({ title, variant = 'primary', size = 'md', icon, iconRight, loading, full, disabled, style, onPress, ...rest }: ButtonProps) {
  const p = palette[variant];
  const s = sizes[size];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={(e) => {
        haptic('light');
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          minHeight: s.h,
          paddingHorizontal: s.px,
          borderRadius: radius.md,
          backgroundColor: pressed ? p.pressed : p.bg,
          borderWidth: p.border ? 1 : 0,
          borderColor: p.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          opacity: off && !loading ? 0.45 : 1,
          alignSelf: full ? 'stretch' : 'auto',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} size="small" />
      ) : (
        icon && <Icon name={icon} size={s.icon} color={p.fg} />
      )}
      <Text style={{ color: p.fg, fontSize: s.font, fontWeight: '600' }} numberOfLines={1}>
        {title}
      </Text>
      {iconRight && !loading && <Icon name={iconRight} size={s.icon} color={p.fg} />}
    </Pressable>
  );
}

export interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  icon: IconName;
  label: string;
  size?: number;
  color?: string;
  bg?: string;
  style?: ViewStyle;
}

export function IconButton({ icon, label, size = 22, color = colors.text, bg, style, onPress, ...rest }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={(e) => {
        haptic('light');
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          width: size + 18,
          height: size + 18,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.surfaceAlt : bg ?? 'transparent',
        },
        style,
      ]}
      {...rest}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}
