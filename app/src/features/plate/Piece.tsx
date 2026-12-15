import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { rng } from '@/core/random';
import { blob, f, scatter, shade, type Pt } from './draw';

/**
 * Peça de comida desenhada por código, num quadro 100 x 100.
 * Cada formato (look.shape) tem um desenho próprio; formatos sem desenho usam um genérico.
 */

interface PieceProps {
  shape: string;
  color: string;
  accent: string;
  seed: string;
}

type Renderer = (p: PieceProps) => ReactElement;

const shadowFill = 'rgba(40,30,20,0.10)';

function Base({ color, seed, rx = 44, ry = 40, wobble = 0.14 }: { color: string; seed: string; rx?: number; ry?: number; wobble?: number }) {
  return (
    <>
      <Path d={blob(51, 53, rx, ry, seed + 's', wobble)} fill={shadowFill} />
      <Path d={blob(50, 50, rx, ry, seed, wobble)} fill={color} />
    </>
  );
}

const grains: Renderer = ({ color, accent, seed }) => {
  const r = rng(seed + 'g');
  const pts = scatter(50, 50, 36, 32, 70, seed + 'p');
  return (
    <G>
      <Base color={color} seed={seed} />
      {pts.map(([x, y], i) => (
        <Ellipse key={i} cx={f(x)} cy={f(y)} rx={3.2} ry={1.4} fill={i % 3 ? accent : shade(color, 0.5)} transform={`rotate(${r() * 180} ${f(x)} ${f(y)})`} />
      ))}
      <Path d={blob(42, 40, 14, 9, seed + 'h', 0.2)} fill="rgba(255,255,255,0.35)" />
    </G>
  );
};

const beans: Renderer = ({ color, accent, seed }) => {
  const r = rng(seed + 'b');
  const pts = scatter(50, 50, 34, 30, 26, seed + 'p', 7);
  return (
    <G>
      <Base color={color} seed={seed} />
      {pts.map(([x, y], i) => (
        <Ellipse key={i} cx={f(x)} cy={f(y)} rx={5.2} ry={3.4} fill={accent} transform={`rotate(${r() * 180} ${f(x)} ${f(y)})`} />
      ))}
      {pts.slice(0, 10).map(([x, y], i) => (
        <Ellipse key={'h' + i} cx={f(x - 1.5)} cy={f(y - 1.2)} rx={1.6} ry={0.9} fill="rgba(255,255,255,0.35)" />
      ))}
    </G>
  );
};

const mash: Renderer = ({ color, accent, seed }) => (
  <G>
    <Base color={color} seed={seed} wobble={0.1} />
    <Path d="M 30 50 C 38 36, 62 36, 70 50 C 62 60, 42 60, 40 50" stroke={accent} strokeWidth={3} fill="none" strokeLinecap="round" />
    <Path d="M 40 66 C 50 70, 60 68, 66 62" stroke={accent} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    <Path d={blob(40, 38, 12, 7, seed + 'h', 0.2)} fill="rgba(255,255,255,0.35)" />
  </G>
);

const pasta: Renderer = ({ color, accent, seed }) => {
  const r = rng(seed + 'm');
  const lines = Array.from({ length: 16 }, (_, i) => {
    const y = 22 + i * 3.6 + r() * 2;
    const x0 = 16 + r() * 10;
    const x1 = 84 - r() * 10;
    const amp = 3 + r() * 4;
    return `M ${f(x0)} ${f(y)} C ${f(x0 + 15)} ${f(y - amp)}, ${f(x1 - 25)} ${f(y + amp)}, ${f(x1)} ${f(y)}`;
  });
  return (
    <G>
      <Base color={shade(color, -0.05)} seed={seed} />
      {lines.map((d, i) => (
        <Path key={i} d={d} stroke={i % 2 ? color : accent} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      ))}
    </G>
  );
};

const flat: Renderer = ({ color, accent, seed, shape }) => {
  const grill = ['steak', 'fillet', 'patty', 'burger', 'drumstick'].includes(shape);
  const rx = shape === 'patty' || shape === 'burger' ? 36 : 44;
  const ry = shape === 'patty' || shape === 'burger' ? 34 : 30;
  return (
    <G>
      <Path d={blob(52, 54, rx, ry, seed + 's', 0.1, 9)} fill={shadowFill} />
      <Path d={blob(50, 50, rx, ry, seed, 0.1, 9)} fill={color} />
      <Path d={blob(50, 50, rx - 6, ry - 6, seed + 'i', 0.1, 9)} fill={shade(color, 0.08)} />
      {grill &&
        [-14, 0, 14].map((o) => <Path key={o} d={`M ${30 + o} 30 L ${58 + o} 72`} stroke={accent} strokeWidth={4} strokeLinecap="round" opacity={0.8} />)}
      {!grill && (
        <Path d={`M 26 50 C 40 44, 60 56, 74 48`} stroke={accent} strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.6} />
      )}
    </G>
  );
};

const fish: Renderer = ({ color, accent, seed }) => (
  <G>
    <Path d={blob(52, 54, 44, 26, seed + 's', 0.08, 9)} fill={shadowFill} />
    <Path d={blob(50, 50, 44, 26, seed, 0.08, 9)} fill={color} />
    {[-24, -12, 0, 12, 24].map((o) => (
      <Path key={o} d={`M ${50 + o - 4} 30 C ${50 + o + 4} 42, ${50 + o - 4} 58, ${50 + o + 3} 70`} stroke={accent} strokeWidth={2} fill="none" opacity={0.7} />
    ))}
    <Path d={blob(40, 40, 12, 5, seed + 'h', 0.2)} fill="rgba(255,255,255,0.3)" />
  </G>
);

const pieces: Renderer = ({ color, accent, seed, shape }) => {
  const r = rng(seed + 'c');
  const round = ['meatball', 'olives', 'kernels', 'date', 'mushrooms'].includes(shape);
  const pts = scatter(50, 50, 30, 28, shape === 'kernels' ? 22 : 9, seed + 'p', shape === 'kernels' ? 7 : 16);
  const s = shape === 'kernels' ? 6 : 13;
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) =>
        round ? (
          <G key={i}>
            <Circle cx={f(x)} cy={f(y)} r={s} fill={i % 2 ? color : shade(color, -0.08)} />
            <Circle cx={f(x - s / 3)} cy={f(y - s / 3)} r={s / 3} fill="rgba(255,255,255,0.3)" />
          </G>
        ) : shape === 'shrimp' ? (
          <Path key={i} d={`M ${f(x - 9)} ${f(y)} A 9 9 0 1 1 ${f(x + 6)} ${f(y + 6)}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" />
        ) : (
          <Rect
            key={i}
            x={f(x - s)}
            y={f(y - s * 0.85)}
            width={s * 2}
            height={s * 1.7}
            rx={4}
            fill={i % 2 ? color : shade(color, -0.07)}
            stroke={accent}
            strokeWidth={1.5}
            transform={`rotate(${(r() - 0.5) * 60} ${f(x)} ${f(y)})`}
          />
        ),
      )}
    </G>
  );
};

const crumbs: Renderer = ({ color, accent, seed, shape }) => {
  const sparse = ['nuts', 'seeds', 'popcorn'].includes(shape);
  const pts = scatter(50, 50, 34, 30, sparse ? 18 : 60, seed + 'p', sparse ? 9 : 0);
  const r = rng(seed + 'r');
  return (
    <G>
      {!sparse && <Base color={color} seed={seed} />}
      {sparse && <Path d={blob(50, 54, 38, 32, seed + 's', 0.2)} fill={shadowFill} />}
      {pts.map(([x, y], i) => (
        <Ellipse
          key={i}
          cx={f(x)}
          cy={f(y)}
          rx={sparse ? 7 : 2.6}
          ry={sparse ? 4.5 : 2}
          fill={i % 2 ? accent : sparse ? color : shade(color, -0.12)}
          transform={`rotate(${r() * 180} ${f(x)} ${f(y)})`}
        />
      ))}
    </G>
  );
};

function leaf(x: number, y: number, len: number, rot: number, fill: string, vein: string, key: string | number) {
  return (
    <G key={key} transform={`rotate(${rot} ${f(x)} ${f(y)})`}>
      <Path d={`M ${f(x - len)} ${f(y)} C ${f(x - len / 2)} ${f(y - len * 0.6)}, ${f(x + len / 2)} ${f(y - len * 0.6)}, ${f(x + len)} ${f(y)} C ${f(x + len / 2)} ${f(y + len * 0.6)}, ${f(x - len / 2)} ${f(y + len * 0.6)}, ${f(x - len)} ${f(y)} Z`} fill={fill} />
      <Path d={`M ${f(x - len * 0.8)} ${f(y)} L ${f(x + len * 0.8)} ${f(y)}`} stroke={vein} strokeWidth={1.4} />
    </G>
  );
}

const leaves: Renderer = ({ color, accent, seed }) => {
  const r = rng(seed + 'l');
  const pts = scatter(50, 50, 26, 24, 9, seed + 'p', 10);
  return (
    <G>
      <Path d={blob(50, 54, 40, 36, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) => leaf(x, y, 17 + r() * 6, r() * 180, i % 3 === 0 ? shade(color, 0.15) : i % 3 === 1 ? color : shade(color, -0.12), accent, i))}
    </G>
  );
};

const slices: Renderer = ({ color, accent, seed, shape }) => {
  const pts = scatter(50, 50, 24, 22, shape === 'coins' ? 9 : 5, seed + 'p', shape === 'coins' ? 13 : 22);
  const rad = shape === 'coins' ? 9 : 15;
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) => (
        <G key={i}>
          <Circle cx={f(x)} cy={f(y)} r={rad} fill={color} stroke={shade(color, -0.2)} strokeWidth={1.5} />
          {shape === 'rings' ? (
            <Circle cx={f(x)} cy={f(y)} r={rad * 0.6} fill="none" stroke={accent} strokeWidth={2} />
          ) : shape === 'coins' ? (
            <Circle cx={f(x)} cy={f(y)} r={rad * 0.35} fill={accent} />
          ) : (
            [0, 1, 2, 3].map((k) => <Ellipse key={k} cx={f(x + Math.cos(k * 1.57 + 0.6) * rad * 0.5)} cy={f(y + Math.sin(k * 1.57 + 0.6) * rad * 0.5)} rx={2.6} ry={1.6} fill={accent} />)
          )}
        </G>
      ))}
    </G>
  );
};

const florets: Renderer = ({ color, accent, seed }) => {
  const pts = scatter(50, 50, 26, 24, 6, seed + 'p', 16);
  const r = rng(seed + 'f');
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) => (
        <G key={i}>
          <Path d={`M ${f(x)} ${f(y)} L ${f(x + 3)} ${f(y + 12)}`} stroke={accent} strokeWidth={5} strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((k) => (
            <Circle key={k} cx={f(x + Math.cos(k * 1.25 + r()) * 6)} cy={f(y - 3 + Math.sin(k * 1.25) * 5)} r={6} fill={k % 2 ? color : shade(color, -0.12)} />
          ))}
        </G>
      ))}
    </G>
  );
};

const egg: Renderer = ({ color, accent, seed, shape }) => {
  if (shape === 'egg_fried' || shape === 'egg_white') {
    return (
      <G>
        <Path d={blob(51, 53, 42, 38, seed + 's', 0.22)} fill={shadowFill} />
        <Path d={blob(50, 50, 42, 38, seed, 0.22)} fill="#FBFAF5" />
        {shape === 'egg_fried' && <Circle cx={54} cy={46} r={15} fill={accent} />}
        {shape === 'egg_fried' && <Circle cx={50} cy={42} r={4} fill="rgba(255,255,255,0.5)" />}
      </G>
    );
  }
  // ovos cozidos cortados ao meio
  const pts: Pt[] = [
    [34, 40],
    [64, 44],
    [46, 66],
  ];
  return (
    <G>
      {pts.map(([x, y], i) => (
        <G key={i}>
          <Ellipse cx={x + 1.5} cy={y + 2} rx={17} ry={13} fill={shadowFill} />
          <Ellipse cx={x} cy={y} rx={17} ry={13} fill={color} />
          <Circle cx={x} cy={y} r={7} fill={accent} />
        </G>
      ))}
    </G>
  );
};

const scramble: Renderer = ({ color, accent, seed }) => {
  const pts = scatter(50, 50, 28, 26, 14, seed + 'p', 9);
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) => (
        <Path key={i} d={blob(x, y, 10, 8, seed + i, 0.35, 7)} fill={i % 3 ? color : accent} />
      ))}
    </G>
  );
};

const omelet: Renderer = ({ color, accent, seed }) => (
  <G>
    <Path d="M 12 56 C 12 26, 88 26, 88 56 Z" fill={shadowFill} transform="translate(2 3)" />
    <Path d="M 12 56 C 12 26, 88 26, 88 56 Z" fill={color} />
    <Path d="M 18 54 C 22 34, 78 34, 82 54" stroke={accent} strokeWidth={2} fill="none" opacity={0.6} />
    {scatter(50, 46, 24, 6, 6, seed).map(([x, y], i) => (
      <Circle key={i} cx={f(x)} cy={f(y)} r={2} fill="#4E9A3A" />
    ))}
  </G>
);

const bread: Renderer = ({ color, accent, shape }) => {
  if (shape === 'bread_roll' || shape === 'hotdog' || shape === 'sandwich' || shape === 'burger') {
    return (
      <G>
        <Ellipse cx={52} cy={54} rx={40} ry={27} fill={shadowFill} />
        <Ellipse cx={50} cy={50} rx={40} ry={27} fill={accent} />
        <Ellipse cx={50} cy={47} rx={35} ry={22} fill={color} />
        <Path d="M 26 46 C 40 38, 60 38, 74 46" stroke={shade(accent, -0.1)} strokeWidth={3} fill="none" strokeLinecap="round" />
        {shape === 'hotdog' && <Rect x={14} y={44} width={72} height={10} rx={5} fill="#B5452E" />}
        {shape === 'sandwich' && <Rect x={16} y={52} width={68} height={6} rx={3} fill="#7DB34A" />}
      </G>
    );
  }
  if (shape === 'cracker' || shape === 'bar') {
    return (
      <G>
        {[0, 1].map((i) => (
          <G key={i}>
            <Rect x={18 + i * 10} y={22 + i * 22} width={52} height={shape === 'bar' ? 24 : 36} rx={5} fill={shadowFill} transform="translate(2 2)" />
            <Rect x={18 + i * 10} y={22 + i * 22} width={52} height={shape === 'bar' ? 24 : 36} rx={5} fill={color} stroke={accent} strokeWidth={2} />
          </G>
        ))}
      </G>
    );
  }
  // fatia de pão
  return (
    <G>
      <Path d="M 22 84 L 22 40 C 22 18, 78 18, 78 40 L 78 84 Z" fill={shadowFill} transform="translate(2 3)" />
      <Path d="M 22 84 L 22 40 C 22 18, 78 18, 78 40 L 78 84 Z" fill={accent} />
      <Path d="M 28 80 L 28 42 C 28 26, 72 26, 72 42 L 72 80 Z" fill={color} />
    </G>
  );
};

const fruit: Renderer = ({ color, accent, seed, shape }) => {
  if (shape === 'banana') {
    return (
      <G>
        <Path d="M 14 30 C 26 74, 70 84, 88 56 C 70 70, 36 62, 24 28 Z" fill={shadowFill} transform="translate(2 3)" />
        <Path d="M 14 30 C 26 74, 70 84, 88 56 C 70 70, 36 62, 24 28 Z" fill={color} stroke={accent} strokeWidth={2} />
        <Path d="M 14 30 L 20 26" stroke="#5C4A2A" strokeWidth={4} strokeLinecap="round" />
      </G>
    );
  }
  if (shape === 'berries') {
    const pts = scatter(50, 50, 26, 24, 12, seed, 13);
    return (
      <G>
        {pts.map(([x, y], i) => (
          <G key={i}>
            <Circle cx={f(x)} cy={f(y)} r={8} fill={i % 2 ? color : shade(color, -0.12)} />
            <Circle cx={f(x - 2.5)} cy={f(y - 2.5)} r={2} fill="rgba(255,255,255,0.4)" />
          </G>
        ))}
      </G>
    );
  }
  if (shape === 'wedge') {
    return (
      <G>
        {[0, 1].map((i) => (
          <G key={i} transform={`rotate(${i * 25 - 10} 50 50)`}>
            <Path d={`M 14 ${48 + i * 12} A 36 30 0 0 0 86 ${48 + i * 12} Z`} fill={accent} />
            <Path d={`M 19 ${48 + i * 12} A 31 25 0 0 0 81 ${48 + i * 12} Z`} fill={color} />
          </G>
        ))}
      </G>
    );
  }
  // fruta redonda
  return (
    <G>
      <Circle cx={52} cy={54} r={36} fill={shadowFill} />
      <Circle cx={50} cy={50} r={36} fill={color} />
      <Circle cx={50} cy={50} r={36} fill="none" stroke={shade(color, -0.15)} strokeWidth={2} />
      <Ellipse cx={38} cy={36} rx={10} ry={6} fill="rgba(255,255,255,0.35)" />
      <Path d="M 50 14 L 53 6" stroke="#5C4A2A" strokeWidth={3} strokeLinecap="round" />
      <Path d="M 53 10 C 62 4, 70 8, 72 12 C 64 14, 58 14, 53 10 Z" fill={accent} />
    </G>
  );
};

const liquid: Renderer = ({ color, accent }) => (
  <G>
    <Circle cx={52} cy={54} r={42} fill={shadowFill} />
    <Circle cx={50} cy={50} r={42} fill="#FFFFFF" stroke="#D9DDD5" strokeWidth={3} />
    <Circle cx={50} cy={50} r={34} fill={color} />
    <Ellipse cx={40} cy={38} rx={12} ry={6} fill="rgba(255,255,255,0.35)" />
    <Circle cx={50} cy={50} r={34} fill="none" stroke={accent} strokeWidth={1.5} opacity={0.5} />
  </G>
);

const drizzle: Renderer = ({ color }) => (
  <G>
    <Path d="M 12 40 C 26 24, 40 60, 54 40 C 66 24, 78 56, 90 40" stroke={color} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85} />
    <Path d="M 18 64 C 32 50, 46 78, 62 62" stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.6} />
  </G>
);

const scoop: Renderer = ({ color, accent, seed }) => (
  <G>
    <Base color={color} seed={seed} wobble={0.08} rx={40} ry={38} />
    <Path d="M 34 44 C 42 34, 58 34, 66 44 C 58 52, 44 52, 44 44" stroke={accent} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.8} />
    <Path d={blob(38, 34, 10, 6, seed + 'h', 0.2)} fill="rgba(255,255,255,0.4)" />
  </G>
);

const cheese: Renderer = ({ color, accent }) => (
  <G>
    {[0, 1].map((i) => (
      <G key={i}>
        <Path d={`M ${16 + i * 14} ${30 + i * 18} L ${84 - i * 4} ${40 + i * 18} L ${30 + i * 14} ${66 + i * 14} Z`} fill={shadowFill} transform="translate(2 2)" />
        <Path d={`M ${16 + i * 14} ${30 + i * 18} L ${84 - i * 4} ${40 + i * 18} L ${30 + i * 14} ${66 + i * 14} Z`} fill={color} stroke={accent} strokeWidth={1.5} />
        <Circle cx={40 + i * 12} cy={44 + i * 18} r={3} fill={accent} opacity={0.6} />
      </G>
    ))}
  </G>
);

const disc: Renderer = ({ color, accent, seed, shape }) => (
  <G>
    <Circle cx={52} cy={54} r={40} fill={shadowFill} />
    <Circle cx={50} cy={50} r={40} fill={accent} />
    <Circle cx={50} cy={50} r={35} fill={color} />
    {shape === 'pizza' &&
      scatter(50, 50, 24, 24, 7, seed, 12).map(([x, y], i) => <Circle key={i} cx={f(x)} cy={f(y)} r={5} fill="#B5452E" />)}
    {shape !== 'pizza' && <Path d="M 22 50 C 34 40, 66 60, 78 50" stroke={shade(color, -0.1)} strokeWidth={2.5} fill="none" opacity={0.6} />}
  </G>
);

const sticks: Renderer = ({ color, accent, seed, shape }) => {
  const r = rng(seed + 'st');
  const n = shape === 'fries' ? 12 : shape === 'sausage' ? 3 : 7;
  const w = shape === 'fries' ? 7 : shape === 'sausage' ? 14 : 8;
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {Array.from({ length: n }, (_, i) => {
        const x = 22 + r() * 46;
        const y = 24 + r() * 50;
        const len = shape === 'sausage' ? 46 : 32 + r() * 16;
        return (
          <Rect
            key={i}
            x={f(x)}
            y={f(y)}
            width={f(len)}
            height={w}
            rx={w / 2}
            fill={i % 2 ? color : shade(color, -0.08)}
            stroke={accent}
            strokeWidth={1.2}
            transform={`rotate(${(r() - 0.5) * 120} ${f(x + len / 2)} ${f(y + w / 2)})`}
          />
        );
      })}
    </G>
  );
};

const sushi: Renderer = ({ color, accent }) => (
  <G>
    {[
      [30, 38],
      [64, 38],
      [47, 66],
    ].map(([x, y], i) => (
      <G key={i}>
        <Circle cx={x + 2} cy={y + 2} r={15} fill={shadowFill} />
        <Circle cx={x} cy={y} r={15} fill="#1F2A24" />
        <Circle cx={x} cy={y} r={12} fill="#FAFAF5" />
        <Circle cx={x} cy={y} r={6} fill={i % 2 ? color : accent} />
      </G>
    ))}
  </G>
);

const layered: Renderer = ({ color, accent }) => (
  <G>
    <Rect x={14} y={22} width={72} height={58} rx={6} fill={shadowFill} transform="translate(2 3)" />
    <Rect x={14} y={22} width={72} height={58} rx={6} fill={color} />
    {[34, 48, 62].map((y) => (
      <Path key={y} d={`M 16 ${y} C 36 ${y - 4}, 64 ${y + 4}, 84 ${y}`} stroke={accent} strokeWidth={4} fill="none" />
    ))}
  </G>
);

const medley: Renderer = ({ seed }) => {
  const palette = ['#E07A3F', '#5FA34A', '#F2C14E', '#C0392B', '#8E6C4A'];
  const pts = scatter(50, 50, 30, 28, 16, seed, 10);
  const r = rng(seed + 'md');
  return (
    <G>
      <Path d={blob(50, 54, 40, 34, seed + 's', 0.2)} fill={shadowFill} />
      {pts.map(([x, y], i) => (
        <Rect key={i} x={f(x - 5)} y={f(y - 5)} width={10} height={10} rx={2.5} fill={palette[i % palette.length]} transform={`rotate(${r() * 90} ${f(x)} ${f(y)})`} />
      ))}
    </G>
  );
};

const generic: Renderer = ({ color, accent, seed }) => {
  const pts = scatter(50, 50, 30, 26, 12, seed + 'p', 8);
  return (
    <G>
      <Base color={color} seed={seed} />
      {pts.map(([x, y], i) => (
        <Circle key={i} cx={f(x)} cy={f(y)} r={2.4} fill={accent} opacity={0.7} />
      ))}
    </G>
  );
};

const RENDERERS: Record<string, Renderer> = {
  grains,
  oats: grains,
  flakes: grains,
  beans,
  mash,
  sauce: mash,
  pasta,
  steak: flat,
  fillet: flat,
  patty: flat,
  drumstick: flat,
  bacon: sticks,
  fish,
  flakes_fish: crumbs,
  chunks: pieces,
  cubes: pieces,
  meatball: pieces,
  mushrooms: pieces,
  olives: pieces,
  date: pieces,
  kernels: pieces,
  shrimp: pieces,
  mince: crumbs,
  shredded: crumbs,
  shreds: crumbs,
  crumbs,
  nuts: crumbs,
  seeds: crumbs,
  popcorn: crumbs,
  powder: scoop,
  leaves,
  mixed_salad: leaves,
  slices,
  coins: slices,
  rings: slices,
  florets,
  egg,
  egg_fried: egg,
  egg_white: egg,
  scramble,
  omelet,
  bread_slice: bread,
  bread_roll: bread,
  sandwich: bread,
  hotdog: bread,
  burger: bread,
  cracker: bread,
  bar: bread,
  fruit_round: fruit,
  banana: fruit,
  berries: fruit,
  wedge: fruit,
  liquid,
  drizzle,
  scoop,
  cake: layered,
  lasagna: layered,
  cheese,
  disc,
  pizza: disc,
  fries: sticks,
  strips: sticks,
  sausage: sticks,
  sushi,
  medley,
  mixed: medley,
};

export function FoodPiece({ shape, color, accent, seed, size }: PieceProps & { size: number }) {
  const R = RENDERERS[shape] ?? generic;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <R shape={shape} color={color} accent={accent} seed={seed} />
    </Svg>
  );
}
