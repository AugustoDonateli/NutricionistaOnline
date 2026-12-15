import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Row } from './layout';
import { Text } from './Text';
import { colors, font, radius, space } from './theme';

export interface FieldProps extends TextInputProps {
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  label?: string;
  hint?: string;
  error?: string | null;
  suffix?: string;
  icon?: IconName;
  right?: React.ReactNode;
}

export function Field({ label, hint, error, suffix, icon, right, style, onFocus, onBlur, inputRef, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label && <Text variant="label">{label}</Text>}
      <Row
        gap="sm"
        style={{
          minHeight: 48,
          borderRadius: radius.md,
          borderWidth: focused ? 2 : 1,
          borderColor: error ? colors.danger : focused ? colors.primary : colors.borderStrong,
          backgroundColor: colors.surface,
          paddingHorizontal: focused ? space.md - 1 : space.md,
        }}
      >
        {icon && <Icon name={icon} size={18} color="textMuted" />}
        <TextInput
          ref={inputRef}
          placeholderTextColor={colors.textFaint}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              fontSize: font.size.md,
              color: colors.text,
              paddingVertical: space.sm,
              fontFamily: font.family,
            },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            style,
          ]}
          {...rest}
        />
        {suffix && (
          <Text variant="small" muted>
            {suffix}
          </Text>
        )}
        {right}
      </Row>
      {error ? (
        <Text variant="small" color="danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" faint>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Campo numérico que aceita vírgula e devolve número (ou null). */
export function NumberField({
  value,
  onChangeValue,
  decimals = 0,
  ...rest
}: Omit<FieldProps, 'value' | 'onChangeText'> & { value: number | null | undefined; onChangeValue: (v: number | null) => void; decimals?: number }) {
  const fmt = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '' : String(decimals ? v : Math.round(v)).replace('.', ','));
  const [text, setText] = useState(fmt(value));
  useEffect(() => {
    const parsed = parseNumber(text);
    if (parsed !== (value ?? null)) setText(fmt(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Field
      {...rest}
      value={text}
      keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
      inputMode={decimals ? 'decimal' : 'numeric'}
      onChangeText={(t) => {
        const clean = t.replace(/[^0-9,.]/g, '');
        setText(clean);
        onChangeValue(parseNumber(clean));
      }}
    />
  );
}

export function parseNumber(t: string): number | null {
  if (!t.trim()) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
