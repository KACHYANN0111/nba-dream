// ===== 型定義（内部名は英語、画面表示は labels.ts で日本語化） =====

export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';
export type Hand = 'right' | 'left';
export type StatKey =
  | 'shooting'
  | 'dribbling'
  | 'speed'
  | 'jump'
  | 'defense'
  | 'stamina'
  | 'iq'
  | 'potential';
export type Stats = Record<StatKey, number>;

export type IconId =
  | 'BALL'
  | 'SHOES'
  | 'TRAINING'
  | 'TROPHY'
  | 'SCOUT'
  | 'CONTRACT'
  | 'DRAFT'
  | 'CROWN';

export type Rarity = 'normal' | 'rare' | 'superRare' | 'legend' | 'mythic';
export type StageId = 'child' | 'junior' | 'high' | 'path' | 'lowPath' | 'pro';
export type GateId = 'g1' | 'g2' | 'elite' | 'g3' | 'g4';
export type PathId = 'college' | 'overseas' | 'pro';
export type LowPathId = 'univ' | 'club';
export type Outcome = 'nba' | 'overseas' | 'domestic' | 'elite' | 'general' | 'other';
export type League = 'amateur' | 'nba' | 'overseas' | 'domestic';
export type ProPhase = 'rookie' | 'growth' | 'prime' | 'veteran';
export type ComboKind = 'single' | 'pair' | 'triple';

export type RankId =
  | 'HALL_OF_FAME'
  | 'NBA_LEGEND'
  | 'NBA_SUPERSTAR'
  | 'NBA_STAR'
  | 'NBA_PLAYER'
  | 'INTERNATIONAL_STAR'
  | 'PROFESSIONAL_PLAYER'
  | 'COLLEGE_LEGEND'
  | 'STUDENT_STANDOUT'
  | 'CAREER_ENDED';

export type ChoiceId = 'childClub' | 'juniorScout' | 'highFocus' | 'path' | 'lowPath' | 'proMove';

export interface Profile {
  name: string;
  position: Position;
  height: number; // 成人時の身長（cm）
  hand: Hand;
  number: number; // 背番号
}

export type Step =
  | { kind: 'stage'; stage: StageId }
  | { kind: 'spin'; age: number; theme: string; phase?: ProPhase; seasons?: number }
  | { kind: 'choice'; id: ChoiceId }
  | { kind: 'gate'; gate: GateId }
  | { kind: 'match'; id: MatchId };

export type MatchId = 'child' | 'junior' | 'high' | 'path' | 'lowPath' | 'pro';
export type PlayId = 'three' | 'drive' | 'pass';

export interface MatchPlay {
  id: PlayId;
  label: string;
  desc: string;
  p: number; // 成功確率
  points: 2 | 3;
}

/** 試合の準備（試合前〜勝負所まで） */
export interface MatchSetup {
  id: MatchId;
  title: string;
  team: string;
  opponent: string;
  winP: number; // 事前の勝率の目安
  quarters: [number, number][]; // 各クォーターの得点（勝負所がある場合、第4Qは残り5秒時点）
  clutch: { deficit: number; plays: MatchPlay[] } | null;
  pts: number;
  reb: number;
  ast: number;
}

export interface MatchResult {
  setup: MatchSetup;
  won: boolean;
  overtime: boolean;
  final: [number, number];
  play: { id: PlayId; label: string; success: boolean } | null;
  pts: number;
  mvp: boolean;
  title: string;
  text: string;
  extras: string[];
  rarity: Rarity;
}

export interface Totals {
  seasons: number;
  games: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  nbaGames: number;
  nbaSeasons: number;
  proSeasons: number;
}

export interface Awards {
  mvp: number;
  titles: number; // NBA優勝
  finalsMvp: number;
  scoringTitles: number;
  allStar: number;
  hof: boolean;
  proTitles: number; // NBA以外のプロリーグ優勝
  honors: string[]; // その他の実績（大会優勝など）
}

export interface LogEntry {
  age: number;
  text: string;
  rarity: Rarity;
}

export interface Mods {
  growth: number; // 成長率倍率
  g3: number; // プロ候補選抜への補正（z値）
  g4: number; // NBA指名への補正（z値）
  overseas: number; // 海外プロ契約への補正（z値）
  elite: number; // 大学活躍判定への補正（z値）
  titleBonus: number; // 優勝確率への加算
  statBonus: number; // プロ成績倍率
  salaryMult: number;
}

export type GrowthType = 'early' | 'normal' | 'late';

export interface Career {
  id: string;
  profile: Profile;
  age: number;
  stage: StageId;
  queue: Step[];
  stats: Stats;
  initialPotential: number;
  growthType: GrowthType; // 成長タイプ（最初の成長期で判明）
  spurts: number[]; // 成長期が来た年齢
  rush: number; // 成長期ラッシュの連続回数（0 = ラッシュ中ではない）
  rushNext: boolean; // 次の年もラッシュが継続するか
  height: number; // 現在の身長（cm）。成長が終わると profile.height（成長後の身長）になる
  tournament: number; // 大会実績 0-100
  scout: number; // スカウト評価 0-100
  practice: number; // 練習実績 0-100
  track: Partial<Record<GateId, boolean>>;
  gateProbs: Partial<Record<GateId, number>>;
  path: PathId | null;
  lowPath: LowPathId | null;
  mods: Mods;
  league: League;
  team: string;
  teamHistory: string[];
  draft: { round: number; pick: number } | null;
  outcome: Outcome | null;
  totals: Totals;
  awards: Awards;
  salary: number; // 通算年俸（万ドル）
  peakRating: number;
  log: LogEntry[];
  recentEvents: string[];
  choices: Partial<Record<ChoiceId, string>>;
  spins: number;
  finished: boolean;
}

/** リール1つ分の効果（画面表示用） */
export interface ReelEffect {
  label: string;
  value: number;
  unit?: string;
}

export interface SpinResult {
  reels: IconId[];
  reelEffects: ReelEffect[][];
  icon: IconId;
  kind: ComboKind;
  rarity: Rarity;
  title: string;
  text: string;
  deltas: Partial<Stats>;
  extras: string[];
  age: number;
  theme: string;
  /** この年に成長期が来たか（first = 初めての成長期でタイプ判明） */
  spurt?: { first: boolean; type: GrowthType; gains: number; rush: number; continues: boolean };
  heightGain?: number; // この1年で伸びた身長（cm）
}

export interface GateResult {
  gate: GateId;
  probability: number;
  passed: boolean;
  reels: IconId[];
  rarity: Rarity;
  title: string;
  text: string;
  extras: string[];
}

export interface ChoiceOption {
  id: string;
  label: string;
  merit: string;
  demerit: string;
}

export interface ChoiceDef {
  id: ChoiceId;
  title: string;
  description: string;
  options: ChoiceOption[];
}

export interface ChoiceResult {
  text: string;
  deltas: Partial<Stats>;
  extras: string[];
}
