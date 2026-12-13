// キャリア合計ポイントと最終ランク（バランス調整はこのファイルで）
import type { Career, RankId } from './types';

export const SCORE_WEIGHTS = {
  points: 0.03,
  rebounds: 0.04,
  assists: 0.05,
  steals: 0.15,
  blocks: 0.15,
  nbaSeason: 60,
  nbaGame: 0.8,
  proSeason: 25,
  title: 400,
  mvp: 900,
  finalsMvp: 350,
  allStar: 150,
  scoringTitle: 250,
  proTitle: 120,
  honor: 40,
  hof: 1500,
  draftTop: 500, // 1位指名のボーナス（順位が下がるほど減少）
  outcomeBase: { nba: 1500, overseas: 700, domestic: 450, elite: 250, general: 100, other: 0 },
} as const;

/** キャリア合計ポイント（独立した関数・後から調整可能） */
export function computeCareerScore(c: Career, includeHof = true): number {
  const w = SCORE_WEIGHTS;
  const t = c.totals;
  const a = c.awards;
  let s = 0;
  s += t.points * w.points + t.rebounds * w.rebounds + t.assists * w.assists;
  s += t.steals * w.steals + t.blocks * w.blocks;
  s += t.nbaSeasons * w.nbaSeason + t.nbaGames * w.nbaGame;
  s += (t.proSeasons - t.nbaSeasons) * w.proSeason;
  s += a.titles * w.title + a.mvp * w.mvp + a.finalsMvp * w.finalsMvp;
  s += a.allStar * w.allStar + a.scoringTitles * w.scoringTitle;
  s += a.proTitles * w.proTitle + a.honors.length * w.honor;
  if (includeHof && a.hof) s += w.hof;
  if (c.draft) s += Math.max(0, w.draftTop * (1 - (c.draft.pick - 1) / 60));
  if (c.outcome) s += w.outcomeBase[c.outcome];
  return Math.round(s);
}

/** 殿堂入り判定 */
export function checkHallOfFame(c: Career): boolean {
  if (c.outcome !== 'nba') return false;
  const a = c.awards;
  const base = computeCareerScore(c, false);
  if (a.mvp >= 2) return true;
  if (a.mvp >= 1 && a.allStar >= 5) return true;
  if (a.titles >= 3 && a.allStar >= 4) return true;
  if (a.allStar >= 10) return true;
  return base >= 10500;
}

export const RANK_THRESHOLDS = {
  legend: 7900,
  superstar: 6800,
  star: 5800,
};

/** 最終ランク判定 */
export function determineRank(c: Career, score: number): RankId {
  const a = c.awards;
  switch (c.outcome) {
    case 'nba':
      if (a.hof) return 'HALL_OF_FAME';
      if (score >= RANK_THRESHOLDS.legend || a.mvp >= 1) return 'NBA_LEGEND';
      if (score >= RANK_THRESHOLDS.superstar || a.allStar >= 5) return 'NBA_SUPERSTAR';
      if (score >= RANK_THRESHOLDS.star || a.allStar >= 2) return 'NBA_STAR';
      return 'NBA_PLAYER';
    case 'overseas':
      return 'INTERNATIONAL_STAR';
    case 'domestic':
      return 'PROFESSIONAL_PLAYER';
    case 'elite':
      return 'COLLEGE_LEGEND';
    case 'general':
      return 'STUDENT_STANDOUT';
    default:
      return 'CAREER_ENDED';
  }
}
