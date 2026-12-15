import { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Food, FoodIndex } from '@/core/food';
import type { Container, PlateItem } from '@/core/plate/compose';
import { rng } from '@/core/random';
import { Text, colors } from '@/ui';
import { FoodPiece } from './Piece';

/**
 * O prato montado como um quebra-cabeça: cada alimento é uma peça desenhada,
 * com tamanho proporcional à porção, encaixada no prato por um algoritmo de empacotamento.
 */

const BULK: Record<string, number> = {
  salada: 2.4,
  legume: 1.3,
  base: 1.0,
  leguminosa: 0.95,
  proteina: 0.95,
  extra: 0.9,
  tigela: 1.0,
  fruta: 1.0,
  pao: 1.3,
  copo: 0,
};

const ORDER: Record<string, number> = { base: 0, leguminosa: 1, proteina: 2, legume: 3, salada: 4, tigela: 2, extra: 5, pao: 6, fruta: 7 };

interface Placed {
  index: number;
  food: Food;
  grams: number;
  x: number;
  y: number;
  r: number;
  overlay?: boolean;
}

function isSide(food: Food, container: Container): boolean {
  if (food.zone === 'copo' || food.look.shape === 'liquid') return true;
  if (container === 'prato' && (food.zone === 'fruta' || food.zone === 'pao')) return true;
  return false;
}

/** Empacotamento simples: posições iniciais em círculo + relaxamento (repulsão e contenção). */
function pack(items: { r: number; order: number }[], R: number, seed: string): { x: number; y: number }[] {
  const n = items.length;
  if (n === 0) return [];
  if (n === 1) return [{ x: 0, y: 0 }];
  const rand = rng(seed);
  const start = -Math.PI * 0.75;
  const pos = items.map((it, i) => {
    const a = start + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const d = R * 0.42;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d };
  });
  for (let iter = 0; iter < 140; iter++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[j].x - pos[i].x;
        const dy = pos[j].y - pos[i].y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const min = (items[i].r + items[j].r) * 0.86;
        if (dist < min) {
          const push = (min - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          pos[i].x -= ux * push;
          pos[i].y -= uy * push;
          pos[j].x += ux * push;
          pos[j].y += uy * push;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(pos[i].x, pos[i].y);
      const max = R - items[i].r * 0.92;
      if (d > max && d > 0) {
        pos[i].x *= max / d;
        pos[i].y *= max / d;
      }
      // leve atração ao centro para não deixar buracos
      pos[i].x *= 0.995;
      pos[i].y *= 0.995;
    }
  }
  return pos;
}

export interface PlateViewProps {
  items: PlateItem[];
  container: Container;
  catalog: FoodIndex;
  size?: number;
  selected?: number | null;
  onItemPress?: (index: number) => void;
  labels?: boolean;
  seed?: string;
}

export const PlateView = memo(function PlateView({ items, container, catalog, size = 300, selected, onItemPress, labels, seed = 'prato' }: PlateViewProps) {
  const layout = useMemo(() => {
    const resolved = items
      .map((it, index) => ({ it, index, food: catalog.get(it.foodId) }))
      .filter((x): x is { it: PlateItem; index: number; food: Food } => !!x.food);
    const sides = resolved.filter((x) => isSide(x.food, container));
    const main = resolved.filter((x) => !isSide(x.food, container));
    const hasSide = sides.length > 0;
    const plateD = hasSide ? size * 0.76 : size;
    const R = plateD / 2;
    const inner = R * (container === 'bowl' ? 0.8 : container === 'lanche' ? 0.84 : 0.78);

    // tamanhos: área proporcional à porção x volume do tipo de alimento
    const overlays = main.filter((x) => x.food.look.shape === 'drizzle');
    const heaps = main.filter((x) => x.food.look.shape !== 'drizzle');
    const vol = heaps.map((x) => Math.max(8, x.it.grams) * (BULK[x.food.zone] ?? 1));
    const total = vol.reduce((a, b) => a + b, 0) || 1;
    const fill = Math.min(0.92, 0.62 + 0.0004 * total);
    const placedSizes = heaps.map((x, i) => {
      const share = vol[i] / total;
      const r = Math.sqrt(share * fill) * inner;
      return { r: Math.max(inner * 0.22, Math.min(inner * 0.75, r)), order: ORDER[x.food.zone] ?? 5 };
    });
    const sortIdx = placedSizes.map((_, i) => i).sort((a, b) => placedSizes[a].order - placedSizes[b].order);
    const sortedSizes = sortIdx.map((i) => placedSizes[i]);
    const pos = pack(sortedSizes, inner, seed);
    const placed: Placed[] = sortIdx.map((origI, k) => ({
      index: heaps[origI].index,
      food: heaps[origI].food,
      grams: heaps[origI].it.grams,
      x: R + pos[k].x,
      y: R + pos[k].y,
      r: sortedSizes[k].r,
    }));
    for (const o of overlays) placed.push({ index: o.index, food: o.food, grams: o.it.grams, x: R, y: R, r: inner * 0.55, overlay: true });

    // itens ao lado (copo, fruta, pão)
    const sideR = Math.min((size - plateD) / 2 - 2, size * 0.13);
    const side: Placed[] = sides.map((x, i) => ({
      index: x.index,
      food: x.food,
      grams: x.it.grams,
      x: plateD + (size - plateD) / 2,
      y: sideR + 4 + i * (sideR * 2 + 8),
      r: sideR,
    }));
    const height = Math.max(plateD, side.length ? side[side.length - 1].y + sideR + 4 : 0);
    return { placed, side, plateD, R, height };
  }, [items, container, catalog, size, seed]);

  const { placed, side, plateD, R, height } = layout;

  return (
    <View style={{ width: size, height }} accessibilityRole="image" accessibilityLabel={`Prato com ${items.length} alimentos`}>
      <PlateBase container={container} d={plateD} />
      {[...placed, ...side].map((p) => {
        const box = p.r * 2.2;
        const isSel = selected === p.index;
        return (
          <Animated.View
            key={`${p.food.id}-${p.index}`}
            entering={ZoomIn.springify().damping(13)}
            exiting={FadeOut.duration(150)}
            layout={LinearTransition.springify().damping(16)}
            style={{ position: 'absolute', left: p.x - box / 2, top: p.y - box / 2, width: box, height: box, zIndex: isSel ? 10 : p.overlay ? 5 : 1 }}
          >
            <Pressable
              onPress={onItemPress ? () => onItemPress(p.index) : undefined}
              disabled={!onItemPress}
              accessibilityLabel={`${p.food.name}, ${Math.round(p.grams)} gramas`}
              style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}
            >
              {isSel && (
                <View
                  pointerEvents="none"
                  style={{ position: 'absolute', width: box * 0.96, height: box * 0.96, borderRadius: box, borderWidth: 3, borderColor: colors.accent, borderStyle: 'dashed' }}
                />
              )}
              <FoodPiece shape={p.food.look.shape} color={p.food.look.color} accent={p.food.look.accent} seed={`${p.food.id}${p.index}`} size={box * 0.92} />
              {labels && !p.overlay && (
                <View pointerEvents="none" style={{ position: 'absolute', bottom: -4, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, maxWidth: box * 1.3 }}>
                  <Text variant="caption" numberOfLines={1}>
                    {shortName(p.food.name)}
                  </Text>
                </View>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
      {placed.length === 0 && side.length === 0 && (
        <View style={{ position: 'absolute', left: 0, top: R - 10, width: plateD, alignItems: 'center' }}>
          <Text variant="small" faint>
            Prato vazio
          </Text>
        </View>
      )}
    </View>
  );
});

function shortName(name: string) {
  const n = name.split(',')[0].replace(/\(.*?\)/g, '').trim();
  return n.length > 18 ? n.slice(0, 17) + '…' : n;
}

function PlateBase({ container, d }: { container: Container; d: number }) {
  if (container === 'lanche') {
    return (
      <Svg width={d} height={d} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Rect x={d * 0.04} y={d * 0.1} width={d * 0.92} height={d * 0.8} rx={d * 0.08} fill="#C99A63" />
        <Rect x={d * 0.06} y={d * 0.12} width={d * 0.88} height={d * 0.76} rx={d * 0.07} fill="#DDB17A" />
        {[0.3, 0.5, 0.7].map((y) => (
          <Rect key={y} x={d * 0.1} y={d * y} width={d * 0.8} height={1.5} fill="#C99A63" opacity={0.5} />
        ))}
      </Svg>
    );
  }
  const c = d / 2;
  if (container === 'bowl') {
    return (
      <Svg width={d} height={d} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <RadialGradient id="bowl" cx="50%" cy="45%" r="55%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.8" stopColor="#ECEFE8" />
            <Stop offset="1" stopColor="#D8DDD3" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={c + 3} cy={c + 5} rx={c - 4} ry={c - 4} fill="rgba(0,0,0,0.08)" />
        <Circle cx={c} cy={c} r={c - 4} fill="#3E6E5A" />
        <Circle cx={c} cy={c} r={c - 12} fill="url(#bowl)" />
      </Svg>
    );
  }
  return (
    <Svg width={d} height={d} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <RadialGradient id="plate" cx="50%" cy="45%" r="55%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.75" stopColor="#F7F8F5" />
          <Stop offset="1" stopColor="#E3E7DF" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={c + 3} cy={c + 5} rx={c - 3} ry={c - 3} fill="rgba(0,0,0,0.08)" />
      <Circle cx={c} cy={c} r={c - 3} fill="#FFFFFF" stroke="#DCE1D7" strokeWidth={2} />
      <Circle cx={c} cy={c} r={c * 0.8} fill="url(#plate)" stroke="#E6EAE2" strokeWidth={1.5} />
    </Svg>
  );
}
