// このファイルは `npm run calibrate` で自動生成されます（手動調整も可）。
// center/scale: 選抜時点の評価値の平均と標準偏差 / bias: 全体到達率を目標に合わせる補正
import type { GateId } from './types';

export const CALIBRATION: Record<GateId | 'overseasSplit', { center: number; scale: number; bias: number }> = {
  g1: { center: 50.417, scale: 5.559, bias: 0.0149 },
  g2: { center: 62.259, scale: 5.826, bias: -2.359 },
  elite: { center: 68.288, scale: 6.22, bias: -2.6942 },
  g3: { center: 75.259, scale: 5.152, bias: -1.5045 },
  g4: { center: 69.736, scale: 3.462, bias: -3.1516 },
  overseasSplit: { center: 69.952, scale: 3.674, bias: -1.3949 },
};
