import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import type { Macros } from '@/core/types';
import { Row } from './layout';
import { Text } from './Text';
import { colors, macroColor, macroLabel, radius, space } from './theme';

export function ProgressBar({ value, max, color = colors.primary, height = 8, track = colors.surfaceAlt }: { value: number; max: number; color?: string; height?: number; track?: string }) {
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const over = max > 0 && value > max * 1.05;
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: radius.pill, backgroundColor: over ? colors.warning : color }} />
    </View>
  );
}

const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');

/** Barras de proteína, carboidratos e gorduras: consumido / meta. */
export function MacroBars({ consumed, target, compact }: { consumed: Macros; target: Macros; compact?: boolean }) {
  const keys = ['protein', 'carbs', 'fat'] as const;
  return (
    <Row gap={compact ? 'md' : 'lg'} align="flex-start">
      {keys.map((k) => (
        <View key={k} style={{ flex: 1, gap: 6 }}>
          <Text variant="caption" muted>
            {macroLabel[k]}
          </Text>
          <ProgressBar value={consumed[k]} max={target[k]} color={macroColor[k]} height={compact ? 6 : 8} />
          <Text variant="label" style={{ fontVariant: ['tabular-nums'] }}>
            {fmt(consumed[k])}
            <Text variant="small" faint>
              {' '}/ {fmt(target[k])} g
            </Text>
          </Text>
        </View>
      ))}
    </Row>
  );
}

/** Anel de calorias. */
export function KcalRing({ consumed, target, size = 132, stroke = 12, label = 'restantes' }: { consumed: number; target: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, consumed / target) : 0;
  const over = consumed > target * 1.05;
  const remaining = target - consumed;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={over ? colors.warning : colors.kcal}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - pct)}
            strokeLinecap="round"
          />
        </G>
      </Svg>
      <Text variant="number" style={{ fontSize: size > 110 ? 26 : 18 }}>
        {fmt(Math.abs(remaining))}
      </Text>
      <Text variant="caption" muted>
        {remaining >= 0 ? `kcal ${label}` : 'kcal acima'}
      </Text>
    </View>
  );
}

/** Linha compacta: 520 kcal · P 40 · C 55 · G 14 */
export function MacroLine({ m, muted, size = 'small' }: { m: Macros; muted?: boolean; size?: 'small' | 'caption' }) {
  return (
    <Row gap="sm" wrap>
      <Text variant={size} weight="semibold" muted={muted}>
        {fmt(m.kcal)} kcal
      </Text>
      <Dot color={colors.protein} />
      <Text variant={size} muted>
        P {fmt(m.protein)}
      </Text>
      <Dot color={colors.carbs} />
      <Text variant={size} muted>
        C {fmt(m.carbs)}
      </Text>
      <Dot color={colors.fat} />
      <Text variant={size} muted>
        G {fmt(m.fat)}
      </Text>
    </Row>
  );
}

export function Dot({ color, size = 6 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** Bloco com número grande e legenda. */
export function Stat({ value, unit, label, color }: { value: string; unit?: string; label: string; color?: string }) {
  return (
    <View style={{ gap: 2, minWidth: 70 }}>
      <Text variant="number" style={color ? { color } : undefined}>
        {value}
        {unit && (
          <Text variant="small" muted>
            {' '}
            {unit}
          </Text>
        )}
      </Text>
      <Text variant="caption" muted>
        {label}
      </Text>
    </View>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return <Row gap="lg" wrap style={{ rowGap: space.md }}>{children}</Row>;
}
