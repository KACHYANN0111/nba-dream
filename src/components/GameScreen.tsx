import { ArrowLeft, ScrollText, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx, unlockAudio } from '../game/audio';
import { CHOICES } from '../game/choices';
import { acknowledgeStage, choose, currentStep, gateProbability, runGate, spin } from '../game/engine';
import {
  GATE_LABELS,
  POSITION_LABELS,
  RARITY_LABELS,
  STAGE_LABELS,
  STAT_LABELS,
  STAT_ORDER,
  fmtPct,
} from '../game/labels';
import { defaultRng } from '../game/rng';
import { gateBreakdown, gradeOf, overall } from '../game/selection';
import type { Settings } from '../game/storage';
import type { Career, ChoiceResult, GateResult, IconId, Rarity, ReelEffect, SpinResult, StageId } from '../game/types';
import { DraftReveal, RarityEffect } from './Effects';
import { SlotMachine } from './SlotMachine';

type View =
  | { type: 'spin'; res: SpinResult }
  | { type: 'choice'; res: ChoiceResult; label: string }
  | { type: 'gate'; res: GateResult };

interface Props {
  initial: Career;
  settings: Settings;
  onToggleMute: () => void;
  onQuit: () => void;
  onFinish: (c: Career) => void;
}

const PROGRESS: { id: StageId; label: string }[] = [
  { id: 'child', label: '少年' },
  { id: 'junior', label: '中学' },
  { id: 'high', label: '高校' },
  { id: 'path', label: '進路' },
  { id: 'pro', label: 'プロ' },
];

const rng = defaultRng;

export function GameScreen({ initial, settings, onToggleMute, onQuit, onFinish }: Props) {
  const [career, setCareer] = useState<Career>(initial);
  const [view, setView] = useState<View | null>(null);
  const [reels, setReels] = useState<IconId[]>(['BALL', 'TROPHY', 'CROWN']);
  const [spinKey, setSpinKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [fx, setFx] = useState<{ rarity: Rarity; n: number }>({ rarity: 'normal', n: 0 });
  const [draft, setDraft] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [prev, setPrev] = useState<Career | null>(null);
  const [reelEffects, setReelEffects] = useState<ReelEffect[][] | undefined>(undefined);
  const [slotVariant, setSlotVariant] = useState<'normal' | 'gate' | 'draft'>('normal');
  const pending = useRef<{ career: Career; view: View } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const step = currentStep(career);
  const fast = settings.fast;
  const stopTimes = slotVariant === 'normal' ? (fast ? [260, 380, 520] : [520, 780, 1050]) : fast ? [500, 900, 1500] : [900, 1600, 2900];

  useEffect(() => {
    if (view && window.innerWidth < 900) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [view]);

  const celebrate = (r: Rarity) => {
    sfx.result(r);
    setFx((f) => ({ rarity: r, n: f.n + 1 }));
  };

  const doSpin = () => {
    if (busy || step?.kind !== 'spin') return;
    unlockAudio();
    const next = structuredClone(career);
    const res = spin(next, rng);
    pending.current = { career: next, view: { type: 'spin', res } };
    setSlotVariant('normal');
    setReels(res.reels);
    setReelEffects(res.reelEffects);
    setBusy(true);
    setSpinKey((k) => k + 1);
  };

  const doGate = () => {
    if (busy || step?.kind !== 'gate') return;
    unlockAudio();
    const next = structuredClone(career);
    const res = runGate(next, rng);
    pending.current = { career: next, view: { type: 'gate', res } };
    setSlotVariant(res.gate === 'g4' ? 'draft' : 'gate');
    setReels(res.reels);
    setReelEffects(undefined);
    setBusy(true);
    sfx.drumroll(fast ? 1.4 : 2.8);
    setSpinKey((k) => k + 1);
  };

  const onSlotDone = () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    setBusy(false);
    if (p.view.type === 'gate' && p.view.res.gate === 'g4' && p.view.res.passed) {
      setPrev(career);
      setCareer(p.career);
      setView(p.view);
      setDraft(true);
      sfx.result('legend');
      return;
    }
    setPrev(career);
    setCareer(p.career);
    setView(p.view);
    const r = p.view.type === 'spin' ? p.view.res.rarity : p.view.type === 'gate' ? p.view.res.rarity : 'normal';
    if (p.view.type === 'gate' && !p.view.res.passed) {
      sfx.fail();
      if (r !== 'normal') setFx((f) => ({ rarity: r, n: f.n + 1 }));
    } else celebrate(r);
  };

  const doChoice = (optionId: string, label: string) => {
    unlockAudio();
    sfx.choice();
    const next = structuredClone(career);
    const res = choose(next, optionId, rng);
    setPrev(career);
    setCareer(next);
    setView({ type: 'choice', res, label });
  };

  const doStage = () => {
    unlockAudio();
    sfx.click();
    const next = structuredClone(career);
    acknowledgeStage(next, rng);
    setCareer(next);
    setView(null);
  };

  const quit = () => {
    if (window.confirm('キャリアを中断してタイトルに戻りますか？\nこの選手の記録は保存されません。')) onQuit();
  };

  // メインボタン
  let action: { label: string; onClick: () => void; tone?: string } | null = null;
  if (busy) action = { label: '…', onClick: () => {} };
  else if (career.finished) action = { label: '結果発表へ', onClick: () => onFinish(career), tone: 'gold' };
  else if (view && step?.kind !== 'spin') action = { label: '次へ', onClick: () => setView(null) };
  else if (step?.kind === 'spin') action = { label: 'スピン', onClick: doSpin };
  else if (step?.kind === 'gate') action = { label: '運命のスピン', onClick: doGate, tone: 'gold' };

  const stageForProgress = career.stage === 'lowPath' ? 'path' : career.stage;
  const stageIdx = PROGRESS.findIndex((p) => p.id === stageForProgress);
  const themeLabel =
    step?.kind === 'spin'
      ? step.phase
        ? step.phase === 'veteran'
          ? `${step.theme}（引退まで）`
          : `${step.theme}（${step.seasons}シーズン）`
        : `${step.age}歳 ― ${step.theme}`
      : step?.kind === 'gate'
        ? GATE_LABELS[step.gate].sub
        : view?.type === 'spin'
          ? `${view.res.age}歳 ― ${view.res.theme}`
          : career.finished
            ? 'キャリア終了'
            : STAGE_LABELS[career.stage].title;

  const compare = view && view.type !== 'gate' ? prev : null;
  const rows = compare ? changeRows(compare, career) : [];

  const showChoice = !busy && !view && step?.kind === 'choice';
  const showGate = !busy && !view && step?.kind === 'gate';
  const showStage = !busy && !view && step?.kind === 'stage';

  return (
    <div className="screen game">
      <RarityEffect rarity={fx.rarity} trigger={fx.n} />
      {draft && career.draft && (
        <DraftReveal
          team={career.team}
          pick={career.draft.pick}
          round={career.draft.round}
          onClose={() => {
            setDraft(false);
            setFx((f) => ({ rarity: 'legend', n: f.n + 1 }));
          }}
        />
      )}

      <header className="game__head">
        <button className="icon-btn" onClick={quit} aria-label="中断してタイトルへ">
          <ArrowLeft size={22} />
        </button>
        <div className="game__who">
          <strong>{career.profile.name}</strong>
          <span>
            {career.age}歳 ・ {POSITION_LABELS[career.profile.position]} ・ #{career.profile.number}
          </span>
        </div>
        <button className="icon-btn" onClick={() => setShowLog(true)} aria-label="キャリア年表">
          <ScrollText size={20} />
        </button>
        <button className="icon-btn" onClick={onToggleMute} aria-label={settings.muted ? 'ミュート解除' : 'ミュート'}>
          {settings.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </header>

      <div className="progress" aria-label="キャリアの進行">
        {PROGRESS.map((p, i) => (
          <div key={p.id} className={`progress__item ${i < stageIdx ? 'is-done' : ''} ${i === stageIdx ? 'is-now' : ''}`}>
            <span className="progress__bar" />
            <span className="progress__label">{p.label}</span>
          </div>
        ))}
      </div>

      <div className="game__layout">
        <main className="game__main">
          <div className="team-line">
            <span>所属</span>
            <strong>{career.team}</strong>
          </div>
          <p className="theme-label" key={themeLabel}>
            {themeLabel}
          </p>
          <SlotMachine
            reels={reels}
            spinKey={spinKey}
            stopTimes={stopTimes}
            variant={slotVariant}
            highlight={!busy && view?.type === 'spin' && view.res.kind === 'triple'}
            effects={reelEffects}
            onDone={onSlotDone}
          />

          <div className="stage-area" ref={resultRef}>
            {view?.type === 'spin' && <SpinCard res={view.res} rows={rows} />}
            {view?.type === 'choice' && <ChoiceResultCard res={view.res} label={view.label} rows={rows} />}
            {view?.type === 'gate' && <GateResultCard res={view.res} />}
            {showChoice && step.kind === 'choice' && <ChoicePanel id={step.id} onPick={doChoice} />}
            {showGate && step.kind === 'gate' && <GatePanel career={career} gate={step.gate} />}
            {!view && step?.kind === 'spin' && !busy && (
              <div className="hint-card">
                <p>スロットを回して{step.phase ? 'シーズン' : '1年'}を進めよう</p>
              </div>
            )}
            {busy && slotVariant !== 'normal' && <div className="hint-card hint-card--pulse">運命の判定中…</div>}
          </div>

          {action && (
            <div className="action-bar">
              <button
                className={`btn btn--xl ${action.tone === 'gold' ? 'btn--gold' : 'btn--primary'} ${busy ? 'is-busy' : ''}`}
                onClick={action.onClick}
                disabled={busy}
              >
                {action.label}
              </button>
            </div>
          )}
        </main>

        <aside className="game__side">
          <StatsPanel career={career} prev={compare} />
        </aside>
      </div>

      {showStage && step.kind === 'stage' && <StageIntro career={career} stage={step.stage} onStart={doStage} />}
      {showLog && <LogModal career={career} onClose={() => setShowLog(false)} />}
    </div>
  );
}

// ---------------- サブコンポーネント ----------------

/** 数値の表で表すもの（大会成績など）はチップから外す */
const NUMERIC_EXTRA = /^(大会成績|スカウト評価|練習実績) /;

function InfoChips({ extras }: { extras?: string[] }) {
  const list = (extras ?? []).filter((e) => !NUMERIC_EXTRA.test(e));
  if (!list.length) return null;
  return (
    <div className="chips">
      {list.map((e) => (
        <span key={e} className="chip chip--info">
          {e}
        </span>
      ))}
    </div>
  );
}

interface ChangeRow {
  key: string;
  label: string;
  before: number;
  after: number;
  diff: number;
  decimals: number;
}

/** 変化前と変化後の数値を比べる（表示と同じ丸め方で差を出す） */
function changeRows(before: Career, after: Career): ChangeRow[] {
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const r0 = (n: number) => Math.round(n);
  const rows: ChangeRow[] = [];
  const o1 = r1(overall(before));
  const o2 = r1(overall(after));
  rows.push({ key: 'ovr', label: '総合力', before: o1, after: o2, diff: r1(o2 - o1), decimals: 1 });
  for (const k of STAT_ORDER) {
    const a = r0(before.stats[k]);
    const b = r0(after.stats[k]);
    rows.push({ key: k, label: STAT_LABELS[k], before: a, after: b, diff: b - a, decimals: 0 });
  }
  const meta: [keyof Pick<Career, 'tournament' | 'scout' | 'practice'>, string][] = [
    ['tournament', '大会成績'],
    ['scout', 'スカウト評価'],
    ['practice', '練習実績'],
  ];
  for (const [k, label] of meta) {
    const a = r0(before[k]);
    const b = r0(after[k]);
    rows.push({ key: k, label, before: a, after: b, diff: b - a, decimals: 0 });
  }
  return rows;
}

function fmtDiff(d: number, decimals: number) {
  if (d === 0) return '±0';
  return `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(decimals)}`;
}

/** スピン結果に出す「変化前 → 変化後」の表 */
function ChangeTable({ rows }: { rows: ChangeRow[] }) {
  const changed = rows.filter((r) => r.diff !== 0);
  if (!changed.length) return <p className="muted small change-none">今回は能力の変化はありません。</p>;
  return (
    <table className="change-table">
      <thead>
        <tr>
          <th>能力</th>
          <th>変化前</th>
          <th aria-hidden />
          <th>変化後</th>
          <th>増減</th>
        </tr>
      </thead>
      <tbody>
        {changed.map((r) => (
          <tr key={r.key} className={`${r.diff > 0 ? 'is-up' : 'is-down'} ${r.key === 'ovr' ? 'is-ovr' : ''}`}>
            <th>{r.label}</th>
            <td>{r.before.toFixed(r.decimals)}</td>
            <td className="change-table__arrow">→</td>
            <td className="change-table__after">{r.after.toFixed(r.decimals)}</td>
            <td className="change-table__diff">{fmtDiff(r.diff, r.decimals)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SpinCard({ res, rows }: { res: SpinResult; rows: ChangeRow[] }) {
  return (
    <div className={`event-card event-card--${res.rarity}`}>
      <div className="event-card__top">
        <span className={`rarity-chip rarity-chip--${res.rarity}`}>{RARITY_LABELS[res.rarity]}</span>
        {res.kind !== 'single' && <span className="combo-tag">{res.kind === 'triple' ? '3つ揃い！' : '2つ揃い'}</span>}
      </div>
      <h3 className="event-card__title">{res.title}</h3>
      <p className="event-card__text">{res.text}</p>
      <ChangeTable rows={rows} />
      <p className="muted small change-note">
        増減 ＝ 各リールの下の数字（スロット効果）＋ {res.age >= 22 ? 'シーズン中の成長・衰え' : '1年分の自然な成長'}
      </p>
      <InfoChips extras={res.extras} />
    </div>
  );
}

function ChoiceResultCard({ res, label, rows }: { res: ChoiceResult; label: string; rows: ChangeRow[] }) {
  return (
    <div className="event-card event-card--choice">
      <div className="event-card__top">
        <span className="rarity-chip rarity-chip--choice">選択</span>
      </div>
      <h3 className="event-card__title">{label}</h3>
      <p className="event-card__text">{res.text}</p>
      <ChangeTable rows={rows} />
      <InfoChips extras={res.extras} />
    </div>
  );
}

function GateResultCard({ res }: { res: GateResult }) {
  return (
    <div className={`event-card event-card--${res.passed ? res.rarity : 'fail'}`}>
      <div className="event-card__top">
        <span className={`rarity-chip rarity-chip--${res.passed ? res.rarity : 'fail'}`}>
          {res.passed ? '選抜突破' : '選抜ならず'}
        </span>
        <span className="combo-tag">{GATE_LABELS[res.gate].title}</span>
      </div>
      <h3 className="event-card__title">{res.title}</h3>
      <p className="event-card__text">{res.text}</p>
      <InfoChips extras={res.extras} />
      {!res.passed && res.gate !== 'elite' && (
        <p className="muted small">選抜確率は能力・大会成績・スカウト評価・進路で決まります。次のキャリアでは違う選択を試してみよう。</p>
      )}
    </div>
  );
}

function ChoicePanel({ id, onPick }: { id: keyof typeof CHOICES; onPick: (id: string, label: string) => void }) {
  const def = CHOICES[id];
  return (
    <div className="choice">
      <p className="choice__eyebrow">人生の分岐点</p>
      <h3 className="choice__title">{def.title}</h3>
      <p className="choice__desc">{def.description}</p>
      <div className="choice__options">
        {def.options.map((o, i) => (
          <button key={o.id} className="choice-opt" onClick={() => onPick(o.id, o.label)}>
            <span className="choice-opt__key">{String.fromCharCode(65 + i)}</span>
            <span className="choice-opt__body">
              <strong>{o.label}</strong>
              <span className="choice-opt__merit">＋ {o.merit}</span>
              <span className="choice-opt__demerit">－ {o.demerit}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function GatePanel({ career, gate }: { career: Career; gate: keyof typeof GATE_LABELS }) {
  const p = gateProbability(career, gate);
  const g = gradeOf(p, gate);
  const bd = gateBreakdown(career);
  const label = GATE_LABELS[gate];
  return (
    <div className={`gate ${gate === 'g4' ? 'gate--draft' : ''}`}>
      <p className="gate__eyebrow">選抜</p>
      <h3 className="gate__title">{label.title}</h3>
      <div className="gate__prob">
        <div className={`grade grade--${g.grade}`}>{g.grade}</div>
        <div>
          <span>あなたの選抜確率</span>
          <strong>{fmtPct(p)}</strong>
          <em>{g.note}</em>
        </div>
      </div>
      <div className="gate__bars">
        {bd.map((b) => (
          <div key={b.label} className="mini-bar">
            <span>{b.label}</span>
            <div className="mini-bar__track">
              <div className="mini-bar__fill" style={{ width: `${Math.min(100, b.value)}%` }} />
            </div>
            <em>{Math.round(b.value)}</em>
          </div>
        ))}
      </div>
      {gate === 'g4' && <p className="muted small">指名されなくても、海外・国内のプロチームと契約してプロキャリアは続きます。</p>}
      {gate === 'g2' && !career.track.g1 && <p className="muted small">無名校からの挑戦。大逆転には相当な実績が必要です。</p>}
    </div>
  );
}

/** 数字をなめらかに変化させる */
function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const p = Math.min(1, (t - t0) / 700);
      const v = start + (value - start) * (1 - Math.pow(1 - p, 3));
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(loop);
      else from.current = value;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value]);
  return <>{shown.toFixed(decimals)}</>;
}

/** 能力表（常に表示） */
function StatsPanel({ career, prev }: { career: Career; prev: Career | null }) {
  const rows = changeRows(prev ?? career, career);
  const t = career.totals;
  const renderRow = (r: ChangeRow, extraClass = '') => {
    const pct = r.key === 'ovr' ? r.after : Math.min(100, r.after);
    return (
      <tr
        key={r.key}
        className={`${extraClass} ${r.diff > 0 ? 'is-up' : r.diff < 0 ? 'is-down' : ''}`}
        style={{ ['--v' as string]: `${pct}%` }}
      >
        <th>{r.label}</th>
        <td className="stat-table__val">
          <AnimatedNumber value={r.after} decimals={r.decimals} />
        </td>
        <td className="stat-table__diff">{prev && r.diff !== 0 ? fmtDiff(r.diff, r.decimals) : ''}</td>
      </tr>
    );
  };
  return (
    <div className="stats">
      <table className="stat-table">
        <thead>
          <tr>
            <th>能力</th>
            <th>数値</th>
            <th>{prev ? '今回' : ''}</th>
          </tr>
        </thead>
        <tbody>
          {renderRow(rows[0], 'is-ovr')}
          {rows.slice(1, 9).map((r) => renderRow(r, r.key === 'potential' ? 'is-pot' : ''))}
        </tbody>
        <tbody className="stat-table__meta">
          {rows.slice(9).map((r) => renderRow(r, 'is-meta'))}
        </tbody>
      </table>
      <p className="muted small stat-table__note">能力は0〜100。総合力はポジションに合わせて計算されます。</p>
      <div className="stats__totals">
        <div>
          <span>通算得点</span>
          <strong>{t.points.toLocaleString('ja-JP')}</strong>
        </div>
        <div>
          <span>試合数</span>
          <strong>{t.games.toLocaleString('ja-JP')}</strong>
        </div>
        {career.league !== 'amateur' && (
          <div>
            <span>年俸総額</span>
            <strong>{career.salary.toLocaleString('ja-JP')}万ドル</strong>
          </div>
        )}
      </div>
    </div>
  );
}

function StageIntro({ career, stage, onStart }: { career: Career; stage: StageId; onStart: () => void }) {
  const s = STAGE_LABELS[stage];
  const notes: Record<StageId, string> = {
    child: '近所の公園で、初めてバスケットボールに触れた。',
    junior: '中学のバスケ部へ。15歳で強豪高校への選抜が待っている。',
    high: career.track.g1 ? '強豪校でのレギュラー争いが始まる。18歳で次の選抜へ。' : '無名校からの挑戦。ここで結果を出せば、まだ道はある。',
    path: '強豪大学・海外・プロから声がかかった。進路を選ぼう。',
    lowPath: '上のステージからの誘いはなかった。それでもバスケは続く。',
    pro: 'プロ候補として、NBAドラフトの日を迎える。',
  };
  return (
    <div className="overlay stage-intro" role="dialog" aria-label={s.title}>
      <div className="stage-intro__inner">
        <p className="stage-intro__ages">{s.ages}</p>
        <h2 className="stage-intro__title">{s.title}</h2>
        <p className="stage-intro__sub">{s.sub}</p>
        <p className="stage-intro__note">{notes[stage]}</p>
        <button className="btn btn--primary btn--xl" onClick={onStart}>
          スタート
        </button>
      </div>
    </div>
  );
}

function LogModal({ career, onClose }: { career: Career; onClose: () => void }) {
  return (
    <div className="overlay" role="dialog" aria-label="キャリア年表" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal__head">
          <h3>キャリア年表</h3>
          <button className="icon-btn" onClick={onClose} aria-label="閉じる">
            <X size={20} />
          </button>
        </header>
        <ul className="log">
          {career.log.length === 0 && <li className="muted">まだ出来事はありません。</li>}
          {[...career.log].reverse().map((l, i) => (
            <li key={i} className={`log__item log__item--${l.rarity}`}>
              <span className="log__age">{l.age}歳</span>
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
