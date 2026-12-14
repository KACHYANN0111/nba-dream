import { ArrowLeft, ScrollText, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx, unlockAudio } from '../game/audio';
import { CHOICES } from '../game/choices';
import { acknowledgeStage, choose, currentStep, gateProbability, runGate, spin } from '../game/engine';
import {
  GATE_LABELS,
  ICON_LABELS,
  POSITION_LABELS,
  RARITY_LABELS,
  STAGE_LABELS,
  STAT_LABELS,
  STAT_SHORT,
  GROWTH_TYPE_LABELS,
  STAT_ORDER,
  fmtPct,
} from '../game/labels';
import { POSITION_WEIGHTS, RUSH_CONTINUE, SPURT_MULT } from '../game/config';
import { defaultRng } from '../game/rng';
import { gateBreakdown, gradeOf, overall } from '../game/selection';
import type { Settings } from '../game/storage';
import type { Career, ChoiceResult, GateResult, IconId, Rarity, ReelEffect, SpinResult, StageId, StatKey, GrowthType, MatchResult } from '../game/types';
import { DraftReveal, RarityEffect } from './Effects';
import { MatchView } from './MatchView';
import { SlotMachine } from './SlotMachine';

type View =
  | { type: 'spin'; res: SpinResult }
  | { type: 'choice'; res: ChoiceResult; label: string }
  | { type: 'gate'; res: GateResult }
  | { type: 'match'; res: MatchResult };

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
  const [spurtPop, setSpurtPop] = useState<{ n: number; first: boolean; type: GrowthType; rush: number; continues: boolean }>({
    n: 0,
    first: false,
    type: 'normal',
    rush: 0,
    continues: false,
  });
  const [judge, setJudge] = useState(false);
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
  const stopTimes = slotVariant === 'normal' ? (fast ? [150, 220, 300] : [350, 500, 650]) : fast ? [500, 900, 1500] : [900, 1600, 2900];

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
    if (p.view.type === 'spin' && p.view.res.spurt) {
      const sp = p.view.res.spurt;
      // 数字が全部止まってから演出（止まる間隔 × 9）
      const wait = (fast ? 75 : 120) * 9 + 150;
      window.setTimeout(() => {
        setJudge(false);
        setSpurtPop((n) => ({ n: n.n + 1, first: sp.first, type: sp.type, rush: sp.rush, continues: sp.continues }));
        sfx.result(sp.rush >= 2 ? 'superRare' : 'rare');
        // 継続判定
        window.setTimeout(() => sfx.drumroll(0.7), 900);
        window.setTimeout(() => {
          setJudge(true);
          if (sp.continues) {
            sfx.result('legend');
            document.body.classList.remove('shake-big');
            void document.body.offsetWidth;
            document.body.classList.add('shake-big');
            window.setTimeout(() => document.body.classList.remove('shake-big'), 900);
          } else sfx.fail();
        }, 1700);
      }, wait);
    }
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
        : step?.kind === 'match' || view?.type === 'match'
          ? '節目の大一番'
        : view?.type === 'spin'
          ? `${view.res.age}歳 ― ${view.res.theme}`
          : career.finished
            ? 'キャリア終了'
            : STAGE_LABELS[career.stage].title;


  const showChoice = !busy && !view && step?.kind === 'choice';
  const showGate = !busy && !view && step?.kind === 'gate';
  const showStage = !busy && !view && step?.kind === 'stage';
  const showMatch = !busy && !view && step?.kind === 'match';
  const onMatchDone = (next: Career, res: MatchResult) => {
    setPrev(career);
    setCareer(next);
    setView({ type: 'match', res });
    if (res.won && res.rarity !== 'normal') setFx((f) => ({ rarity: res.rarity, n: f.n + 1 }));
  };

  return (
    <div className={`screen game ${career.rushNext || (view?.type === 'spin' && view.res.spurt) ? 'is-rush' : ''}`}>
      {(career.rushNext || (view?.type === 'spin' && !!view.res.spurt)) && (
        <div className="rush-frame" aria-hidden />
      )}
      <RarityEffect rarity={fx.rarity} trigger={fx.n} />
      {spurtPop.n > 0 && (
        <div className={`spurt-pop ${judge && spurtPop.continues ? 'is-go' : ''}`} key={spurtPop.n}>
          <span className="spurt-pop__flash" />
          {judge && spurtPop.continues && (
            <span className="rush-burst" aria-hidden>
              {Array.from({ length: 28 }, (_, i) => (
                <i key={i} style={{ ['--a' as string]: `${(i * 360) / 28}deg`, ['--d' as string]: `${120 + (i % 4) * 45}px`, ['--h' as string]: `${(i * 47) % 360}` }} />
              ))}
            </span>
          )}
          <span className={`spurt-pop__main ${spurtPop.rush >= 2 ? 'rainbow' : ''}`}>
            {spurtPop.rush >= 2 ? `ラッシュ${spurtPop.rush}連目！` : '成長期ラッシュ突入！'}
          </span>
          {spurtPop.first && <span className="spurt-pop__sub">{GROWTH_TYPE_LABELS[spurtPop.type].name}と判明</span>}
          <span className="spurt-pop__judge">
            {!judge ? (
              <span className="spurt-pop__wait">継続判定…</span>
            ) : spurtPop.continues ? (
              <span className="rainbow spurt-pop__go">継続</span>
            ) : (
              <span className="spurt-pop__end">ラッシュ終了</span>
            )}
          </span>
        </div>
      )}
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
          {career.rushNext && <span className="rush-chip rainbow-bg">RUSH継続中</span>}
          <span className={`growth-chip ${career.spurts.length ? `growth-chip--${career.growthType}` : ''}`}>
            {career.spurts.length ? GROWTH_TYPE_LABELS[career.growthType].name : '成長タイプ ？'}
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
          {/* 絵柄リールは内部の抽選・効果音用に動かし、画面には出さない */}
          <div className="slot-hidden" aria-hidden>
          <SlotMachine
            reels={reels}
            spinKey={spinKey}
            stopTimes={stopTimes}
            variant={slotVariant}
            highlight={!busy && view?.type === 'spin' && view.res.kind === 'triple'}
            effects={reelEffects}
            onDone={onSlotDone}
            silent={slotVariant === 'normal'}
          />
          </div>

          <StatGrid
            career={career}
            prev={prev}
            rolling={busy && slotVariant === 'normal'}
            tick={spinKey}
            fast={fast}
            spurt={!busy && view?.type === 'spin' && !!view.res.spurt}
            onTap={!busy && step?.kind === 'spin' && !career.finished ? doSpin : undefined}
            title={
              busy && slotVariant === 'normal'
                ? '回転中…'
                : view?.type === 'spin'
                  ? view.res.age >= 22
                    ? `${view.res.theme}の成長`
                    : `${view.res.age}歳の成長`
                  : view?.type === 'choice'
                    ? '選択による変化'
                    : step?.kind === 'spin'
                      ? `タップして${step.phase ? 'シーズン' : '1年'}を回す`
                      : '能力'
            }
          />

          <div className="stage-area" ref={resultRef}>
            {view?.type === 'spin' && <SpinCard res={view.res} />}
            {view?.type === 'choice' && <ChoiceResultCard res={view.res} label={view.label} />}
            {view?.type === 'gate' && <GateResultCard res={view.res} />}
            {view?.type === 'match' && <MatchResultCard res={view.res} />}
            {showChoice && step.kind === 'choice' && <ChoicePanel id={step.id} onPick={doChoice} />}
            {showGate && step.kind === 'gate' && <GatePanel career={career} gate={step.gate} />}
            {!view && step?.kind === 'spin' && !busy && (
              <div className="hint-card">
                <p>能力パネルをタップするか「スピン」で{step.phase ? 'シーズン' : '1年'}を進めよう</p>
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

      </div>

      {showMatch && step.kind === 'match' && (
        <MatchView career={career} id={step.id} rng={rng} fast={fast} onDone={onMatchDone} />
      )}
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

function SpinCard({ res }: { res: SpinResult }) {
  return (
    <div className={`event-card event-card--${res.rarity}`}>
      <div className="event-card__top">
        <span className={`rarity-chip rarity-chip--${res.rarity}`}>{RARITY_LABELS[res.rarity]}</span>
        {res.kind !== 'single' && <span className="combo-tag">{res.kind === 'triple' ? '3つ揃い！' : '2つ揃い'}</span>}
      </div>
      {res.spurt && (
        <div className="spurt-banner">
          <strong>{res.spurt.rush >= 2 ? `成長期ラッシュ ${res.spurt.rush}連目！` : '成長期ラッシュ突入！'}</strong>
          <span className="spurt-banner__judge">
            継続判定：
            <span className="late-reveal">
              {res.spurt.continues ? <b className="rainbow">継続</b> : <b className="spurt-banner__end">終了</b>}
            </span>
            <small>（{Math.round(RUSH_CONTINUE * 100)}%で次の年も成長期）</small>
          </span>
          <span>
            {res.spurt.first ? `${GROWTH_TYPE_LABELS[res.spurt.type].name}と判明。` : ''}
            この1年の自然な成長が{SPURT_MULT}倍（能力合計 +{res.spurt.gains}{res.heightGain ? `・身長 +${res.heightGain.toFixed(1)}cm` : ''}）
          </span>
        </div>
      )}
      <h3 className="event-card__title">{res.title}</h3>
      <p className="event-card__text">{res.text}</p>
      <p className="muted small change-note">
        出目：{res.reels.map((r) => ICON_LABELS[r]).join('・')}（＋数字 ＝ スロット効果 ＋{' '}
        {res.age >= 22 ? 'シーズン中の成長・衰え' : '1年分の自然な成長'}）
      </p>
      <InfoChips extras={res.extras} />
    </div>
  );
}

function MatchResultCard({ res }: { res: MatchResult }) {
  return (
    <div className={`event-card event-card--${res.won ? res.rarity : 'normal'}`}>
      <div className="event-card__top">
        <span className={`rarity-chip rarity-chip--${res.won ? res.rarity : 'normal'}`}>{res.won ? '勝利' : '敗北'}</span>
        <span className="combo-tag">{res.setup.title}</span>
      </div>
      <h3 className="event-card__title">
        {res.title}　{res.final[0]} - {res.final[1]}
      </h3>
      <p className="event-card__text">{res.text}</p>
      <InfoChips extras={res.extras} />
    </div>
  );
}

function ChoiceResultCard({ res, label }: { res: ChoiceResult; label: string }) {
  return (
    <div className="event-card event-card--choice">
      <div className="event-card__top">
        <span className="rarity-chip rarity-chip--choice">選択</span>
      </div>
      <h3 className="event-card__title">{label}</h3>
      <p className="event-card__text">{res.text}</p>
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

const GRADES: [number, string][] = [
  [90, 'S'],
  [80, 'A'],
  [70, 'B'],
  [60, 'C'],
  [50, 'D'],
  [40, 'E'],
  [25, 'F'],
  [0, 'G'],
];
function gradeFor(v: number): string {
  return GRADES.find(([min]) => v >= min)![1];
}

/** 身長（現在 → 成長後） */
function HeightRow({ career, prev, rolling, tick }: { career: Career; prev: Career | null; rolling: boolean; tick: number }) {
  const h = career.height ?? career.profile.height;
  const diff = prev ? Math.round((h - (prev.height ?? h)) * 10) / 10 : 0;
  const target = career.profile.height;
  const done = h >= target;
  return (
    <div className="hrow">
      <span className="hrow__label">身長</span>
      <span className="hrow__val">
        <AnimatedNumber value={h} decimals={1} />
        <small>cm</small>
      </span>
      <span className="hrow__box">
        {rolling && prev ? (
          <RollingNumber unit="cm" />
        ) : prev && diff > 0 ? (
          <span key={tick} className="stile__diff is-up hrow__diff">
            +{diff.toFixed(1)}
            <small>cm</small>
          </span>
        ) : (
          <span className="hrow__none">{done ? '成長完了' : '―'}</span>
        )}
      </span>
      <div className="hrow__bar">
        <span style={{ width: `${Math.min(100, ((h - 120) / (target - 120)) * 100)}%` }} />
        <em>成長後 {target}cm</em>
      </div>
    </div>
  );
}

/** 回転中のタイル：数字がパラパラ変わる */
function RollingNumber({ unit }: { unit?: string }) {
  const [n, setN] = useState(() => Math.floor(Math.random() * 10));
  useEffect(() => {
    const id = window.setInterval(() => setN(Math.floor(Math.random() * 12)), 55);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="stile__roll">
      +{n}
      {unit && <small>{unit}</small>}
    </span>
  );
}

/** 能力タイル（各能力に評価・数値・今回の＋数字） */
function StatGrid({
  career,
  prev,
  rolling,
  tick,
  title,
  spurt,
  onTap,
  fast,
}: {
  career: Career;
  prev: Career | null;
  rolling: boolean;
  tick: number;
  title: string;
  spurt: boolean;
  onTap?: () => void;
  fast: boolean;
}) {
  // 止まったあと、左上から順番に数字を止める
  const [stopped, setStopped] = useState(99);
  const wasRolling = useRef(false);
  useEffect(() => {
    if (rolling) {
      wasRolling.current = true;
      setStopped(-1);
      // 数字が回っている間の音
      const tick = window.setInterval(() => sfx.tick(), 65);
      return () => window.clearInterval(tick);
    }
    if (!wasRolling.current) return;
    wasRolling.current = false;
    // 数字が1つ止まるたびに「カチッ」と鳴らす（最後に身長）
    let i = 0;
    setStopped(0);
    sfx.reelStop(0);
    const tick = window.setInterval(() => sfx.tick(), 65);
    const id = window.setInterval(() => {
      i++;
      setStopped(i);
      if (i <= 8) sfx.reelStop(i === 8 ? 0 : i % 4);
      if (i >= 8) {
        window.clearInterval(id);
        window.clearInterval(tick);
      }
    }, fast ? 75 : 120);
    return () => {
      window.clearInterval(id);
      window.clearInterval(tick);
    };
  }, [rolling, fast]);
  const settled = stopped >= 8;
  const rows = changeRows(prev ?? career, career);
  const w = POSITION_WEIGHTS[career.profile.position];
  const fav = (Object.keys(w) as (keyof typeof w)[]).reduce((a, b) => (w[b] > w[a] ? b : a));
  const ovr = rows[0];
  const t = career.totals;
  return (
    <section
      className={`sgrid ${spurt && settled ? 'sgrid--spurt' : ''} ${onTap ? 'sgrid--tap' : ''}`}
      onClick={onTap}
      role={onTap ? 'button' : undefined}
    >
      <p className="sgrid__title">
        {title}
        {spurt && settled && (
          <span className={`sgrid__spurt ${career.rush >= 2 ? 'rainbow-bg' : ''}`}>
            {career.rush >= 2 ? `ラッシュ${career.rush}連` : '成長期'}
          </span>
        )}
        {!spurt && career.rushNext && <span className="sgrid__spurt rainbow-bg">ラッシュ継続中</span>}
      </p>
      <HeightRow career={career} prev={prev} rolling={rolling || stopped < 8} tick={tick} />
      <div className="sgrid__tiles">
        {rows.slice(1, 9).map((r, i) => {
          const g = gradeFor(r.after);
          const key = r.key as StatKey;
          return (
            <div key={r.key} className={`stile stile--${g} ${key === 'potential' ? 'stile--pot' : ''}`}>
              <div className="stile__top">
                <span className="stile__name">
                  {STAT_SHORT[key]}
                  {key === fav && <em>得意</em>}
                </span>
                <span className="stile__val">
                  <i>{g}</i>
                  <AnimatedNumber value={r.after} />
                </span>
              </div>
              <div className="stile__box">
                {rolling || stopped < i ? (
                  <RollingNumber />
                ) : prev ? (
                  <span
                    key={`${tick}-${stopped >= i}`}
                    className={`stile__diff ${r.diff > 0 ? 'is-up' : r.diff < 0 ? 'is-down' : 'is-zero'}`}
                  >
                    {r.diff > 0 ? '+' : r.diff < 0 ? '−' : '+'}
                    {Math.abs(r.diff)}
                  </span>
                ) : (
                  <span className="stile__roll stile__roll--idle">?</span>
                )}
              </div>
              <div className="stile__bar">
                <span style={{ width: `${r.after}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="sgrid__meta">
        {rows.slice(9).map((r) => (
          <span key={r.key}>
            {r.label} <b>{r.after}</b>
            {prev && r.diff !== 0 && settled && <em className={r.diff > 0 ? 'is-up' : 'is-down'}>{fmtDiff(r.diff, 0)}</em>}
          </span>
        ))}
      </div>
      <div className="sgrid__foot">
        <div className="sgrid__ovr">
          <span>総合力</span>
          <strong>
            <AnimatedNumber value={ovr.after} decimals={1} />
          </strong>
          {prev && ovr.diff !== 0 && settled && <em className={ovr.diff > 0 ? 'is-up' : 'is-down'}>{fmtDiff(ovr.diff, 1)}</em>}
        </div>
        <div className="sgrid__totals">
          <span>
            通算得点 <b>{t.points.toLocaleString('ja-JP')}</b>
          </span>
          <span>
            試合数 <b>{t.games.toLocaleString('ja-JP')}</b>
          </span>
          {career.league !== 'amateur' && (
            <span>
              年俸総額 <b>{career.salary.toLocaleString('ja-JP')}万ドル</b>
            </span>
          )}
        </div>
      </div>
    </section>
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
