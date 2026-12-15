import { Switch } from 'react-native';
import type { IconName } from './Icon';
import { ListItem } from './ListItem';
import { colors } from './theme';

export function Toggle({ value, onChange, disabled, label }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: colors.border, true: colors.primary }}
      thumbColor={colors.surface}
      {...({ activeThumbColor: colors.surface } as object)}
    />
  );
}

/** Linha de lista com um interruptor à direita. */
export function ToggleRow({
  title,
  subtitle,
  icon,
  value,
  onChange,
  disabled,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return <ListItem title={title} subtitle={subtitle} icon={icon} right={<Toggle value={value} onChange={onChange} disabled={disabled} label={title} />} onPress={disabled ? undefined : () => onChange(!value)} />;
}
