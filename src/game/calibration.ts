// このファイルは `npm run calibrate` で自動生成されます（手動調整も可）。
// center/scale: 選抜時点の評価値の平均と標準偏差 / bias: 全体到達率を目標に合わせる補正
import type { GateId } from './types';

export const CALIBRATION: Record<GateId | 'overseasSplit', { center: number; scale: number; bias: number }> = {
  g1: { center: 45.537, scale: 4.754, bias: 0.0285 },
  g2: { center: 55.244, scale: 5.097, bias: -2.3533 },
  elite: { center: 59.691, scale: 5.564, bias: -2.6703 },
  g3: { center: 67.127, scale: 4.837, bias: -1.4588 },
  g4: { center: 65.046, scale: 3.402, bias: -3.2524 },
  overseasSplit: { center: 64.852, scale: 3.847, bias: -1.4521 },
};
