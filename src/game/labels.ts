// 画面に表示する日本語ラベル
import type { GateId, IconId, Outcome, Position, Rarity, RankId, StageId, StatKey } from './types';

export const STAT_LABELS: Record<StatKey, string> = {
  shooting: 'シュート力',
  dribbling: 'ドリブル',
  speed: 'スピード',
  jump: 'ジャンプ力',
  defense: 'ディフェンス',
  stamina: 'スタミナ',
  iq: 'バスケットボールIQ',
  potential: '潜在能力',
};

export const STAT_SHORT: Record<StatKey, string> = {
  shooting: 'シュート',
  dribbling: 'ドリブル',
  speed: 'スピード',
  jump: 'ジャンプ',
  defense: '守備',
  stamina: 'スタミナ',
  iq: 'IQ',
  potential: '潜在能力',
};

export const STAT_ORDER: StatKey[] = [
  'shooting',
  'dribbling',
  'speed',
  'jump',
  'defense',
  'stamina',
  'iq',
  'potential',
];

export const POSITION_LABELS: Record<Position, string> = {
  PG: 'ポイントガード',
  SG: 'シューティングガード',
  SF: 'スモールフォワード',
  PF: 'パワーフォワード',
  C: 'センター',
};

export const POSITION_NOTES: Record<Position, string> = {
  PG: '司令塔。ドリブルとIQが重要',
  SG: '得点役。シュート力が重要',
  SF: '万能型。バランスが重要',
  PF: 'インサイドの要。守備とジャンプ力',
  C: 'ゴール下の支配者。高さと守備',
};

export const ICON_LABELS: Record<IconId, string> = {
  BALL: 'ボール',
  SHOES: 'シューズ',
  TRAINING: 'トレーニング',
  TROPHY: 'トロフィー',
  SCOUT: 'スカウト',
  CONTRACT: '契約',
  DRAFT: 'ドラフト',
  CROWN: '王冠',
};

export const ICON_NOTES: Record<IconId, string> = {
  BALL: 'シュート力アップ',
  SHOES: 'スピード・ジャンプ力アップ',
  TRAINING: '能力アップ・練習実績',
  TROPHY: '大会での好成績',
  SCOUT: '強豪校・プロからの注目',
  CONTRACT: 'プロ契約・年俸',
  DRAFT: 'NBAスカウトの評価',
  CROWN: 'スター選手への道',
};

export const RARITY_LABELS: Record<Rarity, string> = {
  normal: '通常',
  rare: 'レア',
  superRare: '激レア',
  legend: '伝説',
  mythic: '神話',
};

export const STAGE_LABELS: Record<StageId, { title: string; sub: string; ages: string }> = {
  child: { title: '少年時代', sub: 'ボールとの出会い', ages: '10〜12歳' },
  junior: { title: '中学時代', sub: '才能が試される3年間', ages: '13〜15歳' },
  high: { title: '高校時代', sub: '全国の舞台へ', ages: '16〜18歳' },
  path: { title: '進路選択', sub: 'プロへの分かれ道', ages: '18〜22歳' },
  lowPath: { title: '進路選択', sub: 'それでもバスケは続く', ages: '18〜22歳' },
  pro: { title: 'プロ時代', sub: '夢の舞台へ', ages: '22歳〜' },
};

export const GATE_LABELS: Record<GateId, { title: string; sub: string; pass: string; fail: string }> = {
  g1: {
    title: '強豪高校への選抜',
    sub: '15歳 ― 運命のセレクション',
    pass: '強豪高校から推薦が届いた！',
    fail: '強豪校の推薦は届かなかった…',
  },
  g2: {
    title: '次のステージへの選抜',
    sub: '18歳 ― 強豪大学・海外の目',
    pass: '強豪大学・海外・プロから声がかかった！',
    fail: '上のステージからの誘いはなかった…',
  },
  elite: {
    title: 'リーグでの活躍判定',
    sub: '22歳 ― 4年間の集大成',
    pass: 'リーグを代表する選手として名を残した！',
    fail: '最後まで仲間とバスケをやり切った',
  },
  g3: {
    title: 'プロ候補への選抜',
    sub: '22歳 ― プロの扉',
    pass: 'プロ候補として指名リストに入った！',
    fail: 'プロの扉は開かなかった…',
  },
  g4: {
    title: 'NBAドラフト',
    sub: '22歳 ― 夢の舞台への最終選抜',
    pass: 'NBAドラフト指名！',
    fail: 'NBAからの指名はなかった…',
  },
};

export const OUTCOME_LABELS: Record<Outcome, string> = {
  nba: 'NBA選手',
  overseas: '海外プロ選手',
  domestic: '国内プロ選手',
  elite: '大学・強豪チームで活躍',
  general: '高校・大学で活躍',
  other: 'プロになれず引退',
};

export const RANK_LABELS: Record<RankId, { name: string; desc: string; color: string }> = {
  HALL_OF_FAME: { name: '殿堂入り', desc: 'バスケットボールの歴史に永遠に名を刻んだ', color: '#ffd76a' },
  NBA_LEGEND: { name: 'NBA伝説の選手', desc: '時代を代表する伝説となった', color: '#ffc65c' },
  NBA_SUPERSTAR: { name: 'NBAスーパースター', desc: 'リーグの顔として君臨した', color: '#c79bff' },
  NBA_STAR: { name: 'NBAスター選手', desc: '世界最高峰で輝きを放った', color: '#7fb4ff' },
  NBA_PLAYER: { name: 'NBA選手', desc: '世界最高峰のコートに立った', color: '#6fd3ff' },
  INTERNATIONAL_STAR: { name: '海外で輝くスター', desc: '海を越えてプロとして活躍した', color: '#5ee0b8' },
  PROFESSIONAL_PLAYER: { name: 'プロ選手', desc: 'プロのコートで戦い抜いた', color: '#9fe07a' },
  COLLEGE_LEGEND: { name: '大学バスケの伝説', desc: '学生バスケ界にその名を残した', color: '#f2a65a' },
  STUDENT_STANDOUT: { name: '学生バスケで活躍', desc: '仲間と共にコートで輝いた', color: '#e6d3b3' },
  CAREER_ENDED: { name: '選手生活終了', desc: 'バスケで得た日々は、次の人生の力になる', color: '#b8c0cc' },
};

export const RANK_ORDER: RankId[] = [
  'HALL_OF_FAME',
  'NBA_LEGEND',
  'NBA_SUPERSTAR',
  'NBA_STAR',
  'NBA_PLAYER',
  'INTERNATIONAL_STAR',
  'PROFESSIONAL_PLAYER',
  'COLLEGE_LEGEND',
  'STUDENT_STANDOUT',
  'CAREER_ENDED',
];

export function fmtPct(p: number, digits = 1): string {
  if (p > 0 && p < 0.001) return `${(p * 100).toFixed(3)}%`;
  if (p > 0 && p < 0.01) return `${(p * 100).toFixed(2)}%`;
  return `${(p * 100).toFixed(digits)}%`;
}

export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString('ja-JP');
}

export const GROWTH_TYPE_LABELS = {
  early: { name: '早熟タイプ', desc: '11〜13歳に成長期。早く伸びるが、衰えも早い' },
  normal: { name: '普通タイプ', desc: '13〜16歳に成長期' },
  late: { name: '晩成タイプ', desc: '16〜20歳に成長期。遅咲きだが、長く活躍できる' },
} as const;
