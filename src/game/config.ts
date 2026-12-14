// =====================================================================
//  NBA DREAM ― バランス設定ファイル
//  確率・成長量・スロットの重みはすべてここで調整できます。
//  ・GLOBAL_TARGETS   : ゲーム全体の目標到達率（新規キャリア開始時を母数）
//  ・SELECTION        : 個人の選抜確率を決める要素の重み・傾き・上下限
//  ・calibration.ts   : SELECTION を GLOBAL_TARGETS に合わせる補正値
//                       （npm run calibrate で自動生成）
//  ※これはゲーム用の設計確率であり、実際のNBA選手の統計ではありません。
// =====================================================================
import type { GateId, IconId, Position, StageId, StatKey } from './types';

/** ゲーム全体の目標到達率（各結果は重複しない） */
export const GLOBAL_TARGETS = {
  nba: 0.003, // NBA選手
  overseas: 0.007, // 海外プロ選手
  domestic: 0.02, // 国内プロ選手
  elite: 0.12, // 大学・強豪チームで活躍
  general: 0.35, // 高校・大学で一般的に活躍
  other: 0.5, // プロになれず引退
} as const;

/**
 * 各選抜の「累積」通過率の目標（全プレイヤー比）。
 * 標準設計: 50% × 20% × 30% × 10% = 0.3%
 */
export const GATE_TARGETS: Record<GateId | 'overseasSplit', number> = {
  g1: 0.5, // 強豪高校への選抜（全体の50%）
  g2: 0.1, // 大学・海外への次段階選抜（50%×20% = 10%）
  elite: 0.05, // 選抜漏れ組から大学・強豪で活躍（12% − 7%）
  g3: 0.03, // プロ候補への選抜（10%×30% = 3%）
  g4: 0.003, // プロ候補からNBA入り（3%×10% = 0.3%）
  overseasSplit: 0.007, // NBA以外のプロ候補のうち海外プロ（0.7%）
};

export interface GateWeights {
  ovr: number; // ポジション別総合力
  pot: number; // 潜在能力
  tour: number; // 大会成績
  scout: number; // スカウト評価
  practice: number; // 練習実績
  height: number; // ポジションへの身長適性
}

export interface GateSetting {
  weights: GateWeights;
  slope: number; // 能力差がどれだけ確率に効くか（大きいほど実力主義）
  minP: number; // 個人確率の下限（大逆転の余地）
  maxP: number; // 個人確率の上限（必ず通過はしない）
}

/** 個人の選抜確率パラメータ（B方式：成長・実績連動型） */
export const SELECTION: Record<GateId | 'overseasSplit', GateSetting> = {
  g1: {
    weights: { ovr: 0.35, pot: 0.12, tour: 0.23, scout: 0.12, practice: 0.13, height: 0.05 },
    slope: 1.3,
    minP: 0.05,
    maxP: 0.97,
  },
  g2: {
    weights: { ovr: 0.37, pot: 0.1, tour: 0.22, scout: 0.16, practice: 0.1, height: 0.05 },
    slope: 1.4,
    minP: 0.006,
    maxP: 0.85,
  },
  elite: {
    weights: { ovr: 0.4, pot: 0.15, tour: 0.3, scout: 0.1, practice: 0.05, height: 0 },
    slope: 1.5,
    minP: 0.01,
    maxP: 0.8,
  },
  g3: {
    weights: { ovr: 0.42, pot: 0.1, tour: 0.18, scout: 0.2, practice: 0.05, height: 0.05 },
    slope: 1.5,
    minP: 0.03,
    maxP: 0.9,
  },
  g4: {
    weights: { ovr: 0.47, pot: 0.1, tour: 0.12, scout: 0.21, practice: 0.03, height: 0.07 },
    slope: 1.6,
    minP: 0.006,
    maxP: 0.6,
  },
  overseasSplit: {
    weights: { ovr: 0.5, pot: 0.1, tour: 0.1, scout: 0.25, practice: 0, height: 0.05 },
    slope: 1.0,
    minP: 0.03,
    maxP: 0.9,
  },
};

/** 中学で選抜漏れした選手が高校3年で再挑戦するときの補正（z値） */
export const COMEBACK_PENALTY = -2.3;

/** 進路ごとの補正 */
export const PATH_EFFECTS = {
  college: { growth: 1.15, g3: 0.0, g4: 0.45, overseas: -0.6 },
  overseas: { growth: 1.05, g3: 0.15, g4: 0.15, overseas: 1.4 },
  pro: { growth: 0.9, g3: 0.45, g4: -0.35, overseas: -0.9 },
} as const;

export const LOW_PATH_EFFECTS = {
  univ: { growth: 1.05, elite: 0.35 },
  club: { growth: 0.85, elite: -0.35 },
} as const;

// ---------------- スロット ----------------

/** ステージごとのアイコン出現の重み */
export const SLOT_WEIGHTS: Record<StageId, Record<IconId, number>> = {
  child: { BALL: 24, SHOES: 20, TRAINING: 24, TROPHY: 13, SCOUT: 7, CONTRACT: 0, DRAFT: 0, CROWN: 2 },
  junior: { BALL: 21, SHOES: 19, TRAINING: 21, TROPHY: 15, SCOUT: 11, CONTRACT: 0, DRAFT: 0, CROWN: 3 },
  high: { BALL: 19, SHOES: 17, TRAINING: 19, TROPHY: 16, SCOUT: 14, CONTRACT: 2, DRAFT: 1, CROWN: 3 },
  lowPath: { BALL: 20, SHOES: 18, TRAINING: 22, TROPHY: 17, SCOUT: 10, CONTRACT: 3, DRAFT: 0, CROWN: 2 },
  path: { BALL: 17, SHOES: 15, TRAINING: 17, TROPHY: 16, SCOUT: 16, CONTRACT: 9, DRAFT: 2, CROWN: 3 },
  pro: { BALL: 16, SHOES: 13, TRAINING: 15, TROPHY: 19, SCOUT: 6, CONTRACT: 14, DRAFT: 0, CROWN: 6 },
};

/** 同じアイコンの個数による効果倍率（1個あたりの効果 × 個数 × 倍率） */
export const COMBO_MULT = { 1: 1, 2: 1.35, 3: 2.3 } as const;

/** アイコン1個あたりの効果量 */
export const ICON_UNIT = {
  BALL: { shooting: 3.0, dribbling: 1.3 },
  SHOES: { speed: 2.6, jump: 2.6 },
  TRAINING: { stamina: 1.8, randomStat: 2.1, practice: 8 },
  TROPHY: { tournament: 9, iq: 1.3 },
  SCOUT: { scout: 9 },
  CONTRACT: { scout: 4, practice: 3 },
  DRAFT: { scout: 7, potential: 1.0 },
  CROWN: { potential: 1.6, all: 1.1, tournament: 4, scout: 4 },
} as const;

// ---------------- 成長 ----------------

/** 1年ごとの自然成長量（年齢別） */
export function ageGrowth(age: number): number {
  if (age <= 12) return 3.4;
  if (age <= 15) return 4.0;
  if (age <= 18) return 3.4;
  if (age <= 22) return 2.4;
  if (age <= 26) return 0.5;
  if (age <= 30) return 0.0;
  if (age <= 33) return -1.0;
  return -2.0;
}

/** 成長タイプ：出現率・成長期が来る年齢の範囲・衰え始めのずれ（年） */
export const GROWTH_TYPES = {
  early: { rate: 0.3, from: 11, to: 13, declineShift: -1 },
  normal: { rate: 0.45, from: 13, to: 16, declineShift: 0 },
  late: { rate: 0.25, from: 16, to: 20, declineShift: 1 },
} as const;
/** 成長期の範囲内で毎年成長期が来る確率（範囲の最終年までに来なければ必ず来る） */
export const SPURT_CHANCE = 0.45;
/** 成長期の年の自然成長倍率 */
export const SPURT_MULT = 1.5;
/** 成長期ラッシュ：成長期に入ったあと、次の年も続く確率 */
export const RUSH_CONTINUE = 0.5;
/** ラッシュが続くのは何歳まで */
export const RUSH_MAX_AGE = 21;
/** 成長期以外の年（21歳まで）の自然成長倍率 */
export const NON_SPURT_MULT = 0.66;

/** 新ステージ開始時の実績の持ち越し率（直近の活躍を重視） */
export const CARRY_OVER = { tournament: 0.6, scout: 0.7, practice: 0.75 };

/** ポジションごとの能力評価の重み */
export const POSITION_WEIGHTS: Record<Position, Record<Exclude<StatKey, 'potential'>, number>> = {
  PG: { shooting: 0.2, dribbling: 0.25, speed: 0.2, jump: 0.05, defense: 0.1, stamina: 0.05, iq: 0.15 },
  SG: { shooting: 0.3, dribbling: 0.15, speed: 0.15, jump: 0.1, defense: 0.1, stamina: 0.05, iq: 0.15 },
  SF: { shooting: 0.2, dribbling: 0.1, speed: 0.15, jump: 0.15, defense: 0.15, stamina: 0.1, iq: 0.15 },
  PF: { shooting: 0.1, dribbling: 0.05, speed: 0.1, jump: 0.25, defense: 0.25, stamina: 0.1, iq: 0.15 },
  C: { shooting: 0.05, dribbling: 0.05, speed: 0.05, jump: 0.3, defense: 0.3, stamina: 0.1, iq: 0.15 },
};

/** ポジションの理想身長（cm） */
export const IDEAL_HEIGHT: Record<Position, number> = { PG: 188, SG: 195, SF: 201, PF: 206, C: 212 };

// ---------------- プロ ----------------

export const PRO_PHASES = [
  { phase: 'rookie', seasons: 2, theme: 'ルーキー期' },
  { phase: 'growth', seasons: 3, theme: '成長期' },
  { phase: 'prime', seasons: 4, theme: '全盛期' },
  { phase: 'veteran', seasons: 3, theme: 'ベテラン期' },
] as const;

export const LEAGUE_GAMES = { nba: 82, overseas: 34, domestic: 60, amateur: 25 } as const;

/** プロのリーグ水準（総合力がこれを上回るほど活躍） */
export const LEAGUE_LEVEL = { nba: 84, overseas: 78, domestic: 74 } as const;

/** NBAの個人賞の基準（総合力） */
export const NBA_AWARDS = {
  allStarCenter: 91.5,
  allStarSpread: 1.4,
  mvpMin: 92,
  mvpCenter: 96.5,
  mvpSpread: 1.2,
  mvpMax: 0.5,
  titleBase: 0.03,
};
