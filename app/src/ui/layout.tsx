import { View, type ViewProps, type ViewStyle, useWindowDimensions } from 'react-native';
import { colors, space, WIDE_BREAKPOINT } from './theme';

type Gap = keyof typeof space | number;
const g = (v?: Gap) => (v == null ? undefined : typeof v === 'number' ? v : space[v]);

export interface BoxProps extends ViewProps {
  gap?: Gap;
  p?: Gap;
  px?: Gap;
  py?: Gap;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  flex?: number;
  wrap?: boolean;
  bg?: string;
}

function boxStyle({ gap, p, px, py, align, justify, flex, wrap, bg }: BoxProps): ViewStyle {
  return {
    gap: g(gap),
    padding: g(p),
    paddingHorizontal: g(px),
    paddingVertical: g(py),
    alignItems: align,
    justifyContent: justify,
    flex,
    flexWrap: wrap ? 'wrap' : undefined,
    backgroundColor: bg,
  };
}

export function Col({ style, ...props }: BoxProps) {
  return <View {...props} style={[boxStyle(props), style]} />;
}

export function Row({ style, align = 'center', ...props }: BoxProps) {
  return <View {...props} style={[{ flexDirection: 'row' }, boxStyle({ align, ...props }), style]} />;
}

export function Spacer({ size, flex }: { size?: Gap; flex?: boolean }) {
  return <View style={flex ? { flex: 1 } : { height: g(size ?? 'md'), width: g(size ?? 'md') }} />;
}

export function Divider({ inset = 0, vertical }: { inset?: number; vertical?: boolean }) {
  return vertical ? (
    <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.border }} />
  ) : (
    <View style={{ height: 1, backgroundColor: colors.border, marginLeft: inset }} />
  );
}

export function useIsWide() {
  const { width } = useWindowDimensions();
  return width >= WIDE_BREAKPOINT;
}
