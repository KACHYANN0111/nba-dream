// 最終選手カードを Canvas で描画（PNG保存用・表示用で同じ画像）
import { OUTCOME_LABELS, POSITION_LABELS, RANK_LABELS } from './labels';
import type { CareerRecord } from './storage';
import type { Awards } from './types';

export interface TitleItem {
  label: string;
  count: number;
  got: boolean;
}

/** 獲得タイトル一覧（NBA主要タイトル） */
export function titleList(a: Awards): TitleItem[] {
  return [
    { label: 'NBA MVP', count: a.mvp, got: a.mvp > 0 },
    { label: 'NBAチャンピオン', count: a.titles, got: a.titles > 0 },
    { label: 'ファイナルMVP', count: a.finalsMvp, got: a.finalsMvp > 0 },
    { label: '得点王', count: a.scoringTitles, got: a.scoringTitles > 0 },
    { label: 'オールスター', count: a.allStar, got: a.allStar > 0 },
    { label: '殿堂入り', count: a.hof ? 1 : 0, got: a.hof },
  ];
}

export function draftText(r: CareerRecord): string {
  if (r.draft) return `${r.draft.round}巡目 全体${r.draft.pick}位`;
  return '指名なし';
}

const W = 1080;
const H = 1500;

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const NUM = 'Oswald, "Noto Sans JP", sans-serif';

export async function ensureFonts() {
  if (!('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load(`900 60px "Noto Sans JP"`, '選手人生殿堂入り'),
      document.fonts.load(`700 40px "Noto Sans JP"`, '通算得点'),
      document.fonts.load(`700 60px Oswald`, '0123456789'),
    ]);
  } catch {
    /* フォントが読めなくても描画は続ける */
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: number, family: string) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 16) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function drawCard(r: CareerRecord): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rank = RANK_LABELS[r.rank];
  const accent = rank.color;

  // 背景
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b1222');
  bg.addColorStop(0.55, '#05070d');
  bg.addColorStop(1, '#120b05');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 光
  const glow = ctx.createRadialGradient(W * 0.75, 260, 20, W * 0.75, 260, 700);
  glow.addColorStop(0, hexA(accent, 0.45));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // コートライン
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, H + 120, 520, Math.PI, 2 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H + 120, 240, Math.PI, 2 * Math.PI);
  ctx.stroke();
  ctx.strokeRect(W / 2 - 160, H - 400, 320, 420);

  // 枠
  ctx.strokeStyle = hexA(accent, 0.9);
  ctx.lineWidth = 6;
  roundRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  roundRect(ctx, 44, 44, W - 88, H - 88, 28);
  ctx.stroke();

  // ヘッダー
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 34px ${NUM}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('NBA DREAM', 80, 112);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `500 26px ${JP}`;
  ctx.textAlign = 'right';
  ctx.fillText('選手人生・最終結果', W - 80, 110);
  ctx.textAlign = 'left';

  // 背番号（大）
  ctx.fillStyle = hexA(accent, 0.16);
  ctx.font = `700 420px ${NUM}`;
  ctx.textAlign = 'right';
  ctx.fillText(String(r.number), W - 60, 520);
  ctx.textAlign = 'left';

  // ランク
  ctx.fillStyle = accent;
  fitText(ctx, rank.name, W - 160, 92, 900, JP);
  ctx.fillText(rank.name, 80, 250);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `500 30px ${JP}`;
  ctx.fillText(rank.desc, 80, 302);

  // 名前
  ctx.fillStyle = '#ffffff';
  fitText(ctx, r.name, W - 160, 120, 900, JP);
  ctx.fillText(r.name, 80, 450);
  ctx.font = `700 34px ${JP}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`${POSITION_LABELS[r.position]}  ／  ${r.height}cm  ／  背番号 ${r.number}`, 80, 510);

  // 所属など
  const info: [string, string][] = [
    ['最終所属', r.team],
    ['ドラフト', draftText(r)],
    ['キャリア', `${r.careerYears}年（${r.retireAge}歳で引退）`],
    ['到達', OUTCOME_LABELS[r.outcome]],
  ];
  let y = 580;
  for (const [k, v] of info) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = `500 26px ${JP}`;
    ctx.fillText(k, 80, y);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, v, W - 320, 32, 700, JP);
    ctx.fillText(v, 240, y);
    y += 50;
  }

  // 成績グリッド
  const t = r.totals;
  const cells: [string, number][] = [
    ['通算得点', t.points],
    ['通算リバウンド', t.rebounds],
    ['通算アシスト', t.assists],
    ['通算スティール', t.steals],
    ['通算ブロック', t.blocks],
    ['NBA出場試合', t.nbaGames],
  ];
  const gx = 80;
  const gy = 800;
  const cw = (W - 160 - 40) / 3;
  const ch = 130;
  cells.forEach(([label, v], i) => {
    const x = gx + (i % 3) * (cw + 20);
    const yy = gy + Math.floor(i / 3) * (ch + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, yy, cw, ch, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `500 24px ${JP}`;
    ctx.fillText(label, x + 22, yy + 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 54px ${NUM}`;
    ctx.fillText(v.toLocaleString('ja-JP'), x + 22, yy + 104);
  });

  // タイトル
  const titles = titleList(r.awards).filter((x) => x.got);
  let tx = 80;
  let ty = 1150;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `500 26px ${JP}`;
  ctx.fillText('獲得タイトル', 80, ty - 18);
  const chips = titles.length
    ? titles.map((x) => (x.label === '殿堂入り' ? '殿堂入り' : `${x.label} ×${x.count}`))
    : r.awards.honors.length
      ? r.awards.honors.slice(-3).map((h) => h.replace(/^\d+歳 /, ''))
      : ['NBAタイトルなし'];
  ctx.font = `700 28px ${JP}`;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 44;
    if (tx + w > W - 80) {
      tx = 80;
      ty += 64;
    }
    ctx.fillStyle = titles.length ? hexA(accent, 0.22) : 'rgba(255,255,255,0.08)';
    roundRect(ctx, tx, ty, w, 50, 25);
    ctx.fill();
    ctx.fillStyle = titles.length ? accent : 'rgba(255,255,255,0.8)';
    ctx.fillText(chip, tx + 22, ty + 35);
    tx += w + 14;
  }

  // スコア
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `500 28px ${JP}`;
  ctx.fillText('キャリア合計ポイント', 80, 1345);
  ctx.fillStyle = accent;
  ctx.font = `700 120px ${NUM}`;
  ctx.fillText(r.score.toLocaleString('ja-JP'), 74, 1450);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = `500 22px ${JP}`;
  const d = new Date(r.date);
  ctx.fillText(`${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, W - 80, 1445);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.font = `500 18px ${JP}`;
  ctx.fillText('非公式ファンゲーム・チーム名と選手は架空です', W - 80, 1405);
  ctx.textAlign = 'left';
  return canvas;
}

function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}
