// =====================================================================
//  キャリア進行エンジン（UIと自動シミュレーションで共通）
//  すべての関数は Career を直接更新します。UIでは複製してから渡します。
// =====================================================================
import {
  ageGrowth,
  GROWTH_TYPES,
  SPURT_CHANCE,
  SPURT_MULT,
  RUSH_CONTINUE,
  RUSH_MAX_AGE,
  NON_SPURT_MULT,
  CARRY_OVER,
  COMBO_MULT,
  ICON_UNIT,
  LEAGUE_GAMES,
  LEAGUE_LEVEL,
  NBA_AWARDS,
  LOW_PATH_EFFECTS,
  PATH_EFFECTS,
  PRO_PHASES,
  SELECTION,
  SLOT_WEIGHTS,
} from './config';
import { AMATEUR_TITLES, EVENT_LIBRARY, fillTemplate, STAGE_CONTEXT, TEAMS } from './events';
import { GATE_LABELS, STAT_SHORT } from './labels';
import { clamp, normal, pick, rand, randInt, type Rng, weighted } from './rng';
import { checkHallOfFame } from './score';
import { overall, selectionProbability } from './selection';
import type {
  Career,
  ChoiceId,
  ChoiceResult,
  ComboKind,
  GateId,
  GateResult,
  GrowthType,
  MatchId,
  MatchPlay,
  MatchResult,
  MatchSetup,
  PlayId,
  IconId,
  League,
  Profile,
  Rarity,
  ReelEffect,
  SpinResult,
  StageId,
  Stats,
  StatKey,
  Step,
} from './types';

export const ICONS: IconId[] = ['BALL', 'SHOES', 'TRAINING', 'TROPHY', 'SCOUT', 'CONTRACT', 'DRAFT', 'CROWN'];
const PLAY_STATS: StatKey[] = ['shooting', 'dribbling', 'speed', 'jump', 'defense', 'stamina', 'iq'];

// ---------------- 生成 ----------------

function rollGrowthType(rng: Rng): GrowthType {
  const r = rng();
  if (r < GROWTH_TYPES.early.rate) return 'early';
  if (r < GROWTH_TYPES.early.rate + GROWTH_TYPES.normal.rate) return 'normal';
  return 'late';
}

/** 1年分の身長の伸び（成長期は大きく伸び、21歳で成長後の身長に届く） */
function growHeight(c: Career, age: number, spurt: boolean): number {
  const target = c.profile.height;
  const remaining = target - c.height;
  if (remaining <= 0) return 0;
  const t = GROWTH_TYPES[c.growthType];
  let gain: number;
  if (age >= 21) gain = remaining;
  else if (spurt) gain = Math.min(remaining, Math.max(7, remaining * 0.42));
  else if (age > t.to) gain = remaining * 0.4;
  else gain = remaining * (c.growthType === 'early' ? 0.17 : c.growthType === 'late' ? 0.1 : 0.13);
  const before = c.height;
  c.height = Math.round(Math.min(target, c.height + gain) * 10) / 10;
  return c.height - before;
}

/** その年に成長期が来るか */
function rollSpurt(c: Career, age: number, rng: Rng): boolean {
  const t = GROWTH_TYPES[c.growthType];
  if (age < t.from || age > t.to) return false;
  const r = rng();
  if (c.spurts.length > 0) return r < SPURT_CHANCE * 0.5; // 2回目以降は少し来にくい
  return age === t.to || r < SPURT_CHANCE;
}

export function createCareer(profile: Profile, rng: Rng): Career {
  const potential = Math.round(clamp(normal(rng, 56, 15), 22, 99));
  const base = () => clamp(9 + rand(rng, 0, 12) + (potential - 55) * 0.05, 4, 40);
  const stats: Stats = {
    shooting: base(),
    dribbling: base(),
    speed: base(),
    jump: base(),
    defense: base(),
    stamina: base(),
    iq: base(),
    potential,
  };
  const pos = profile.position;
  if (pos === 'PG') (stats.dribbling += 4), (stats.iq += 3);
  if (pos === 'SG') stats.shooting += 5;
  if (pos === 'SF') for (const k of PLAY_STATS) stats[k] += 1;
  if (pos === 'PF') (stats.jump += 3), (stats.defense += 3);
  if (pos === 'C') (stats.jump += 4), (stats.defense += 4), (stats.speed -= 3);
  const hd = (profile.height - 195) / 10;
  stats.jump += hd * 1.5;
  stats.defense += hd * 1.0;
  stats.speed -= hd * 1.2;
  stats.dribbling -= hd * 1.0;
  if (profile.hand === 'left') stats.dribbling += 2;
  for (const k of PLAY_STATS) stats[k] = round1(clamp(stats[k], 1, 100));

  const c: Career = {
    id: `${Date.now().toString(36)}${Math.floor(rng() * 1e6).toString(36)}`,
    profile,
    age: 10,
    stage: 'child',
    queue: [],
    stats,
    initialPotential: potential,
    growthType: rollGrowthType(rng),
    spurts: [],
    rush: 0,
    rushNext: false,
    height: Math.round(profile.height * 0.75 * 10) / 10,
    tournament: 5,
    scout: 0,
    practice: 5,
    track: {},
    gateProbs: {},
    path: null,
    lowPath: null,
    mods: { growth: 1, g3: 0, g4: 0, overseas: 0, elite: 0, titleBonus: 0, statBonus: 1, salaryMult: 1 },
    league: 'amateur',
    team: '近所の公園',
    teamHistory: [],
    draft: null,
    outcome: null,
    totals: {
      seasons: 0,
      games: 0,
      points: 0,
      rebounds: 0,
      assists: 0,
      steals: 0,
      blocks: 0,
      nbaGames: 0,
      nbaSeasons: 0,
      proSeasons: 0,
    },
    awards: { mvp: 0, titles: 0, finalsMvp: 0, scoringTitles: 0, allStar: 0, hof: false, proTitles: 0, honors: [] },
    salary: 0,
    peakRating: 0,
    log: [],
    recentEvents: [],
    choices: {},
    spins: 0,
    finished: false,
  };
  c.queue = stageSteps('child');
  return c;
}

function stageSteps(stage: StageId): Step[] {
  switch (stage) {
    case 'child':
      return [
        { kind: 'stage', stage },
        { kind: 'spin', age: 10, theme: 'バスケとの出会い' },
        { kind: 'choice', id: 'childClub' },
        { kind: 'spin', age: 11, theme: '才能の芽生え' },
        { kind: 'spin', age: 12, theme: '初めての大会' },
        { kind: 'match', id: 'child' },
      ];
    case 'junior':
      return [
        { kind: 'stage', stage },
        { kind: 'spin', age: 13, theme: '身体の成長' },
        { kind: 'choice', id: 'juniorScout' },
        { kind: 'spin', age: 14, theme: 'レギュラー争い' },
        { kind: 'spin', age: 15, theme: '地区大会・全国大会' },
        { kind: 'match', id: 'junior' },
        { kind: 'gate', gate: 'g1' },
      ];
    case 'high':
      return [
        { kind: 'stage', stage },
        { kind: 'spin', age: 16, theme: '新しいチーム' },
        { kind: 'choice', id: 'highFocus' },
        { kind: 'spin', age: 17, theme: '全国大会への挑戦' },
        { kind: 'spin', age: 18, theme: 'スカウトの視線' },
        { kind: 'match', id: 'high' },
        { kind: 'gate', gate: 'g2' },
      ];
    case 'path':
      return [
        { kind: 'stage', stage },
        { kind: 'choice', id: 'path' },
        { kind: 'spin', age: 19, theme: '新天地での挑戦' },
        { kind: 'spin', age: 20, theme: '壁を越えろ' },
        { kind: 'spin', age: 21, theme: '最終シーズン' },
        { kind: 'match', id: 'path' },
        { kind: 'gate', gate: 'g3' },
      ];
    case 'lowPath':
      return [
        { kind: 'stage', stage },
        { kind: 'choice', id: 'lowPath' },
        { kind: 'spin', age: 20, theme: '新しい環境', seasons: 2 },
        { kind: 'spin', age: 21, theme: '最後のシーズン', seasons: 2 },
        { kind: 'match', id: 'lowPath' },
        { kind: 'gate', gate: 'elite' },
      ];
    case 'pro':
      return [
        { kind: 'stage', stage },
        { kind: 'gate', gate: 'g4' },
        { kind: 'spin', age: 22, theme: PRO_PHASES[0].theme, phase: 'rookie', seasons: PRO_PHASES[0].seasons },
        { kind: 'spin', age: 24, theme: PRO_PHASES[1].theme, phase: 'growth', seasons: PRO_PHASES[1].seasons },
        { kind: 'choice', id: 'proMove' },
        { kind: 'spin', age: 27, theme: PRO_PHASES[2].theme, phase: 'prime', seasons: PRO_PHASES[2].seasons },
        { kind: 'match', id: 'pro' },
        { kind: 'spin', age: 31, theme: PRO_PHASES[3].theme, phase: 'veteran', seasons: PRO_PHASES[3].seasons },
      ];
  }
}

export function currentStep(c: Career): Step | undefined {
  return c.queue[0];
}

// ---------------- 進行 ----------------

function advance(c: Career, rng: Rng) {
  c.queue.shift();
  if (c.queue.length === 0 && !c.finished) nextStage(c, rng);
}

function enter(c: Career, stage: StageId) {
  c.stage = stage;
  c.tournament *= CARRY_OVER.tournament;
  c.scout *= CARRY_OVER.scout;
  c.practice *= CARRY_OVER.practice;
  c.queue = stageSteps(stage);
}

function nextStage(c: Career, rng: Rng) {
  switch (c.stage) {
    case 'child':
      enter(c, 'junior');
      setTeam(c, pick(rng, TEAMS.juniorLocal));
      return;
    case 'junior':
      enter(c, 'high');
      return;
    case 'high':
      if (c.track.g2) return enter(c, 'path');
      if (c.track.g1) return enter(c, 'lowPath');
      return finish(c, 'other');
    case 'path':
      if (c.track.g3) {
        enter(c, 'pro');
        c.age = 22;
        return;
      }
      return finish(c, 'elite');
    case 'lowPath':
      return finish(c, c.track.elite ? 'elite' : 'general');
    case 'pro':
      return finish(c, c.outcome ?? 'domestic');
  }
}

function finish(c: Career, outcome: NonNullable<Career['outcome']>) {
  c.outcome = outcome;
  c.finished = true;
  c.queue = [];
  c.awards.hof = checkHallOfFame(c);
  if (c.awards.hof) pushLog(c, '殿堂入りが決定！バスケットボールの歴史に名を刻んだ', 'mythic');
  pushLog(c, `${c.age}歳で現役を引退した`, 'normal');
}

/** ステージ紹介カードを閉じる */
export function acknowledgeStage(c: Career, rng: Rng) {
  advance(c, rng);
}

function setTeam(c: Career, team: string) {
  if (c.team && c.team !== team && c.team !== '近所の公園') c.teamHistory.push(c.team);
  c.team = team;
}

function pushLog(c: Career, text: string, rarity: Rarity) {
  c.log.push({ age: c.age, text, rarity });
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

// ---------------- リールごとの効果の記録（表示用） ----------------

type EffectLog = Partial<Record<IconId, ReelEffect[]>>;
const META_LABELS = { tournament: '大会', scout: 'スカウト', practice: '練習' } as const;
type MetaKey = keyof typeof META_LABELS;

function snapshot(c: Career) {
  return { stats: { ...c.stats }, tournament: c.tournament, scout: c.scout, practice: c.practice };
}

/** アイコンを適用する前後の差を記録する */
function recordDiff(log: EffectLog, icon: IconId, before: ReturnType<typeof snapshot>, c: Career) {
  const list: ReelEffect[] = log[icon] ?? [];
  const play = PLAY_STATS.map((k) => c.stats[k] - before.stats[k]);
  const allUp = play.every((d) => d > 0.05);
  if (allUp && play.length >= 5) {
    list.push({ label: '全能力', value: Math.min(...play) });
    PLAY_STATS.forEach((k, i) => {
      const rest = play[i] - Math.min(...play);
      if (rest > 0.05) list.push({ label: STAT_SHORT[k], value: rest });
    });
  } else {
    PLAY_STATS.forEach((k, i) => {
      if (Math.abs(play[i]) > 0.05) list.push({ label: STAT_SHORT[k], value: play[i] });
    });
  }
  const dp = c.stats.potential - before.stats.potential;
  if (Math.abs(dp) > 0.05) list.push({ label: STAT_SHORT.potential, value: dp });
  for (const k of Object.keys(META_LABELS) as MetaKey[]) {
    const d = c[k] - before[k];
    if (Math.abs(d) > 0.05) list.push({ label: META_LABELS[k], value: d });
  }
  log[icon] = list;
}

/** アイコン合計の効果を、同じアイコンのリールで等分して各リールに割り当てる */
function splitByReel(reels: IconId[], log: EffectLog): ReelEffect[][] {
  return reels.map((icon) => {
    const n = reels.filter((r) => r === icon).length;
    return (log[icon] ?? []).map((e) => ({ ...e, value: e.value / n }));
  });
}

function addStat(c: Career, k: StatKey, v: number, deltas: Partial<Stats>) {
  const before = c.stats[k];
  c.stats[k] = round1(clamp(before + v, 1, 100));
  const d = c.stats[k] - before;
  if (Math.abs(d) >= 0.05) deltas[k] = round1((deltas[k] ?? 0) + d);
}

/** 年齢に対する平均的な総合力（大会成績などの基準） */
function levelForAge(age: number): number {
  return 22 + (Math.min(age, 22) - 10) * 4;
}

// ---------------- スロット ----------------

export function slotWeights(c: Career): Record<IconId, number> {
  const w = { ...SLOT_WEIGHTS[c.stage] };
  const ovr = overall(c);
  if (c.stage === 'pro') {
    const diff = ovr - LEAGUE_LEVEL[c.league === 'amateur' ? 'domestic' : c.league];
    w.TROPHY *= clamp(1 + diff * 0.03, 0.6, 1.7);
    w.CROWN *= clamp(0.7 + diff * 0.06, 0.3, 2.4);
  } else {
    const rel = (ovr - levelForAge(c.age)) / 15;
    w.TROPHY *= clamp(1 + rel * 0.3, 0.6, 1.6);
    w.SCOUT *= clamp(1 + (c.stats.potential - 55) / 100 + (c.scout - 30) / 150, 0.6, 1.7);
    w.CROWN *= clamp(0.5 + c.stats.potential / 100, 0.5, 1.6);
    w.DRAFT *= clamp(0.5 + (ovr - levelForAge(c.age)) / 20, 0.2, 2.5);
  }
  return w;
}

export function drawReels(c: Career, rng: Rng): IconId[] {
  const w = slotWeights(c);
  return [weighted(rng, w), weighted(rng, w), weighted(rng, w)];
}

const ICON_RARENESS: IconId[] = ['CROWN', 'DRAFT', 'CONTRACT', 'SCOUT', 'TROPHY', 'TRAINING', 'SHOES', 'BALL'];

export function analyzeReels(reels: IconId[]): { icon: IconId; kind: ComboKind; counts: Partial<Record<IconId, number>> } {
  const counts: Partial<Record<IconId, number>> = {};
  for (const r of reels) counts[r] = (counts[r] ?? 0) + 1;
  for (const icon of ICONS) if (counts[icon] === 3) return { icon, kind: 'triple', counts };
  for (const icon of ICONS) if (counts[icon] === 2) return { icon, kind: 'pair', counts };
  const icon = ICON_RARENESS.find((i) => counts[i]) ?? reels[0];
  return { icon, kind: 'single', counts };
}

function baseRarity(icon: IconId, kind: ComboKind): Rarity {
  const big = icon === 'TROPHY' || icon === 'SCOUT' || icon === 'CONTRACT' || icon === 'CROWN' || icon === 'DRAFT';
  if (kind === 'triple') return big ? 'superRare' : 'rare';
  if (kind === 'pair') return big ? 'rare' : 'normal';
  return 'normal';
}

/** スロットのアイコン効果を能力に反映 */
function applyIcons(
  c: Career,
  counts: Partial<Record<IconId, number>>,
  rng: Rng,
  deltas: Partial<Stats>,
  extras: string[],
  log: EffectLog,
) {
  const before = { t: c.tournament, s: c.scout, p: c.practice };
  for (const icon of ICONS) {
    const n = counts[icon] ?? 0;
    if (!n) continue;
    const m = n * COMBO_MULT[n as 1 | 2 | 3];
    const snap = snapshot(c);
    switch (icon) {
      case 'BALL':
        addStat(c, 'shooting', ICON_UNIT.BALL.shooting * m, deltas);
        addStat(c, 'dribbling', ICON_UNIT.BALL.dribbling * m, deltas);
        break;
      case 'SHOES':
        addStat(c, 'speed', ICON_UNIT.SHOES.speed * m, deltas);
        addStat(c, 'jump', ICON_UNIT.SHOES.jump * m, deltas);
        break;
      case 'TRAINING': {
        addStat(c, 'stamina', ICON_UNIT.TRAINING.stamina * m, deltas);
        const a = pick(rng, PLAY_STATS);
        const b = pick(rng, PLAY_STATS);
        addStat(c, a, ICON_UNIT.TRAINING.randomStat * m, deltas);
        addStat(c, b, ICON_UNIT.TRAINING.randomStat * m, deltas);
        c.practice = clamp(c.practice + ICON_UNIT.TRAINING.practice * m, 0, 100);
        if (n === 3) addStat(c, 'potential', 2, deltas);
        break;
      }
      case 'TROPHY':
        c.tournament = clamp(c.tournament + ICON_UNIT.TROPHY.tournament * m, 0, 100);
        addStat(c, 'iq', ICON_UNIT.TROPHY.iq * m, deltas);
        break;
      case 'SCOUT':
        c.scout = clamp(c.scout + ICON_UNIT.SCOUT.scout * m, 0, 100);
        break;
      case 'CONTRACT':
        c.scout = clamp(c.scout + ICON_UNIT.CONTRACT.scout * m, 0, 100);
        c.practice = clamp(c.practice + ICON_UNIT.CONTRACT.practice * m, 0, 100);
        break;
      case 'DRAFT':
        c.scout = clamp(c.scout + ICON_UNIT.DRAFT.scout * m, 0, 100);
        addStat(c, 'potential', ICON_UNIT.DRAFT.potential * m, deltas);
        break;
      case 'CROWN':
        addStat(c, 'potential', ICON_UNIT.CROWN.potential * m, deltas);
        for (const k of PLAY_STATS) addStat(c, k, ICON_UNIT.CROWN.all * m, deltas);
        c.tournament = clamp(c.tournament + ICON_UNIT.CROWN.tournament * m, 0, 100);
        c.scout = clamp(c.scout + ICON_UNIT.CROWN.scout * m, 0, 100);
        break;
    }
    recordDiff(log, icon, snap, c);
  }
  const dt = Math.round(c.tournament - before.t);
  const ds = Math.round(c.scout - before.s);
  const dp = Math.round(c.practice - before.p);
  if (dt > 0) extras.push(`大会成績 +${dt}`);
  if (ds > 0) extras.push(`スカウト評価 +${ds}`);
  if (dp > 0) extras.push(`練習実績 +${dp}`);
}

/** 年齢による自然成長（1年分） */
function naturalGrowth(c: Career, rng: Rng, deltas: Partial<Stats>, spurt = false) {
  const shift = GROWTH_TYPES[c.growthType].declineShift;
  const g = c.age > 22 ? ageGrowth(c.age - shift) : ageGrowth(c.age);
  const potF = 0.72 + c.stats.potential / 320;
  // 成長期の年は大きく伸び、それ以外の若い年は少し控えめ（成長の総量はほぼ同じ）
  const sp = spurt ? SPURT_MULT : c.age <= 21 ? NON_SPURT_MULT : 1;
  for (const k of PLAY_STATS) {
    let v: number;
    if (g >= 0) v = g * potF * c.mods.growth * sp * rand(rng, 0.6, 1.4);
    else {
      v = g * rand(rng, 0.6, 1.4);
      if (k === 'speed' || k === 'jump') v *= 1.6;
      if (k === 'iq') v = 0.8;
    }
    addStat(c, k, v, deltas);
  }
}

function pickTemplate(c: Career, icon: IconId, kind: ComboKind, rng: Rng) {
  const list = EVENT_LIBRARY[icon][kind];
  const fresh = list.filter((t) => !c.recentEvents.includes(t.title));
  const t = pick(rng, fresh.length ? fresh : list);
  c.recentEvents.push(t.title);
  if (c.recentEvents.length > 8) c.recentEvents.shift();
  return t;
}

// ---------------- 試合成績 ----------------

const POS_REB = { PG: 3.2, SG: 3.6, SF: 5.2, PF: 7.6, C: 9.6 };
const POS_AST = { PG: 6.5, SG: 3.4, SF: 3.0, PF: 2.1, C: 1.7 };
const POS_BLK = { PG: 0.2, SG: 0.3, SF: 0.5, PF: 0.9, C: 1.5 };

interface SeasonLine {
  games: number;
  ppg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
}

function seasonLine(c: Career, rng: Rng, games: number, diff: number, statMult: number): SeasonLine {
  const s = c.stats;
  const pos = c.profile.position;
  const role = clamp(0.5 + diff * 0.035, 0.25, 1.5);
  const h = (c.profile.height - 200) / 10;
  return {
    games,
    ppg: clamp((4 + diff * 0.8 + (s.shooting - 70) * 0.2) * statMult * rand(rng, 0.85, 1.15), 1.2, 36),
    rpg: clamp((POS_REB[pos] * role + h * 0.8 + (s.jump - 70) * 0.03) * rand(rng, 0.85, 1.15), 0.5, 16),
    apg: clamp((POS_AST[pos] * role + (s.iq - 70) * 0.03 + (s.dribbling - 70) * 0.02) * rand(rng, 0.85, 1.15), 0.3, 12),
    spg: clamp((0.3 + (s.defense - 55) * 0.02 + (s.speed - 55) * 0.01) * role, 0.1, 2.6),
    bpg: clamp((POS_BLK[pos] * role + (s.jump - 70) * 0.02 + h * 0.3) * rand(rng, 0.8, 1.2), 0, 3.8),
  };
}

function addLine(c: Career, l: SeasonLine, league: League) {
  const t = c.totals;
  t.seasons += 1;
  t.games += l.games;
  t.points += Math.round(l.ppg * l.games);
  t.rebounds += Math.round(l.rpg * l.games);
  t.assists += Math.round(l.apg * l.games);
  t.steals += Math.round(l.spg * l.games);
  t.blocks += Math.round(l.bpg * l.games);
  if (league !== 'amateur') t.proSeasons += 1;
  if (league === 'nba') {
    t.nbaSeasons += 1;
    t.nbaGames += l.games;
  }
}

function amateurSeason(c: Career, rng: Rng, years: number) {
  const gamesBy: Record<StageId, number> = { child: 12, junior: 20, high: 28, path: 32, lowPath: 26, pro: 0 };
  const diff = (overall(c) - levelForAge(c.age)) * 0.9;
  for (let i = 0; i < years; i++) {
    const games = Math.round(gamesBy[c.stage] * rand(rng, 0.85, 1.1));
    const l = seasonLine(c, rng, games, diff + 6, 1);
    addLine(c, l, 'amateur');
  }
}

// ---------------- スピン ----------------

export function spin(c: Career, rng: Rng, forcedReels?: IconId[]): SpinResult {
  const step = c.queue[0];
  if (!step || step.kind !== 'spin') throw new Error('スピンできる状態ではありません');
  c.spins += 1;
  const reels = forcedReels ?? drawReels(c, rng);
  const { icon, kind, counts } = analyzeReels(reels);
  const deltas: Partial<Stats> = {};
  const extras: string[] = [];
  const ctx = STAGE_CONTEXT[c.stage];

  let rarity = baseRarity(icon, kind);
  let title: string;
  let text: string;
  const effectLog: EffectLog = {};
  let spurt: SpinResult['spurt'];
  let heightGain = 0;

  if (c.stage === 'pro' && step.phase) {
    const r = proPhase(c, rng, step, counts, deltas, extras, effectLog);
    rarity = rankRarity(rarity, r.rarity);
    title = r.title;
    text = r.text;
  } else {
    c.age = step.age;
    const years = step.seasons ?? 1;
    for (let i = 0; i < years; i++) {
      const age = c.age - (years - 1 - i);
      // ラッシュ継続中なら確定で成長期、そうでなければ通常の抽選
      const isSpurt = (c.rushNext && age <= RUSH_MAX_AGE) || rollSpurt(c, age, rng);
      heightGain += growHeight(c, age, isSpurt);
      if (isSpurt) {
        const before = PLAY_STATS.reduce((a, k) => a + c.stats[k], 0);
        naturalGrowth(c, rng, deltas, true);
        const gains = Math.round(PLAY_STATS.reduce((a, k) => a + c.stats[k], 0) - before);
        c.rush = c.rushNext ? c.rush + 1 : 1;
        c.rushNext = age < RUSH_MAX_AGE && rng() < RUSH_CONTINUE;
        spurt = { first: c.spurts.length === 0, type: c.growthType, gains, rush: c.rush, continues: c.rushNext };
        c.spurts.push(age);
      } else {
        c.rush = 0;
        c.rushNext = false;
        naturalGrowth(c, rng, deltas);
      }
    }
    applyIcons(c, counts, rng, deltas, extras, effectLog);
    amateurSeason(c, rng, years);
    const t = pickTemplate(c, icon, kind, rng);
    title = t.title;
    text = fillTemplate(t.text, ctx);
    if (icon === 'TROPHY' && kind !== 'single') {
      const honor = AMATEUR_TITLES[c.stage][kind === 'triple' ? 'triple' : 'pair'];
      c.awards.honors.push(`${c.age}歳 ${honor}`);
      extras.unshift(`実績「${honor}」を獲得`);
    }
  }
  c.peakRating = Math.max(c.peakRating, overall(c));
  pushLog(c, `${title}：${text}`, rarity);
  advance(c, rng);
  const reelEffects = splitByReel(reels, effectLog);
  return { reels, reelEffects, icon, kind, rarity, title, text, deltas, extras, age: step.age, theme: step.theme, spurt, heightGain: Math.round(heightGain * 10) / 10 };
}

const RARITY_ORDER: Rarity[] = ['normal', 'rare', 'superRare', 'legend', 'mythic'];
function rankRarity(a: Rarity, b: Rarity): Rarity {
  return RARITY_ORDER.indexOf(a) >= RARITY_ORDER.indexOf(b) ? a : b;
}

// ---------------- プロ ----------------

function proPhase(
  c: Career,
  rng: Rng,
  step: Extract<Step, { kind: 'spin' }>,
  counts: Partial<Record<IconId, number>>,
  deltas: Partial<Stats>,
  extras: string[],
  log: EffectLog,
): { title: string; text: string; rarity: Rarity } {
  const league = c.league as Exclude<League, 'amateur'>;
  const n = (i: IconId) => counts[i] ?? 0;
  const mult = (k: number) => (k ? k * COMBO_MULT[k as 1 | 2 | 3] : 0);
  // アイコン効果（能力）
  if (n('BALL')) {
    const snap = snapshot(c);
    addStat(c, 'shooting', ICON_UNIT.BALL.shooting * mult(n('BALL')) * 0.6, deltas);
    recordDiff(log, 'BALL', snap, c);
  }
  if (n('SHOES')) {
    const snap = snapshot(c);
    addStat(c, 'speed', ICON_UNIT.SHOES.speed * mult(n('SHOES')) * 0.6, deltas);
    addStat(c, 'jump', ICON_UNIT.SHOES.jump * mult(n('SHOES')) * 0.6, deltas);
    recordDiff(log, 'SHOES', snap, c);
  }
  if (n('TRAINING')) {
    const snap = snapshot(c);
    addStat(c, 'stamina', 1.2 * mult(n('TRAINING')), deltas);
    addStat(c, pick(rng, PLAY_STATS), 1.2 * mult(n('TRAINING')), deltas);
    recordDiff(log, 'TRAINING', snap, c);
  }
  const crownBoost = mult(n('CROWN')) * 1.2;
  const trophyBoost = mult(n('TROPHY')) * 0.02;
  const contractBoost = 1 + mult(n('CONTRACT')) * 0.08 + mult(n('SCOUT')) * 0.04;
  if (crownBoost) log.CROWN = [{ label: 'スター性', value: crownBoost }];
  if (trophyBoost) log.TROPHY = [{ label: '優勝率', value: trophyBoost * 100, unit: '%' }];
  if (n('CONTRACT')) log.CONTRACT = [{ label: '年俸', value: mult(n('CONTRACT')) * 8, unit: '%' }];
  if (n('SCOUT')) log.SCOUT = [{ label: '年俸', value: mult(n('SCOUT')) * 4, unit: '%' }];

  let seasons = step.seasons ?? 3;
  if (step.phase === 'veteran') {
    seasons = clamp(1 + Math.round(c.stats.stamina / 40) + randInt(rng, 0, 2), 1, 6);
    if (overall(c) < LEAGUE_LEVEL[league] - 6) seasons = Math.min(seasons, 2);
  }
  c.age = step.age;

  const lines: SeasonLine[] = [];
  const got = { mvp: 0, title: 0, fmvp: 0, allStar: 0, scoring: 0, proTitle: 0 };
  let salary = 0;
  for (let i = 0; i < seasons; i++) {
    naturalGrowth(c, rng, deltas);
    const rating = overall(c) + crownBoost;
    const diff = rating - LEAGUE_LEVEL[league];
    const games = Math.round(LEAGUE_GAMES[league] * clamp(0.62 + c.stats.stamina / 260 + rand(rng, -0.05, 0.12), 0.35, 1));
    const l = seasonLine(c, rng, games, diff, c.mods.statBonus);
    lines.push(l);
    addLine(c, l, league);
    if (league === 'nba') {
      const A = NBA_AWARDS;
      const r2 = rating + (c.mods.statBonus - 1) * 10;
      const allStarP = 1 / (1 + Math.exp(-(r2 - A.allStarCenter) / A.allStarSpread));
      if (rng() < allStarP) got.allStar++;
      const mvpP = r2 >= A.mvpMin ? (1 / (1 + Math.exp(-(r2 - A.mvpCenter) / A.mvpSpread))) * A.mvpMax : 0;
      if (rng() < mvpP) got.mvp++;
      if (l.ppg >= 28 && rng() < 0.3 + (l.ppg - 28) * 0.1) got.scoring++;
      const titleP = clamp(NBA_AWARDS.titleBase + diff * 0.005 + c.mods.titleBonus + trophyBoost, 0.01, 0.6);
      if (rng() < titleP) {
        got.title++;
        if (diff >= 4 && rng() < 0.45) got.fmvp++;
      }
      const sal = c.awards.allStar + got.allStar > 0 ? 2000 + diff * 250 : 300 + Math.max(0, diff + 4) * 220;
      salary += clamp(sal, 110, 5500) * c.mods.salaryMult * contractBoost;
    } else {
      const titleP = clamp(0.1 + diff * 0.012 + c.mods.titleBonus + trophyBoost, 0.02, 0.6);
      if (rng() < titleP) got.proTitle++;
      const base = league === 'overseas' ? 40 + diff * 14 : 12 + diff * 5;
      salary += clamp(base, league === 'overseas' ? 15 : 6, league === 'overseas' ? 600 : 160) * c.mods.salaryMult * contractBoost;
    }
    c.age += 1;
  }
  c.salary += Math.round(salary);
  const a = c.awards;
  const firstAllStar = a.allStar === 0 && got.allStar > 0;
  a.mvp += got.mvp;
  a.titles += got.title;
  a.finalsMvp += got.fmvp;
  a.allStar += got.allStar;
  a.scoringTitles += got.scoring;
  a.proTitles += got.proTitle;

  const avg = (k: keyof SeasonLine) => {
    const g = lines.reduce((s, l) => s + l.games, 0) || 1;
    return lines.reduce((s, l) => s + l[k] * l.games, 0) / g;
  };
  const phaseName = step.theme;
  const sentences: string[] = [
    `${seasons}シーズンで平均${avg('ppg').toFixed(1)}得点・${avg('rpg').toFixed(1)}リバウンド・${avg('apg').toFixed(1)}アシスト。`,
  ];
  let rarity: Rarity = 'normal';
  let highlight = '';
  if (got.allStar) {
    sentences.push(firstAllStar ? 'オールスターに初選出！' : `オールスターに${got.allStar}回選出！`);
    highlight = 'オールスター選出';
    rarity = 'superRare';
  }
  if (got.scoring) {
    sentences.push(`得点王を${got.scoring}回獲得！`);
    highlight = '得点王';
    rarity = 'superRare';
  }
  if (got.title || got.proTitle) {
    const t = got.title || got.proTitle;
    sentences.push(league === 'nba' ? `NBAチャンピオンに${t}回輝いた！` : `リーグ優勝を${t}回達成！`);
    if (got.fmvp) sentences.push(`ファイナルMVPを${got.fmvp}回受賞！`);
    highlight = league === 'nba' ? 'NBAチャンピオン' : 'リーグ優勝';
    rarity = league === 'nba' && a.titles >= 2 ? 'mythic' : rankRarity(rarity, league === 'nba' ? 'superRare' : 'rare');
  }
  if (got.mvp) {
    sentences.push(`シーズンMVPを${got.mvp}回受賞！`);
    highlight = 'MVP受賞';
    rarity = 'mythic';
  }
  if (!highlight) {
    const { icon, kind } = analyzeReels(Object.entries(counts).flatMap(([k, v]) => Array(v).fill(k)) as IconId[]);
    highlight = pickTemplate(c, icon, kind, rng).title;
  }
  sentences.push(`年俸総額 ${Math.round(salary).toLocaleString('ja-JP')}万ドル`);
  extras.unshift(`${seasons}シーズン経過（${c.age}歳）`);
  if (crownBoost > 0) extras.push(`スター性 +${crownBoost.toFixed(1)}`);
  if (trophyBoost > 0) extras.push(`チームの勢い +${Math.round(trophyBoost * 100)}%`);
  if (rarity !== 'normal') pushLog(c, `${phaseName}：${sentences.filter((s) => s.includes('！')).join(' ')}`, rarity);
  return { title: `${phaseName}｜${highlight}`, text: sentences.join(' '), rarity };
}

// ---------------- 選択 ----------------

export function choose(c: Career, optionId: string, rng: Rng): ChoiceResult {
  const step = c.queue[0];
  if (!step || step.kind !== 'choice') throw new Error('選択できる状態ではありません');
  const id: ChoiceId = step.id;
  const deltas: Partial<Stats> = {};
  const extras: string[] = [];
  let text = '';
  const add = (k: StatKey, v: number) => addStat(c, k, v, deltas);
  const res = (key: 'tournament' | 'scout' | 'practice', v: number, label: string) => {
    const before = c[key];
    c[key] = clamp(c[key] + v, 0, 100);
    const d = Math.round(c[key] - before);
    if (d) extras.push(`${label} ${d > 0 ? '+' : ''}${d}`);
  };
  c.choices[id] = optionId;

  switch (id) {
    case 'childClub':
      if (optionId === 'club') {
        add('iq', 4), add('stamina', 3), res('tournament', 8, '大会成績');
        setTeam(c, pick(rng, TEAMS.child));
        text = '地元クラブに入団。仲間と試合を重ねた。';
      } else if (optionId === 'street') {
        add('dribbling', 7), add('shooting', 3), add('iq', -2);
        setTeam(c, 'ストリートコート');
        text = '年上相手のストリートで、技を盗み続けた。';
      } else {
        add('speed', 5), add('jump', 5), add('stamina', 2), add('shooting', -2), res('practice', 5, '練習実績');
        setTeam(c, pick(rng, TEAMS.child));
        text = '陸上で鍛えた脚が、コートで武器になり始めた。';
      }
      break;
    case 'juniorScout':
      if (optionId === 'elite') {
        res('practice', 12, '練習実績'), res('scout', 10, 'スカウト評価');
        c.mods.growth *= 1.05;
        setTeam(c, pick(rng, TEAMS.juniorElite));
        if (rng() < 0.35) {
          res('tournament', -10, '大会成績');
          text = '強豪クラブに移籍。しかしベンチを温める日が続いた…';
        } else text = '強豪クラブに移籍。レベルの高い練習で揉まれた。';
      } else if (optionId === 'ace') {
        res('tournament', 12, '大会成績'), res('scout', 4, 'スカウト評価'), add('iq', 2);
        text = '地元でエースとしてチームを背負い続けた。';
      } else {
        const a = pick(rng, PLAY_STATS);
        const b = pick(rng, PLAY_STATS);
        add(a, 4), add(b, 4), res('practice', 15, '練習実績'), res('scout', -3, 'スカウト評価');
        text = '個人トレーナーと二人三脚。地道に力をつけた。';
      }
      break;
    case 'highFocus':
      if (optionId === 'team') {
        res('tournament', 15, '大会成績'), add('iq', 4), res('practice', 4, '練習実績');
        text = 'チームのために走り、守り、勝利を追い求めた。';
      } else if (optionId === 'skill') {
        add('shooting', 5), add('dribbling', 5), res('practice', 10, '練習実績'), res('tournament', -8, '大会成績');
        text = '個人練習に打ち込み、武器を磨き上げた。';
      } else {
        res('scout', 14, 'スカウト評価'), add('potential', 2);
        if (rng() < 0.25) {
          add('speed', -4), add('jump', -4);
          text = '海外キャンプで評価を得たが、足首を痛めてしまった…';
        } else text = '海外キャンプで世界のレベルを体感。評価が一気に上がった！';
      }
      break;
    case 'path': {
      const p = optionId as 'college' | 'overseas' | 'pro';
      const e = PATH_EFFECTS[p];
      c.path = p;
      c.mods.growth *= e.growth;
      c.mods.g3 += e.g3;
      c.mods.g4 += e.g4;
      c.mods.overseas += e.overseas;
      if (p === 'college') {
        add('iq', 3);
        setTeam(c, pick(rng, TEAMS.college));
        text = `${c.team}に進学。NBAスカウトも見守るリーグへ。`;
      } else if (p === 'overseas') {
        setTeam(c, pick(rng, TEAMS.overseasYouth));
        if (rng() < 0.3) {
          res('tournament', -10, '大会成績');
          text = `${c.team}へ。言葉も文化も違う環境に苦しんだ…`;
        } else {
          res('scout', 8, 'スカウト評価');
          text = `${c.team}へ。海外で評価を高めていった。`;
        }
      } else {
        res('practice', 10, '練習実績');
        setTeam(c, `${pick(rng, TEAMS.proChallenge)}（育成契約）`);
        text = `${c.team}に挑戦。プロの厳しさを肌で知った。`;
      }
      extras.push(
        `成長率 ×${e.growth}`,
        `プロ候補評価 ${e.g3 >= 0 ? '+' : ''}${e.g3}`,
        `NBA評価 ${e.g4 >= 0 ? '+' : ''}${e.g4}`,
      );
      break;
    }
    case 'lowPath': {
      const p = optionId as 'univ' | 'club';
      const e = LOW_PATH_EFFECTS[p];
      c.lowPath = p;
      c.mods.growth *= e.growth;
      c.mods.elite += e.elite;
      if (p === 'univ') {
        setTeam(c, pick(rng, TEAMS.lowUniv));
        text = `${c.team}でバスケを続けることにした。`;
      } else {
        add('iq', 4), add('stamina', 4), res('tournament', 5, '大会成績');
        setTeam(c, pick(rng, TEAMS.lowClub));
        text = `${c.team}で働きながらプレーを続けた。`;
      }
      break;
    }
    case 'proMove':
      if (optionId === 'contender') {
        c.mods.titleBonus += 0.1;
        c.mods.statBonus *= 0.85;
        const pool = c.league === 'nba' ? TEAMS.nba : c.league === 'overseas' ? TEAMS.overseas : TEAMS.domestic;
        const others = pool.filter((t) => t !== c.team);
        setTeam(c, pick(rng, others));
        text = `優勝候補の${c.team}へ移籍した。`;
        extras.push('優勝確率 +10%', '個人成績 −15%');
      } else if (optionId === 'ace') {
        c.mods.statBonus *= 1.12;
        c.mods.titleBonus -= 0.03;
        text = `${c.team}に残留。チームの顔になった。`;
        extras.push('個人成績 +12%', '優勝確率 −3%');
      } else {
        c.mods.salaryMult *= 1.6;
        c.mods.statBonus *= 0.97;
        text = '大型契約にサイン。年俸が跳ね上がった！';
        extras.push('年俸 ×1.6', '個人成績 −3%');
      }
      break;
  }
  pushLog(c, text, 'normal');
  advance(c, rng);
  return { text, deltas, extras };
}

// ---------------- 選抜（ゲート） ----------------

export function gateProbability(c: Career, gate: GateId): number {
  return selectionProbability(c, gate);
}

function teaseReels(icon: IconId, rng: Rng): IconId[] {
  const others = ICONS.filter((i) => i !== icon && i !== 'DRAFT');
  const reels: IconId[] = [icon, icon, pick(rng, others)];
  return rng() < 0.5 ? reels : [icon, pick(rng, others), pick(rng, others)];
}

export function runGate(c: Career, rng: Rng): GateResult {
  const step = c.queue[0];
  if (!step || step.kind !== 'gate') throw new Error('選抜の段階ではありません');
  const gate = step.gate;
  const p = gateProbability(c, gate);
  c.gateProbs[gate] = p;
  const passed = rng() < p;
  c.track[gate] = passed;
  const labels = GATE_LABELS[gate];
  const extras: string[] = [`あなたの選抜確率：${(p * 100).toFixed(p < 0.01 ? 2 : 1)}%`];
  let rarity: Rarity = passed ? 'rare' : 'normal';
  let text = '';
  const icon: IconId = gate === 'g4' ? 'DRAFT' : gate === 'elite' ? 'TROPHY' : 'SCOUT';
  const reels: IconId[] = passed ? [icon, icon, icon] : teaseReels(icon, rng);

  switch (gate) {
    case 'g1':
      c.age = 15;
      if (passed) {
        setTeam(c, pick(rng, TEAMS.highElite));
        text = `${c.team}への推薦入学が決まった！`;
      } else {
        setTeam(c, pick(rng, TEAMS.highLocal));
        text = `${c.team}に進学。ここから見返してやる。`;
      }
      break;
    case 'g2':
      c.age = 18;
      rarity = passed ? 'superRare' : 'normal';
      if (passed && !c.track.g1) {
        text = '無名校から大逆転！上のステージへの扉が開いた！';
        c.awards.honors.push('18歳 無名校からの大抜擢');
      } else text = passed ? '強豪大学・海外・プロチームから誘いが届いた！' : '上のステージからの誘いはなかった…';
      break;
    case 'elite':
      c.age = 22;
      if (passed) {
        c.awards.honors.push('22歳 リーグ優秀選手');
        text = 'リーグを代表する選手として卒業した！';
      } else text = '最後まで仲間とバスケをやり切った。';
      break;
    case 'g3':
      c.age = 22;
      rarity = passed ? 'superRare' : 'normal';
      text = passed ? 'プロ候補リストに名前が載った！' : 'プロの扉は開かなかった。それでも誇れる4年間だった。';
      if (!passed) c.awards.honors.push('22歳 リーグのトップ選手');
      break;
    case 'g4': {
      c.age = 22;
      if (passed) {
        rarity = 'legend';
        c.outcome = 'nba';
        c.league = 'nba';
        const maxP = SELECTION.g4.maxP;
        const pickNo = Math.round(clamp(1 + (1 - p / maxP) * 48 + normal(rng, 0, 7), 1, 60));
        c.draft = { round: pickNo <= 30 ? 1 : 2, pick: pickNo };
        setTeam(c, pick(rng, TEAMS.nba));
        text = `${c.team}が${c.draft.round}巡目・全体${pickNo}位で指名！`;
        pushLog(c, `NBAドラフト ${c.draft.round}巡目 全体${pickNo}位指名（${c.team}）`, 'legend');
      } else {
        const op = selectionProbability(c, 'overseasSplit');
        c.gateProbs.g4 = p;
        if (rng() < op) {
          c.outcome = 'overseas';
          c.league = 'overseas';
          setTeam(c, pick(rng, TEAMS.overseas));
          rarity = 'rare';
          text = `NBAの指名はなかった。だが海外の${c.team}とプロ契約！`;
        } else {
          c.outcome = 'domestic';
          c.league = 'domestic';
          setTeam(c, pick(rng, TEAMS.domestic));
          rarity = 'rare';
          text = `NBAの指名はなかった。国内の${c.team}とプロ契約！`;
        }
        pushLog(c, text, 'rare');
      }
      break;
    }
  }
  if (gate !== 'g4') pushLog(c, `${labels.title}：${passed ? labels.pass : labels.fail}`, rarity);
  advance(c, rng);
  return { gate, probability: p, passed, reels, rarity, title: passed ? labels.pass : labels.fail, text, extras };
}

// ---------------- 節目の試合 ----------------

const MATCH_INFO: Record<MatchId, { base: number; extra: number }> = {
  child: { base: 9, extra: 0 },
  junior: { base: 13, extra: 2 },
  high: { base: 17, extra: 3 },
  path: { base: 19, extra: 4 },
  lowPath: { base: 18, extra: 2 },
  pro: { base: 25, extra: 0 },
};

const OPPONENTS: Record<MatchId, string[]> = {
  child: ['青葉ミニバス', '港北ジュニア', '桜ヶ丘キッズ', '東山ファイターズ'],
  junior: ['私立鳳凰中', '市立北斗中', '白鷺学園中', '大鷲中'],
  high: ['帝陵学園', '海星大附属', '北辰工業', '聖マリノ高'],
  path: ['東都大学', '関西学院体育大', 'ベルグラード・ユース', '北洋大学'],
  lowPath: ['南州クラブ', '実業団レッズ', '湾岸ブルース', '城西大学'],
  pro: ['ベイシティ・タイタンズ', 'ノースリッジ・ウルブズ', 'サンバレー・コメッツ', 'リバーポート・キングス'],
};

export function matchTitle(c: Career, id: MatchId): string {
  switch (id) {
    case 'child':
      return 'ミニバス大会 決勝';
    case 'junior':
      return '中学最後の大会 決勝';
    case 'high':
      return '全国高校選手権 決勝';
    case 'path':
      return c.path === 'overseas' ? '海外ユースリーグ 決勝' : c.path === 'pro' ? 'リーグ プレーオフ決勝' : '大学選手権 決勝';
    case 'lowPath':
      return 'リーグ最終戦';
    case 'pro':
      return c.league === 'nba' ? 'NBAファイナル 第7戦' : c.league === 'overseas' ? '海外リーグ 優勝決定戦' : '国内リーグ ファイナル';
  }
}

function matchDiff(c: Career, id: MatchId): number {
  const rating = overall(c) + (c.tournament - 40) * 0.05;
  if (id === 'pro') {
    const lv = c.league === 'amateur' ? LEAGUE_LEVEL.domestic : LEAGUE_LEVEL[c.league];
    return rating - (lv + (c.league === "nba" ? 13 : 4));
  }
  return rating - (levelForAge(c.age) + MATCH_INFO[id].extra);
}

function clutchPlays(c: Career): MatchPlay[] {
  const s = c.stats;
  return [
    { id: 'three', label: '自分で3ポイント', desc: 'シュート力で勝負。決まれば一発逆転', p: clamp(0.16 + s.shooting / 240, 0.15, 0.62), points: 3 },
    {
      id: 'drive',
      label: 'ドライブで切り込む',
      desc: 'スピード・ドリブル・ジャンプで勝負',
      p: clamp(0.22 + (s.speed + s.dribbling + s.jump) / 3 / 210, 0.2, 0.72),
      points: 2,
    },
    { id: 'pass', label: '味方へアシスト', desc: 'バスケIQで最善の選択', p: clamp(0.28 + s.iq / 240, 0.25, 0.66), points: 2 },
  ];
}

/** 試合を始める（キャリアは変更しない） */
export function startMatch(c: Career, rng: Rng): MatchSetup {
  const step = currentStep(c);
  if (!step || step.kind !== 'match') throw new Error('試合の段階ではありません');
  const id = step.id;
  const diff = matchDiff(c, id);
  const winP = clamp(1 / (1 + Math.exp(-diff / 6)), 0.08, 0.92);
  const B = MATCH_INFO[id].base;
  const bias = (winP - 0.5) * 5;
  const q = (b: number) => Math.max(2, Math.round(B + b + normal(rng, 0, B * 0.18)));
  const quarters: [number, number][] = [0, 1, 2, 3].map(() => [q(bias), q(-bias)] as [number, number]);
  let clutch: MatchSetup['clutch'] = null;
  let target: number; // 第4Q終了時（勝負所では残り5秒時点）の得点差
  const clutchChance = id === 'pro' && c.league === 'nba' ? 0.25 : 0.55;
  if (rng() < clutchChance) {
    // 残り5秒、わずかにリードされている
    const r = rng();
    const deficit = r < 0.4 ? 1 : r < 0.8 ? 2 : 3;
    target = -deficit;
    // NBAファイナルの守備は堅く、最後のプレーは決まりにくい
    const hard = id === 'pro' && c.league === 'nba' ? 0.7 : 1;
    clutch = { deficit, plays: clutchPlays(c).map((p) => ({ ...p, p: p.p * hard })) };
  } else {
    const won = rng() < winP;
    const margin = randInt(rng, 3, 16);
    target = won ? margin : -margin;
  }
  // 点差の調整を第3・第4クォーターに振り分ける（不自然な大量得点を避ける）
  const cur = quarters.reduce((d, x) => d + x[0] - x[1], 0);
  const need = target - cur;
  const side = need > 0 ? 0 : 1;
  const amt = Math.abs(need);
  const half = Math.floor(amt / 2);
  quarters[2][side] += half;
  quarters[3][side] += amt - half;
  const total = quarters.reduce((a, x) => a + x[0], 0);
  const share = clamp(0.2 + (c.stats.shooting - levelForAge(c.age)) / 200 + rand(rng, -0.05, 0.1), 0.1, 0.48);
  const pts = Math.max(0, Math.round(total * share));
  const h = (c.profile.height - 200) / 10;
  const posReb = { PG: 3, SG: 4, SF: 6, PF: 8, C: 10 }[c.profile.position];
  const posAst = { PG: 7, SG: 3, SF: 3, PF: 2, C: 2 }[c.profile.position];
  return {
    id,
    title: matchTitle(c, id),
    team: c.team,
    opponent: pick(rng, OPPONENTS[id]),
    winP,
    quarters,
    clutch,
    pts,
    reb: Math.max(0, Math.round(posReb + h + rand(rng, -2, 3))),
    ast: Math.max(0, Math.round(posAst * (0.6 + c.stats.iq / 150) + rand(rng, -1, 2))),
  };
}

/** 試合の結果を確定してキャリアに反映する */
export function finishMatch(c: Career, rng: Rng, setup: MatchSetup, playId?: PlayId): MatchResult {
  const sum = (i: 0 | 1) => setup.quarters.reduce((a, x) => a + x[i], 0);
  let a = sum(0);
  let b = sum(1);
  let pts = setup.pts;
  let play: MatchResult['play'] = null;
  let overtime = false;
  let won: boolean;
  if (setup.clutch) {
    const p = setup.clutch.plays.find((x) => x.id === playId) ?? setup.clutch.plays[0];
    const success = rng() < p.p;
    play = { id: p.id, label: p.label, success };
    if (success) {
      a += p.points;
      if (p.id !== 'pass') pts += p.points;
    }
    if (a > b) won = true;
    else if (a < b) won = false;
    else {
      overtime = true;
      won = rng() < setup.winP;
      const oa = randInt(rng, 6, 12);
      a += oa;
      b += oa + (won ? -randInt(rng, 1, 5) : randInt(rng, 1, 5));
    }
  } else won = a > b;
  const final: [number, number] = [a, b];

  const hero = !!play?.success && won;
  const share = pts / Math.max(1, a);
  const mvp = won && (hero || share >= 0.3);
  const extras: string[] = [];
  const isPro = setup.id === 'pro';
  if (!isPro) {
    const before = { t: c.tournament, s: c.scout };
    if (won) {
      c.tournament = clamp(c.tournament + 14 + (mvp ? 4 : 0), 0, 100);
      c.scout = clamp(c.scout + 8 + (hero ? 6 : 0) + (mvp ? 3 : 0), 0, 100);
      c.awards.honors.push(`${c.age}歳 ${setup.title.replace(/ 決勝| 最終戦/, '')} 優勝`);
    } else {
      c.tournament = clamp(c.tournament + 4, 0, 100);
      c.scout = clamp(c.scout + 2 + (share >= 0.3 ? 3 : 0), 0, 100);
    }
    const dt = Math.round(c.tournament - before.t);
    const ds = Math.round(c.scout - before.s);
    if (dt > 0) extras.push(`大会成績 +${dt}`);
    if (ds > 0) extras.push(`スカウト評価 +${ds}`);
  } else if (won) {
    if (c.league === 'nba') {
      c.awards.titles++;
      if (mvp) c.awards.finalsMvp++;
      extras.push('NBA優勝 +1');
      if (mvp) extras.push('ファイナルMVP');
    } else {
      c.awards.proTitles++;
      extras.push('リーグ優勝 +1');
    }
  }
  if (mvp && !isPro) extras.push('大会MVP');

  const rarity: Rarity = won ? (hero ? (isPro ? 'legend' : 'superRare') : isPro ? 'superRare' : 'rare') : 'normal';
  const score = `${final[0]} - ${final[1]}`;
  let title: string;
  let text: string;
  if (won && hero) {
    title = play!.id === 'pass' ? '魂のアシストで逆転勝利！' : 'ブザービーターで逆転勝利！';
    text = `残り5秒、${play!.label}を選択。${play!.id === 'pass' ? '味方のシュートが' : 'ボールは'}リングに吸い込まれた。${score}で${setup.opponent}を下した！`;
  } else if (won && overtime) {
    title = '延長戦を制した！';
    text = `土壇場で同点に追いつき、延長戦の末に${score}で勝利。`;
  } else if (won) {
    title = '優勝！';
    text = `${setup.opponent}を${score}で破り、頂点に立った。${pts}得点の活躍。`;
  } else if (play) {
    title = overtime ? '延長戦の末に惜敗…' : 'あと一歩届かず…';
    text = `最後の${play.label}は${play.success ? '決まったが' : '外れ'}、${score}で敗れた。この悔しさが次の糧になる。`;
  } else {
    title = '準優勝';
    text = `${setup.opponent}に${score}で敗れた。それでも${pts}得点を挙げ、存在感を示した。`;
  }
  pushLog(c, `${setup.title}：${won ? '優勝' : '敗退'}（${score}${mvp ? '・MVP' : ''}）`, rarity);
  advance(c, rng);
  return { setup, won, overtime, final, play, pts, mvp, title, text, extras, rarity };
}
