// このファイルは `npm run calibrate` で自動生成されます（手動調整も可）。
// center/scale: 選抜時点の評価値の平均と標準偏差 / bias: 全体到達率を目標に合わせる補正
import type { GateId } from './types';

export const CALIBRATION: Record<GateId | 'overseasSplit', { center: number; scale: number; bias: number }> = {
  g1: { center: 49.109, scale: 5.586, bias: 0.0198 },
  g2: { center: 60.391, scale: 6.033, bias: -2.3662 },
  elite: { center: 65.709, scale: 6.475, bias: -2.6966 },
  g3: { center: 73.322, scale: 5.516, bias: -1.5112 },
  g4: { center: 68.283, scale: 3.903, bias: -3.2193 },
  overseasSplit: { center: 68.268, scale: 4.05, bias: -1.3726 },
};
