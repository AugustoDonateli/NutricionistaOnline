import { useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import { haptic } from '@/lib/haptics';
import { colors, radius, shadow } from './theme';

/** Controle deslizante simples (o React Native não tem um nativo). */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onEnd,
  color = colors.primary,
  marks,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  onEnd?: (v: number) => void;
  color?: string;
  /** Valores marcados na trilha (ex.: porção típica). */
  marks?: number[];
}) {
  const [width, setWidth] = useState(0);
  const state = useRef({ width: 0, startX: 0, value, last: value });
  state.current.width = width;
  const props = useRef({ min, max, step, onChange, onEnd });
  props.current = { min, max, step, onChange, onEnd };

  const toValue = (x: number) => {
    const { min: lo, max: hi, step: st } = props.current;
    const w = state.current.width || 1;
    const raw = lo + (Math.min(Math.max(x, 0), w) / w) * (hi - lo);
    return Math.min(hi, Math.max(lo, Math.round(raw / st) * st));
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const x = e.nativeEvent.locationX;
        state.current.startX = x;
        const v = toValue(x);
        state.current.last = v;
        props.current.onChange(v);
      },
      onPanResponderMove: (_e, g) => {
        const v = toValue(state.current.startX + g.dx);
        if (v !== state.current.last) {
          state.current.last = v;
          haptic('select');
          props.current.onChange(v);
        }
      },
      onPanResponderRelease: () => props.current.onEnd?.(state.current.last),
      onPanResponderTerminate: () => props.current.onEnd?.(state.current.last),
    }),
  ).current;

  const pct = max > min ? (Math.min(max, Math.max(min, value)) - min) / (max - min) : 0;
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: 36, justifyContent: 'center' }}
      {...pan.panHandlers}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
    >
      <View pointerEvents="none" style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt }}>
        <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: radius.pill, backgroundColor: color }} />
      </View>
      {marks?.map((m) => {
        const mp = (m - min) / (max - min);
        if (mp < 0 || mp > 1) return null;
        return <View key={m} pointerEvents="none" style={{ position: 'absolute', left: mp * width - 1, width: 2, height: 12, backgroundColor: colors.borderStrong, borderRadius: 1 }} />;
      })}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: pct * width - 13,
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: colors.surface,
          borderWidth: 3,
          borderColor: color,
          ...shadow,
        }}
      />
    </View>
  );
}
