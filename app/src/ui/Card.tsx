import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, View, type ViewProps, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Row } from './layout';
import { Text } from './Text';
import { colors, radius, shadow, space } from './theme';

export interface CardProps extends ViewProps {
  padded?: boolean;
  tone?: 'default' | 'soft' | 'accent' | 'warning' | 'danger' | 'info' | 'outline';
  onPress?: () => void;
  gap?: number;
}

const tones: Record<NonNullable<CardProps['tone']>, ViewStyle> = {
  default: { backgroundColor: colors.surface, ...shadow },
  outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  soft: { backgroundColor: colors.primarySoft },
  accent: { backgroundColor: colors.accentSoft },
  warning: { backgroundColor: colors.warningSoft },
  danger: { backgroundColor: colors.dangerSoft },
  info: { backgroundColor: colors.infoSoft },
};

export function Card({ padded = true, tone = 'default', onPress, gap = space.md, style, children, ...rest }: CardProps) {
  const base: ViewStyle = { borderRadius: radius.lg, padding: padded ? space.lg : 0, gap, ...tones[tone] };
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [base, pressed && { opacity: 0.85 }, style as ViewStyle]}>
        {children}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={[base, style]}>
      {children}
    </View>
  );
}

export function SectionHeader({ title, action, icon, subtitle }: { title: string; subtitle?: string; icon?: IconName; action?: ReactNode }) {
  return (
    <Row justify="space-between" style={{ marginTop: space.sm }}>
      <Row gap="sm" flex={1}>
        {icon && <Icon name={icon} size={18} color="textMuted" />}
        <View style={{ flex: 1 }}>
          <Text variant="h3">{title}</Text>
          {subtitle && (
            <Text variant="small" muted>
              {subtitle}
            </Text>
          )}
        </View>
      </Row>
      {action}
    </Row>
  );
}

/** Texto solto (ou texto misturado com <Text>) precisa ficar dentro de um <Text> para herdar a fonte. */
function isInline(children: ReactNode): boolean {
  const list = Children.toArray(children);
  return list.length > 0 && list.every((c) => typeof c === 'string' || typeof c === 'number' || (isValidElement(c) && c.type === Text));
}

export function Notice({
  tone = 'info',
  icon,
  title,
  children,
  action,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'soft' | 'accent';
  icon?: IconName;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const fg = { info: colors.info, warning: colors.warning, danger: colors.danger, soft: colors.primaryDark, accent: '#B45F12' }[tone];
  const ic: IconName = icon ?? ({ info: 'information-circle', warning: 'warning', danger: 'alert-circle', soft: 'leaf', accent: 'sparkles' } as const)[tone];
  return (
    <Card tone={tone} gap={space.sm} style={{ paddingVertical: space.md }}>
      <Row gap="sm" align="flex-start">
        <Icon name={ic} size={20} color={fg} />
        <View style={{ flex: 1, gap: 2 }}>
          {title && <Text variant="bodyStrong" style={{ color: fg }}>{title}</Text>}
          {isInline(children) ? <Text variant="small" style={{ color: colors.text }}>{children}</Text> : children}
        </View>
      </Row>
      {action}
    </Card>
  );
}

export function Badge({ label, tone = 'soft', icon }: { label: string; tone?: 'soft' | 'accent' | 'warning' | 'danger' | 'info' | 'neutral'; icon?: IconName }) {
  const map = {
    soft: [colors.primarySoft, colors.primaryDark],
    accent: [colors.accentSoft, '#B45F12'],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    info: [colors.infoSoft, colors.info],
    neutral: [colors.surfaceAlt, colors.textMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <Row gap={4} style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      {icon && <Icon name={icon} size={12} color={fg} />}
      <Text variant="caption" style={{ color: fg }}>
        {label}
      </Text>
    </Row>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.sm }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={30} color="primary" />
      </View>
      <Text variant="h3" center>
        {title}
      </Text>
      {message && (
        <Text variant="small" muted center style={{ maxWidth: 340 }}>
          {message}
        </Text>
      )}
      {action && <View style={{ marginTop: space.sm }}>{action}</View>}
    </View>
  );
}
