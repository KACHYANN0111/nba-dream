import { Download, History, Home, RotateCcw, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../game/audio';
import { canvasToBlob, draftText, drawCard, titleList } from '../game/card';
import { OUTCOME_LABELS, POSITION_LABELS, RANK_LABELS } from '../game/labels';
import type { CareerRecord } from '../game/storage';
import type { Rarity, RankId } from '../game/types';
import { RarityEffect } from './Effects';

interface Props {
  record: CareerRecord;
  isBest?: boolean;
  saveError?: boolean;
  replay?: boolean; // 記録から開いた場合は演出を省略
  onAgain: () => void;
  onRecords: () => void;
  onHome: () => void;
}

const RANK_RARITY: Record<RankId, Rarity> = {
  HALL_OF_FAME: 'mythic',
  NBA_LEGEND: 'mythic',
  NBA_SUPERSTAR: 'legend',
  NBA_STAR: 'legend',
  NBA_PLAYER: 'legend',
  INTERNATIONAL_STAR: 'superRare',
  PROFESSIONAL_PLAYER: 'superRare',
  COLLEGE_LEGEND: 'rare',
  STUDENT_STANDOUT: 'normal',
  CAREER_ENDED: 'normal',
};

const STEP_MS = [1300, 1500, 1500, 2600, 1900, 2200, 2600];
const LAST = 7;

function useCountUp(target: number, active: boolean, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [target, active, ms]);
  return active ? v : 0;
}

export function ResultsScreen({ record: r, isBest, saveError, replay, onAgain, onRecords, onHome }: Props) {
  const [step, setStep] = useState(replay ? LAST : 0);
  const [cardUrl, setCardUrl] = useState<string>('');
  const [fx, setFx] = useState({ rarity: 'normal' as Rarity, n: 0 });
  const [msg, setMsg] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rank = RANK_LABELS[r.rank];

  useEffect(() => {
    if (step >= LAST) return;
    const t = window.setTimeout(() => setStep((s) => s + 1), STEP_MS[step]);
    return () => window.clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (step > 0 && step < LAST) {
      const down = () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      const t1 = window.setTimeout(down, 80);
      const t2 = window.setTimeout(down, 900);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    if (step === LAST) window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (step === 3 || step === 4) sfx.click();
    if (step === 5) sfx.result('rare');
    if (step === 6) {
      const rr = RANK_RARITY[r.rank];
      sfx.result(rr);
      setFx((f) => ({ rarity: rr, n: f.n + 1 }));
    }
  }, [step, r.rank]);

  useEffect(() => {
    let alive = true;
    void drawCard(r).then((c) => {
      if (!alive) return;
      canvasRef.current = c;
      setCardUrl(c.toDataURL('image/png'));
    });
    return () => {
      alive = false;
    };
  }, [r]);

  const skip = () => {
    if (step < LAST) setStep(LAST);
  };

  const fileName = `nba-dream-${r.name.replace(/\s+/g, '')}.png`;

  const download = async () => {
    const c = canvasRef.current;
    if (!c) return setMsg('カード画像を準備中です。少し待ってからもう一度お試しください。');
    const blob = await canvasToBlob(c);
    if (!blob) return setMsg('画像の作成に失敗しました。');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMsg('画像を保存しました。スマートフォンでは画像を長押しして保存することもできます。');
  };

  const shareText = `NBA DREAMで「${r.name}」の選手人生を終えた！\n最終評価：${rank.name}\nキャリア合計ポイント：${r.score.toLocaleString('ja-JP')}\n#NBADREAM`;
  const shareUrl = 'https://nba-dream.pages.dev/';

  const share = async () => {
    const c = canvasRef.current;
    try {
      if (c && navigator.canShare) {
        const blob = await canvasToBlob(c);
        if (blob) {
          const file = new File([blob], fileName, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], text: `${shareText}\n${shareUrl}` });
            return;
          }
        }
      }
      if (navigator.share) {
        await navigator.share({ text: shareText, url: shareUrl });
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener');
  };

  const titles = titleList(r.awards);
  const gotTitles = titles.filter((t) => t.got);

  return (
    <div className={`screen results results--s${step}`} onClick={skip}>
      <RarityEffect rarity={fx.rarity} trigger={fx.n} />
      {step < LAST && (
        <button className="results__skip" onClick={skip}>
          スキップ
        </button>
      )}

      {step < LAST ? (
        <div className="reveal">
          <p className="reveal__eyebrow">選手人生・最終結果</p>
          <h1 className="reveal__name">{r.name}</h1>
          <p className="reveal__meta">
            {POSITION_LABELS[r.position]} ／ {r.height}cm ／ 背番号 {r.number}
          </p>
          {step >= 1 && (
            <p className="reveal__line fade-up">
              {r.retireAge}歳、現役引退を発表 ― {r.careerYears}年のバスケットボール人生に幕
            </p>
          )}
          {step >= 2 && (
            <div className="reveal__team fade-up">
              <span>最終所属チーム</span>
              <strong>{r.team}</strong>
              <em>
                ドラフト：{draftText(r)} ／ 到達：{OUTCOME_LABELS[r.outcome]}
              </em>
            </div>
          )}
          {step >= 3 && <StatsReveal r={r} />}
          {step >= 4 && (
            <div className="reveal__titles fade-up">
              {gotTitles.length ? (
                gotTitles.map((t) => (
                  <span key={t.label} className="title-chip is-got">
                    {t.label}
                    {t.label !== '殿堂入り' && ` ×${t.count}`}
                  </span>
                ))
              ) : (
                <span className="title-chip">NBAタイトル 未獲得</span>
              )}
            </div>
          )}
          {step >= 5 && <ScoreReveal score={r.score} />}
          {step >= 6 && (
            <div className="rank-reveal" style={{ ['--rank' as string]: rank.color }}>
              <span>最終評価</span>
              <strong>{rank.name}</strong>
              <em>{rank.desc}</em>
            </div>
          )}
        </div>
      ) : (
        <div className="results__final" onClick={(e) => e.stopPropagation()}>
          <p className="reveal__eyebrow">選手人生・最終結果</p>
          {isBest && <p className="best-badge">自己ベスト更新！</p>}
          <div className="card-wrap" style={{ ['--rank' as string]: rank.color }}>
            {cardUrl ? <img src={cardUrl} alt={`${r.name}の選手カード`} className="card-img" /> : <div className="card-img card-img--loading">カードを作成中…</div>}
          </div>

          <div className="results__actions">
            <button className="btn btn--gold" onClick={download}>
              <Download size={18} /> 画像を保存
            </button>
            <button className="btn btn--ghost" onClick={share}>
              <Share2 size={18} /> シェア
            </button>
          </div>
          {msg && <p className="muted small center">{msg}</p>}
          {saveError && <p className="error">記録を保存できませんでした（ブラウザの保存領域を確認してください）。</p>}

          <section className="panel results__detail">
            <h3>通算成績</h3>
            <div className="kv-grid">
              <KV k="通算得点" v={r.totals.points} />
              <KV k="通算リバウンド" v={r.totals.rebounds} />
              <KV k="通算アシスト" v={r.totals.assists} />
              <KV k="通算スティール" v={r.totals.steals} />
              <KV k="通算ブロック" v={r.totals.blocks} />
              <KV k="出場試合数（全カテゴリー）" v={r.totals.games} />
              <KV k="NBA出場試合数" v={r.totals.nbaGames} />
              <KV k="NBA在籍年数" v={r.totals.nbaSeasons} unit="年" />
              <KV k="NBA優勝回数" v={r.awards.titles} unit="回" />
              <KV k="MVP受賞回数" v={r.awards.mvp} unit="回" />
              <KV k="オールスター選出" v={r.awards.allStar} unit="回" />
              <KV k="年俸総額" v={r.salary} unit="万ドル" />
            </div>
            <h3>獲得タイトル</h3>
            <ul className="title-list">
              {titles.map((t) => (
                <li key={t.label} className={t.got ? 'is-got' : ''}>
                  <span>{t.label}</span>
                  <strong>{t.got ? (t.label === '殿堂入り' ? '選出' : `${t.count}回`) : '未獲得'}</strong>
                </li>
              ))}
            </ul>
            {r.awards.honors.length > 0 && (
              <>
                <h3>その他の実績</h3>
                <ul className="honor-list">
                  {r.awards.honors.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                  {r.awards.proTitles > 0 && <li>プロリーグ優勝 {r.awards.proTitles}回</li>}
                </ul>
              </>
            )}
            {r.outcome !== 'nba' && (
              <p className="muted small">
                NBA選手への到達率は約0.3%。選抜の確率は能力・実績・進路で変わります。違うポジションや選択で、次の人生に挑戦しよう。
              </p>
            )}
          </section>

          <div className="results__actions results__actions--bottom">
            <button className="btn btn--primary btn--xl" onClick={onAgain}>
              <RotateCcw size={20} /> もう一度プレイする
            </button>
            <div className="title__row">
              <button className="btn btn--ghost" onClick={onRecords}>
                <History size={18} /> 記録を見る
              </button>
              <button className="btn btn--ghost" onClick={onHome}>
                <Home size={18} /> タイトルへ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KV({ k, v, unit }: { k: string; v: number; unit?: string }) {
  return (
    <div className="kv">
      <span>{k}</span>
      <strong>
        {v.toLocaleString('ja-JP')}
        {unit && <small>{unit}</small>}
      </strong>
    </div>
  );
}

function StatsReveal({ r }: { r: CareerRecord }) {
  const items: [string, number][] = [
    ['通算得点', r.totals.points],
    ['通算リバウンド', r.totals.rebounds],
    ['通算アシスト', r.totals.assists],
    ['通算スティール', r.totals.steals],
    ['通算ブロック', r.totals.blocks],
    ['NBA出場試合', r.totals.nbaGames],
  ];
  return (
    <div className="reveal__stats fade-up">
      {items.map(([k, v], i) => (
        <CountCell key={k} label={k} value={v} delay={i * 120} />
      ))}
    </div>
  );
}

function CountCell({ label, value, delay }: { label: string; value: number; delay: number }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setGo(true), delay);
    return () => window.clearTimeout(t);
  }, [delay]);
  const v = useCountUp(value, go, 1200);
  return (
    <div className="count-cell">
      <span>{label}</span>
      <strong>{v.toLocaleString('ja-JP')}</strong>
    </div>
  );
}

function ScoreReveal({ score }: { score: number }) {
  const v = useCountUp(score, true, 1500);
  return (
    <div className="score-reveal fade-up">
      <span>キャリア合計ポイント</span>
      <strong>{v.toLocaleString('ja-JP')}</strong>
    </div>
  );
}
