import { useEffect, useRef, useState } from 'react';
import { sfx } from '../game/audio';
import { finishMatch, matchTitle, startMatch } from '../game/engine';
import { fmtPct } from '../game/labels';
import type { Rng } from '../game/rng';
import type { Career, MatchId, MatchPlay, MatchResult, MatchSetup } from '../game/types';

interface Props {
  career: Career;
  id: MatchId;
  rng: Rng;
  fast: boolean;
  onDone: (next: Career, res: MatchResult) => void;
}

type Phase = 'intro' | 'playing' | 'clutch' | 'shooting' | 'final';

const QUARTER_TALK = [
  ['立ち上がりは互角の展開', '序盤から激しい点の取り合い', '硬さの見える立ち上がり'],
  ['ベンチメンバーも奮闘', '相手のゾーンに苦しむ', '速攻が決まり始めた'],
  ['エースが流れを引き寄せる', '一進一退の攻防が続く', '会場のボルテージが上がる'],
  ['運命の第4クォーター', '残り時間わずか、勝負の行方は…', '最後の力を振り絞る'],
];

/** 節目の大一番：スコアボードが1クォーターずつ進み、接戦なら最後のプレーを選ぶ */
export function MatchView({ career, id, rng, fast, onDone }: Props) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [setup, setSetup] = useState<MatchSetup | null>(null);
  const [shown, setShown] = useState(0); // 表示済みクォーター数
  const [result, setResult] = useState<{ next: Career; res: MatchResult } | null>(null);
  const [picked, setPicked] = useState<MatchPlay | null>(null);
  const timers = useRef<number[]>([]);
  const qTime = fast ? 500 : 1000;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const finalize = (s: MatchSetup, play?: MatchPlay) => {
    const next = structuredClone(career);
    const res = finishMatch(next, rng, s, play?.id);
    setResult({ next, res });
    setPhase('final');
    if (res.won) sfx.result(res.rarity);
    else sfx.fail();
  };

  const start = () => {
    sfx.click();
    const s = startMatch(career, rng);
    setSetup(s);
    setPhase('playing');
    for (let i = 1; i <= 4; i++) {
      later(() => {
        setShown(i);
        sfx.bounce();
        if (i === 4) {
          if (s.clutch) later(() => setPhase('clutch'), 450);
          else later(() => finalize(s), 700);
        }
      }, i * qTime);
    }
  };

  const choosePlay = (p: MatchPlay) => {
    if (!setup) return;
    sfx.choice();
    setPicked(p);
    setPhase('shooting');
    sfx.drumroll(fast ? 0.8 : 1.6);
    later(() => finalize(setup, p), fast ? 900 : 1700);
  };

  const sum = (i: 0 | 1) => (setup ? setup.quarters.slice(0, shown).reduce((a, q) => a + q[i], 0) : 0);
  const final = result?.res.final;
  const scoreA = final ?? [sum(0), sum(1)];

  return (
    <div className="match-overlay">
      <div className="match">
        <p className="match__tag">節目の大一番</p>
        <h2 className="match__title">{matchTitle(career, id)}</h2>

        {phase === 'intro' && (
          <div className="match__intro">
            <p className="match__vs">
              <strong>{career.team}</strong>
              <span>VS</span>
              <strong>強豪チーム</strong>
            </p>
            <p className="muted small">
              勝てば大会成績とスカウト評価が大きく上がります。接戦になったら、最後のプレーをあなたが選びます。
            </p>
            <button className="btn btn--xl btn--gold" onClick={start}>
              試合開始
            </button>
          </div>
        )}

        {setup && (
          <>
            <div
              className="scoreboard"
              style={{ ['--cols' as string]: `minmax(0,1fr) repeat(${result?.res.overtime ? 5 : 4}, 30px) 52px` }}
            >
              <div className="scoreboard__row scoreboard__row--head">
                <span />
                {[1, 2, 3, 4].map((q) => (
                  <span key={q} className={shown === q && phase === 'playing' ? 'is-live' : ''}>
                    {q}Q
                  </span>
                ))}
                {result?.res.overtime && <span>OT</span>}
                <span>計</span>
              </div>
              {([0, 1] as const).map((side) => (
                <div key={side} className={`scoreboard__row ${side === 0 ? 'is-me' : ''}`}>
                  <span className="scoreboard__team">{side === 0 ? setup.team : setup.opponent}</span>
                  {setup.quarters.map((q, i) => (
                    <span key={i}>{i < shown ? q[side] : ''}</span>
                  ))}
                  {result?.res.overtime && (
                    <span>{result.res.final[side] - setup.quarters.reduce((a, q) => a + q[side], 0) - (side === 0 && picked && result.res.play?.success ? picked.points : 0)}</span>
                  )}
                  <strong className="scoreboard__total">{scoreA[side]}</strong>
                </div>
              ))}
            </div>
            {phase === 'playing' && shown > 0 && (
              <p className="match__talk" key={shown}>
                {QUARTER_TALK[shown - 1][(setup.pts + shown) % 3]}
              </p>
            )}
            {phase === 'playing' && shown === 0 && <p className="match__talk">ティップオフ！</p>}
          </>
        )}

        {phase === 'clutch' && setup?.clutch && (
          <div className="clutch">
            <p className="clutch__head">
              残り<b>5</b>秒　<b>{setup.clutch.deficit}</b>点ビハインド！
            </p>
            <p className="clutch__sub">ボールはあなたの手に。最後のプレーは？</p>
            <div className="clutch__plays">
              {setup.clutch.plays.map((p) => {
                const outcome = p.points > setup.clutch!.deficit ? '成功で逆転勝利' : p.points === setup.clutch!.deficit ? '成功で延長戦' : '成功しても届かない';
                return (
                  <button key={p.id} className="clutch__play" onClick={() => choosePlay(p)}>
                    <span className="clutch__label">{p.label}</span>
                    <span className="clutch__desc">{p.desc}</span>
                    <span className="clutch__meta">
                      成功率 <b>{fmtPct(p.p, 0)}</b>・{p.points}点・{outcome}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'shooting' && picked && (
          <div className="shooting">
            <p className="shooting__label">{picked.label}…</p>
            <div className="shooting__ball" />
          </div>
        )}

        {phase === 'final' && result && (
          <div className={`match__result ${result.res.won ? 'is-win' : 'is-lose'}`}>
            {result.res.play && (
              <p className="match__play">
                {result.res.play.label}：<b>{result.res.play.success ? '成功！' : '失敗…'}</b>
              </p>
            )}
            <p className="match__big">{result.res.won ? 'WIN' : 'LOSE'}</p>
            <h3>{result.res.title}</h3>
            <p className="match__text">{result.res.text}</p>
            <div className="match__line">
              <span>
                得点<b>{result.res.pts}</b>
              </span>
              <span>
                リバウンド<b>{setup!.reb}</b>
              </span>
              <span>
                アシスト<b>{setup!.ast}</b>
              </span>
              {result.res.mvp && <span className="match__mvp">MVP</span>}
            </div>
            <button className="btn btn--xl btn--primary" onClick={() => onDone(result.next, result.res)}>
              次へ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
