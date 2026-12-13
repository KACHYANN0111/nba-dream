// このファイルは `npm run calibrate` で自動生成されます（手動調整も可）。
// center/scale: 選抜時点の評価値の平均と標準偏差 / bias: 全体到達率を目標に合わせる補正
import type { GateId } from './types';

export const CALIBRATION: Record<GateId | 'overseasSplit', { center: number; scale: number; bias: number }> = {
  g1: { center: 45.385, scale: 4.892, bias: 0.0298 },
  g2: { center: 54.974, scale: 5.194, bias: -2.3474 },
  elite: { center: 58.932, scale: 5.669, bias: -2.6758 },
  g3: { center: 66.631, scale: 4.904, bias: -1.501 },
  g4: { center: 64.596, scale: 3.627, bias: -3.2438 },
  overseasSplit: { center: 64.348, scale: 3.906, bias: -1.4256 },
};
