// 選抜確率のキャリブレーション：GATE_TARGETS（全体到達率）に合うよう center/scale/bias を算出
// 実行: npm run calibrate [-- 件数]
import { writeFileSync } from 'node:fs';
import { CALIBRATION } from '../src/game/calibration';
import { GATE_TARGETS } from '../src/game/config';
import { mulberry32 } from '../src/game/rng';
import { probabilityFromZ, setProbe, type SelectionKey } from '../src/game/selection';
import { simulateCareer } from '../src/game/simulate';

const N = Number(process.argv[2] ?? 200000);
const ORDER: SelectionKey[] = ['g1', 'g2', 'elite', 'g3', 'g4', 'overseasSplit'];

for (const key of ORDER) {
  const samples: { raw: number; mod: number }[] = [];
  setProbe((k, raw, mod) => {
    if (k === key) samples.push({ raw, mod });
  });
  const rng = mulberry32(12345 + ORDER.indexOf(key));
  for (let i = 0; i < N; i++) simulateCareer(rng, 'random');
  setProbe(null);
  // 選抜の段階で同じ選手が複数回評価されることはない
  const mean = samples.reduce((s, v) => s + v.raw, 0) / samples.length;
  const sd = Math.sqrt(samples.reduce((s, v) => s + (v.raw - mean) ** 2, 0) / samples.length) || 1;
  const target = GATE_TARGETS[key];
  const expected = (b: number) =>
    samples.reduce((s, v) => s + probabilityFromZ(key, (v.raw - mean) / sd + v.mod, b), 0) / N;
  let lo = -15;
  let hi = 10;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (expected(mid) < target) lo = mid;
    else hi = mid;
  }
  const bias = (lo + hi) / 2;
  CALIBRATION[key] = { center: +mean.toFixed(3), scale: +sd.toFixed(3), bias: +bias.toFixed(4) };
  console.log(
    `${key.padEnd(14)} 到達 ${((samples.length / N) * 100).toFixed(2)}%  平均 ${mean.toFixed(1)} SD ${sd.toFixed(1)}  bias ${bias.toFixed(3)}  期待通過 ${(expected(bias) * 100).toFixed(3)}%（目標 ${(target * 100).toFixed(3)}%）`,
  );
}

const body = Object.entries(CALIBRATION)
  .map(([k, v]) => `  ${k}: { center: ${v.center}, scale: ${v.scale}, bias: ${v.bias} },`)
  .join('\n');
writeFileSync(
  new URL('../src/game/calibration.ts', import.meta.url),
  `// このファイルは \`npm run calibrate\` で自動生成されます（手動調整も可）。
// center/scale: 選抜時点の評価値の平均と標準偏差 / bias: 全体到達率を目標に合わせる補正
import type { GateId } from './types';

export const CALIBRATION: Record<GateId | 'overseasSplit', { center: number; scale: number; bias: number }> = {
${body}
};
`,
);
console.log('src/game/calibration.ts を更新しました');
