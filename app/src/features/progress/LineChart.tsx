import { useMemo, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { daysBetween, formatDayMonth } from '@/core/dates';
import { Row, Text, colors, font, radius, space } from '@/ui';

export interface ChartPoint {
  date: string;
  /** Valor medido (pontos). */
  value: number;
  /** Linha suavizada (tendência); quando ausente, a linha liga os próprios pontos. */
  line?: number;
}

const PAD = { left: 38, right: 10, top: 10, bottom: 22 };

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const raw = span / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.01; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

const fmtN = (v: number, d = 1) => v.toFixed(d).replace('.', ',');

/**
 * Gráfico de linha simples em SVG: pontos medidos (cinza) + linha de tendência (cor principal).
 * Toque e arraste para ver o valor de cada dia.
 */
export function LineChart({
  points,
  unit,
  height = 190,
  decimals = 1,
  lineLabel = 'Tendência',
  pointLabel = 'Pesagem',
}: {
  points: ChartPoint[];
  unit: string;
  height?: number;
  decimals?: number;
  lineLabel?: string;
  pointLabel?: string;
}) {
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const hasLine = points.some((p) => p.line != null);

  const geo = useMemo(() => {
    if (!points.length || !width) return null;
    const first = points[0].date;
    const spanDays = Math.max(1, daysBetween(first, points[points.length - 1].date));
    const vals = points.flatMap((p) => (p.line != null ? [p.value, p.line] : [p.value]));
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    const padV = Math.max(0.3, (hi - lo) * 0.12);
    lo -= padV;
    hi += padV;
    const ticks = niceTicks(lo, hi);
    lo = Math.min(lo, ticks[0]);
    hi = Math.max(hi, ticks[ticks.length - 1]);
    const w = width - PAD.left - PAD.right;
    const h = height - PAD.top - PAD.bottom;
    const x = (d: string) => PAD.left + (points.length === 1 ? w / 2 : (daysBetween(first, d) / spanDays) * w);
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * h;
    const xs = points.map((p) => x(p.date));
    const linePts = points.map((p, i) => [xs[i], y(p.line ?? p.value)] as const);
    const path = linePts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
    return { xs, y, ticks, path, w, h };
  }, [points, width, height]);

  const pick = (px: number) => {
    if (!geo) return;
    let best = 0;
    for (let i = 1; i < geo.xs.length; i++) if (Math.abs(geo.xs[i] - px) < Math.abs(geo.xs[best] - px)) best = i;
    setActive(best);
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: (e) => pick(e.nativeEvent.locationX),
        onPanResponderMove: (e) => pick(e.nativeEvent.locationX),
        onPanResponderRelease: () => setTimeout(() => setActive(null), 1600),
        onPanResponderTerminationRequest: () => true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [geo],
  );

  const a = active != null ? points[active] : null;

  return (
    <View style={{ gap: space.sm }}>
      <Row justify="space-between" style={{ minHeight: 20 }}>
        {a ? (
          <Text variant="small">
            <Text variant="small" weight="semibold">
              {formatDayMonth(a.date)}
            </Text>
            {` · ${pointLabel.toLowerCase()} ${fmtN(a.value, decimals)} ${unit}`}
            {a.line != null ? ` · ${lineLabel.toLowerCase()} ${fmtN(a.line, decimals)} ${unit}` : ''}
          </Text>
        ) : (
          <Row gap="md">
            {hasLine && (
              <Row gap={6}>
                <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: colors.primary }} />
                <Text variant="caption" muted>
                  {lineLabel}
                </Text>
              </Row>
            )}
            <Row gap={6}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.textFaint }} />
              <Text variant="caption" muted>
                {pointLabel}
              </Text>
            </Row>
          </Row>
        )}
      </Row>
      <View
        style={{ height, borderRadius: radius.md }}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        accessibilityRole="image"
        accessibilityLabel={
          points.length
            ? `Gráfico: de ${fmtN(points[0].line ?? points[0].value, decimals)} para ${fmtN(points[points.length - 1].line ?? points[points.length - 1].value, decimals)} ${unit}`
            : 'Gráfico vazio'
        }
        {...responder.panHandlers}
      >
        {geo && (
          <Svg width={width} height={height}>
            {geo.ticks.map((t) => (
              <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={geo.y(t)} y2={geo.y(t)} stroke={colors.border} strokeWidth={1} />
            ))}
            {geo.ticks.map((t) => (
              <SvgText key={`l${t}`} x={PAD.left - 6} y={geo.y(t) + 4} fontSize={font.size.xs} fill={colors.textMuted} textAnchor="end">
                {fmtN(t, Number.isInteger(t) ? 0 : 1)}
              </SvgText>
            ))}
            <SvgText x={PAD.left} y={height - 4} fontSize={font.size.xs} fill={colors.textMuted}>
              {formatDayMonth(points[0].date)}
            </SvgText>
            {points.length > 1 && (
              <SvgText x={width - PAD.right} y={height - 4} fontSize={font.size.xs} fill={colors.textMuted} textAnchor="end">
                {formatDayMonth(points[points.length - 1].date)}
              </SvgText>
            )}
            {a && <Line x1={geo.xs[active!]} x2={geo.xs[active!]} y1={PAD.top} y2={height - PAD.bottom} stroke={colors.textFaint} strokeWidth={1} strokeDasharray="3 3" />}
            {points.map((p, i) => (
              <Circle key={p.date} cx={geo.xs[i]} cy={geo.y(p.value)} r={i === active ? 5.5 : 4} fill={colors.textFaint} stroke={colors.surface} strokeWidth={2} />
            ))}
            {points.length > 1 && <Path d={geo.path} stroke={colors.primary} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
            {points.length > 0 && (
              <Circle
                cx={geo.xs[points.length - 1]}
                cy={geo.y(points[points.length - 1].line ?? points[points.length - 1].value)}
                r={5}
                fill={colors.primary}
                stroke={colors.surface}
                strokeWidth={2}
              />
            )}
          </Svg>
        )}
      </View>
    </View>
  );
}
