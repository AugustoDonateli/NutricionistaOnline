import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, space } from './theme';

export function ListItem({
  title,
  subtitle,
  icon,
  iconColor,
  left,
  right,
  chevron,
  onPress,
  onLongPress,
  danger,
  compact,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  left?: ReactNode;
  right?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  danger?: boolean;
  compact?: boolean;
}) {
  const content = (
    <>
      {left ??
        (icon && (
          <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: danger ? colors.dangerSoft : colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={19} color={danger ? colors.danger : iconColor ?? colors.textMuted} />
          </View>
        ))}
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="bodyStrong" style={danger ? { color: colors.danger } : undefined} numberOfLines={2}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="small" muted numberOfLines={3}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
      {chevron && <Icon name="chevron-forward" size={18} color="textFaint" />}
    </>
  );
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.md, paddingVertical: compact ? space.sm : space.md };
  if (!onPress && !onLongPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}
    >
      {content}
    </Pressable>
  );
}
