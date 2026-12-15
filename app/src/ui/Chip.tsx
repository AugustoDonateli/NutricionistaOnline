import { Pressable, View } from 'react-native';
import { haptic } from '@/lib/haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, radius, space } from './theme';

export function Chip({
  label,
  selected,
  onPress,
  icon,
  size = 'md',
  disabled,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptic('select');
        onPress?.();
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: size === 'sm' ? 10 : 14,
        minHeight: size === 'sm' ? 30 : 38,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.borderStrong,
        backgroundColor: selected ? colors.primarySoft : pressed ? colors.surfaceAlt : colors.surface,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {selected ? <Icon name="checkmark" size={14} color="primaryDark" /> : icon ? <Icon name={icon} size={14} color="textMuted" /> : null}
      <Text variant={size === 'sm' ? 'caption' : 'label'} style={{ color: selected ? colors.primaryDark : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
  icon?: IconName;
}

export function ChipGroup<T extends string | number>({
  options,
  value,
  onChange,
  size,
}: {
  options: Option<T>[];
  value: T | null | undefined;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} icon={o.icon} size={size} selected={value === o.value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

export function MultiChipGroup<T extends string>({
  options,
  value,
  onChange,
  size,
}: {
  options: Option<T>[];
  value: T[];
  onChange: (v: T[]) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <Chip
            key={o.value}
            label={o.label}
            icon={o.icon}
            size={size}
            selected={on}
            onPress={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
          />
        );
      })}
    </View>
  );
}

/** Opções grandes com título e descrição (onboarding). */
export function ChoiceCards<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: (Option<T> & { description?: string })[];
  value: T | null | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: space.sm }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              haptic('select');
              onChange(o.value);
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              padding: space.lg,
              borderRadius: radius.lg,
              borderWidth: on ? 2 : 1,
              borderColor: on ? colors.primary : colors.border,
              backgroundColor: on ? colors.primarySoft : pressed ? colors.surfaceAlt : colors.surface,
            })}
          >
            {o.icon && (
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: on ? colors.surface : colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={o.icon} size={20} color={on ? 'primary' : 'textMuted'} />
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">{o.label}</Text>
              {o.description && (
                <Text variant="small" muted>
                  {o.description}
                </Text>
              )}
            </View>
            <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? 'primary' : 'borderStrong'} />
          </Pressable>
        );
      })}
    </View>
  );
}
