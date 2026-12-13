// 大量キャリア自動シミュレーション（確率検証用）
import { CHOICES } from './choices';
import { IDEAL_HEIGHT } from './config';
import { acknowledgeStage, choose, createCareer, currentStep, finishMatch, runGate, spin, startMatch } from './engine';
import { mulberry32, normal, pick, type Rng } from './rng';
import { computeCareerScore, determineRank } from './score';
import type { Career, ChoiceId, Outcome, Position, Profile, RankId } from './types';

export type Policy = 'random' | 'strategic' | 'poor';

/** 「良い選択」の例（努力と選択の効果を検証するため） */
const STRATEGIC: Record<ChoiceId, string> = {
  childClub: 'club',
  juniorScout: 'ace',
  highFocus: 'team',
  path: 'college',
  lowPath: 'univ',
  proMove: 'ace',
};
/** 「悪い選択」の例 */
const POOR: Record<ChoiceId, string> = {
  childClub: 'street',
  juniorScout: 'trainer',
  highFocus: 'skill',
  path: 'pro',
  lowPath: 'club',
  proMove: 'money',
};

const POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export function randomProfile(rng: Rng): Profile {
  const position = pick(rng, POSITIONS);
  return {
    name: '自動選手',
    position,
    height: Math.round(Math.max(160, Math.min(230, normal(rng, IDEAL_HEIGHT[position], 7)))),
    hand: rng() < 0.12 ? 'left' : 'right',
    number: Math.floor(rng() * 100),
  };
}

export function simulateCareer(rng: Rng, policy: Policy = 'random', profile?: Profile): Career {
  const c = createCareer(profile ?? randomProfile(rng), rng);
  let guard = 0;
  while (!c.finished && guard++ < 100) {
    const step = currentStep(c);
    if (!step) break;
    if (step.kind === 'stage') acknowledgeStage(c, rng);
    else if (step.kind === 'spin') spin(c, rng);
    else if (step.kind === 'gate') runGate(c, rng);
    else if (step.kind === 'match') {
      const m = startMatch(c, rng);
      const play = m.clutch ? (policy === 'strategic' ? m.clutch.plays.reduce((x, y) => (y.p > x.p ? y : x)).id : pick(rng, m.clutch.plays).id) : undefined;
      finishMatch(c, rng, m, play);
    }
    else {
      const def = CHOICES[step.id];
      const opt =
        policy === 'strategic' ? STRATEGIC[step.id] : policy === 'poor' ? POOR[step.id] : pick(rng, def.options).id;
      choose(c, opt, rng);
    }
  }
  return c;
}

export interface SimReport {
  n: number;
  policy: Policy;
  outcomes: Record<Outcome, number>;
  ranks: Partial<Record<RankId, number>>;
  gatePass: { g1: number; g2: number; g3: number; g4: number; comeback: number };
  /** 初期潜在能力の4分位ごとのNBA到達率 */
  byPotential: { label: string; n: number; nba: number; pro: number }[];
  /** 選抜到達者の平均個人確率 */
  avgGateProb: { g4: number; g4Top10: number; g4Bottom10: number };
  avgSpins: number;
  avgScore: Record<Outcome, number>;
  maxScore: number;
  hof: number;
  mvpPlayers: number;
}

const OUTCOMES: Outcome[] = ['nba', 'overseas', 'domestic', 'elite', 'general', 'other'];

export function emptyReport(policy: Policy): SimReport {
  return {
    n: 0,
    policy,
    outcomes: { nba: 0, overseas: 0, domestic: 0, elite: 0, general: 0, other: 0 },
    ranks: {},
    gatePass: { g1: 0, g2: 0, g3: 0, g4: 0, comeback: 0 },
    byPotential: [
      { label: '潜在能力 〜45', n: 0, nba: 0, pro: 0 },
      { label: '潜在能力 46〜56', n: 0, nba: 0, pro: 0 },
      { label: '潜在能力 57〜66', n: 0, nba: 0, pro: 0 },
      { label: '潜在能力 67〜', n: 0, nba: 0, pro: 0 },
    ],
    avgGateProb: { g4: 0, g4Top10: 0, g4Bottom10: 0 },
    avgSpins: 0,
    avgScore: { nba: 0, overseas: 0, domestic: 0, elite: 0, general: 0, other: 0 },
    maxScore: 0,
    hof: 0,
    mvpPlayers: 0,
  };
}

interface Acc {
  report: SimReport;
  g4probs: number[];
  spins: number;
  scoreSum: Record<Outcome, number>;
}

export function createAccumulator(policy: Policy): Acc {
  return {
    report: emptyReport(policy),
    g4probs: [],
    spins: 0,
    scoreSum: { nba: 0, overseas: 0, domestic: 0, elite: 0, general: 0, other: 0 },
  };
}

export function accumulate(acc: Acc, c: Career) {
  const r = acc.report;
  r.n++;
  const o = c.outcome ?? 'other';
  r.outcomes[o]++;
  const score = computeCareerScore(c);
  const rank = determineRank(c, score);
  r.ranks[rank] = (r.ranks[rank] ?? 0) + 1;
  acc.scoreSum[o] += score;
  r.maxScore = Math.max(r.maxScore, score);
  if (c.track.g1) r.gatePass.g1++;
  if (c.track.g2) r.gatePass.g2++;
  if (c.track.g2 && !c.track.g1) r.gatePass.comeback++;
  if (c.track.g3) r.gatePass.g3++;
  if (c.track.g4) r.gatePass.g4++;
  if (c.gateProbs.g4 !== undefined) acc.g4probs.push(c.gateProbs.g4);
  if (c.awards.hof) r.hof++;
  if (c.awards.mvp > 0) r.mvpPlayers++;
  acc.spins += c.spins;
  const p = c.initialPotential;
  const bucket = p <= 45 ? 0 : p <= 56 ? 1 : p <= 66 ? 2 : 3;
  r.byPotential[bucket].n++;
  if (o === 'nba') r.byPotential[bucket].nba++;
  if (o === 'nba' || o === 'overseas' || o === 'domestic') r.byPotential[bucket].pro++;
}

export function finalizeReport(acc: Acc): SimReport {
  const r = acc.report;
  r.avgSpins = acc.spins / Math.max(1, r.n);
  for (const o of OUTCOMES) r.avgScore[o] = r.outcomes[o] ? acc.scoreSum[o] / r.outcomes[o] : 0;
  const ps = [...acc.g4probs].sort((a, b) => a - b);
  if (ps.length) {
    r.avgGateProb.g4 = ps.reduce((s, v) => s + v, 0) / ps.length;
    const k = Math.max(1, Math.floor(ps.length / 10));
    r.avgGateProb.g4Bottom10 = ps.slice(0, k).reduce((s, v) => s + v, 0) / k;
    r.avgGateProb.g4Top10 = ps.slice(-k).reduce((s, v) => s + v, 0) / k;
  }
  return r;
}

/** 同期的にまとめて実行（CLI用） */
export function runSimulation(n: number, seed = 20261213, policy: Policy = 'random'): SimReport {
  const rng = mulberry32(seed);
  const acc = createAccumulator(policy);
  for (let i = 0; i < n; i++) accumulate(acc, simulateCareer(rng, policy));
  return finalizeReport(acc);
}

/** ブラウザ用：少しずつ実行して進捗を返す */
export async function runSimulationAsync(
  n: number,
  policy: Policy,
  onProgress: (done: number) => void,
  seed = Date.now() % 1e9,
): Promise<SimReport> {
  const rng = mulberry32(seed);
  const acc = createAccumulator(policy);
  const chunk = 2000;
  for (let i = 0; i < n; i += chunk) {
    const end = Math.min(n, i + chunk);
    for (let j = i; j < end; j++) accumulate(acc, simulateCareer(rng, policy));
    onProgress(end);
    await new Promise((r) => setTimeout(r, 0));
  }
  return finalizeReport(acc);
}
