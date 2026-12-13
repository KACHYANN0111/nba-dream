// localStorage への保存（設定・プレイ記録）
import { RANK_ORDER } from './labels';
import { computeCareerScore, determineRank } from './score';
import type { Awards, Career, Hand, Outcome, Position, RankId, Totals } from './types';

const KEY_RECORDS = 'nbadream.records.v1';
const KEY_SETTINGS = 'nbadream.settings.v1';

export interface Settings {
  volume: number;
  muted: boolean;
  fast: boolean;
}

export const DEFAULT_SETTINGS: Settings = { volume: 0.7, muted: false, fast: false };

export interface CareerRecord {
  id: string;
  date: string;
  name: string;
  position: Position;
  height: number;
  hand: Hand;
  number: number;
  team: string;
  teamHistory: string[];
  draft: { round: number; pick: number } | null;
  outcome: Outcome;
  rank: RankId;
  score: number;
  retireAge: number;
  careerYears: number;
  totals: Totals;
  awards: Awards;
  salary: number;
  gateProbs: Career['gateProbs'];
}

export interface RecordsData {
  history: CareerRecord[];
  plays: number;
  bestScore: number;
  bestRank: RankId | null;
  draftCount: number;
  mvpTotal: number;
  mvpCareers: number;
  hofCount: number;
  nbaCount: number;
  proCount: number;
  rankCounts: Partial<Record<RankId, number>>;
}

const EMPTY: RecordsData = {
  history: [],
  plays: 0,
  bestScore: 0,
  bestRank: null,
  draftCount: 0,
  mvpTotal: 0,
  mvpCareers: 0,
  hofCount: 0,
  nbaCount: 0,
  proCount: 0,
  rankCounts: {},
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): Settings {
  return read(KEY_SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(s: Settings) {
  write(KEY_SETTINGS, s);
}

export function loadRecords(): RecordsData {
  return read(KEY_RECORDS, EMPTY);
}

export function clearRecords() {
  try {
    localStorage.removeItem(KEY_RECORDS);
  } catch {
    /* 何もしない */
  }
}

/** キャリアから記録データを作る */
export function buildRecord(c: Career): CareerRecord {
  const score = computeCareerScore(c);
  return {
    id: c.id,
    date: new Date().toISOString(),
    name: c.profile.name,
    position: c.profile.position,
    height: c.profile.height,
    hand: c.profile.hand,
    number: c.profile.number,
    team: c.team,
    teamHistory: c.teamHistory,
    draft: c.draft,
    outcome: c.outcome ?? 'other',
    rank: determineRank(c, score),
    score,
    retireAge: c.age,
    careerYears: c.age - 10,
    totals: c.totals,
    awards: c.awards,
    salary: c.salary,
    gateProbs: c.gateProbs,
  };
}

/** 記録を保存（同じIDは二重保存しない）。保存できなかった場合は false */
export function saveRecord(r: CareerRecord): { data: RecordsData; ok: boolean; isBest: boolean } {
  const d = loadRecords();
  if (d.history.some((h) => h.id === r.id)) return { data: d, ok: true, isBest: false };
  const isBest = r.score > d.bestScore;
  d.history = [r, ...d.history].slice(0, 60);
  d.plays += 1;
  d.bestScore = Math.max(d.bestScore, r.score);
  if (!d.bestRank || RANK_ORDER.indexOf(r.rank) < RANK_ORDER.indexOf(d.bestRank)) d.bestRank = r.rank;
  if (r.draft) d.draftCount += 1;
  d.mvpTotal += r.awards.mvp;
  if (r.awards.mvp > 0) d.mvpCareers += 1;
  if (r.awards.hof) d.hofCount += 1;
  if (r.outcome === 'nba') d.nbaCount += 1;
  if (r.outcome === 'nba' || r.outcome === 'overseas' || r.outcome === 'domestic') d.proCount += 1;
  d.rankCounts[r.rank] = (d.rankCounts[r.rank] ?? 0) + 1;
  const ok = write(KEY_RECORDS, d);
  return { data: d, ok, isBest };
}
