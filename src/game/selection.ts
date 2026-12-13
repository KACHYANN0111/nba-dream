// 個人の選抜確率（B方式：成長・実績連動型）
import { CALIBRATION } from './calibration';
import { COMEBACK_PENALTY, IDEAL_HEIGHT, POSITION_WEIGHTS, SELECTION } from './config';
import { clamp } from './rng';
import type { Career, GateId } from './types';

export type SelectionKey = GateId | 'overseasSplit';

/** ポジション別の総合力（0-100） */
export function overall(c: Career): number {
  const w = POSITION_WEIGHTS[c.profile.position];
  const s = c.stats;
  return (
    s.shooting * w.shooting +
    s.dribbling * w.dribbling +
    s.speed * w.speed +
    s.jump * w.jump +
    s.defense * w.defense +
    s.stamina * w.stamina +
    s.iq * w.iq
  );
}

export function heightFit(c: Career): number {
  const diff = Math.abs(c.profile.height - IDEAL_HEIGHT[c.profile.position]);
  return clamp(100 - diff * 4, 0, 100);
}

export interface Breakdown {
  label: string;
  value: number; // 0-100
}

export function gateBreakdown(c: Career): Breakdown[] {
  return [
    { label: '総合力', value: overall(c) },
    { label: '潜在能力', value: c.stats.potential },
    { label: '大会成績', value: c.tournament },
    { label: 'スカウト評価', value: c.scout },
    { label: '練習実績', value: c.practice },
    { label: '身長適性', value: heightFit(c) },
  ];
}

/** 能力・実績の重み付き評価値 */
export function rawScore(c: Career, key: SelectionKey): number {
  const w = SELECTION[key].weights;
  return (
    overall(c) * w.ovr +
    c.stats.potential * w.pot +
    c.tournament * w.tour +
    c.scout * w.scout +
    c.practice * w.practice +
    heightFit(c) * w.height
  );
}

/** 進路・選択による補正（z値） */
export function modifiers(c: Career, key: SelectionKey): number {
  switch (key) {
    case 'g2':
      return c.track.g1 ? 0 : COMEBACK_PENALTY;
    case 'g3':
      return c.mods.g3;
    case 'g4':
      return c.mods.g4;
    case 'overseasSplit':
      return c.mods.overseas;
    case 'elite':
      return c.mods.elite;
    default:
      return 0;
  }
}

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function probabilityFromZ(key: SelectionKey, z: number, bias = CALIBRATION[key].bias): number {
  const s = SELECTION[key];
  return clamp(sigmoid(bias + s.slope * z), s.minP, s.maxP);
}

type Probe = (key: SelectionKey, raw: number, mod: number) => void;
let probe: Probe | null = null;
/** キャリブレーション用フック */
export function setProbe(p: Probe | null) {
  probe = p;
}

/** 個人の選抜確率 */
export function selectionProbability(c: Career, key: SelectionKey): number {
  const raw = rawScore(c, key);
  const mod = modifiers(c, key);
  if (probe) probe(key, raw, mod);
  const cal = CALIBRATION[key];
  const z = (raw - cal.center) / cal.scale + mod;
  return probabilityFromZ(key, z);
}

/** 確率を「評価ランク」に変換（不公平感をなくすための可視化用） */
export function gradeOf(p: number, key: SelectionKey): { grade: string; note: string } {
  const max = SELECTION[key].maxP;
  const r = p / max;
  if (r >= 0.75) return { grade: 'S', note: '非常に有力' };
  if (r >= 0.5) return { grade: 'A', note: '有力' };
  if (r >= 0.3) return { grade: 'B', note: '可能性あり' };
  if (r >= 0.12) return { grade: 'C', note: '厳しい戦い' };
  if (r >= 0.04) return { grade: 'D', note: 'かなり厳しい' };
  return { grade: 'E', note: '奇跡が必要' };
}
