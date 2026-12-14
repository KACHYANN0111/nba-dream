import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../game/audio';
import { ICONS } from '../game/engine';
import { ICON_LABELS } from '../game/labels';
import type { IconId, ReelEffect } from '../game/types';
import { SlotIcon } from './SlotIcon';

interface Props {
  reels: IconId[];
  spinKey: number;
  stopTimes: number[];
  variant?: 'normal' | 'gate' | 'draft';
  highlight?: boolean;
  /** 各リールの効果（数字で表示） */
  effects?: ReelEffect[][];
  onDone?: () => void;
  /** true のとき効果音を鳴らさない（能力タイル側で鳴らす） */
  silent?: boolean;
}

function fmtEffect(e: ReelEffect): string {
  const a = Math.abs(e.value);
  const num = a >= 1 ? Math.round(a).toString() : a.toFixed(1);
  return `${e.value >= 0 ? '+' : '−'}${num}${e.unit ?? ''}`;
}

export function SlotMachine({ reels, spinKey, stopTimes, variant = 'normal', highlight, effects, onDone, silent }: Props) {
  const [spinning, setSpinning] = useState([false, false, false]);
  const [tension, setTension] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const strips = useMemo(
    () =>
      [0, 1, 2].map((i) => {
        const arr = [...ICONS, ...ICONS].sort(() => Math.random() - 0.5);
        return arr.slice(0, 8 + i);
      }),
    [spinKey],
  );

  useEffect(() => {
    if (spinKey === 0) return;
    setSpinning([true, true, true]);
    setTension(false);
    const timers: number[] = [];
    const tick = window.setInterval(() => !silent && sfx.tick(), 70);
    stopTimes.forEach((t, i) => {
      timers.push(
        window.setTimeout(() => {
          setSpinning((s) => s.map((v, j) => (j === i ? false : v)));
          if (!silent) sfx.reelStop(i);
          if (i === 1 && reels[0] === reels[1] && variant !== 'normal') setTension(true);
          if (i === stopTimes.length - 1) {
            window.clearInterval(tick);
            window.setTimeout(() => doneRef.current?.(), 220);
          }
        }, t),
      );
    });
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey]);

  return (
    <div className={`slot slot--${variant} ${highlight ? 'slot--hit' : ''} ${tension ? 'slot--tension' : ''}`}>
      <div className="slot__frame">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`reel ${spinning[i] ? 'reel--spinning' : 'reel--stopped'}`}>
            {spinning[i] ? (
              <div className="reel__strip" style={{ animationDuration: `${0.32 + i * 0.04}s` }}>
                {[...strips[i], ...strips[i]].map((icon, k) => (
                  <div className="reel__cell" key={k}>
                    <SlotIcon id={icon} size={46} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="reel__final" key={`${spinKey}-${i}`}>
                <SlotIcon id={reels[i]} size={effects ? 44 : 58} />
                <span className="reel__label">{ICON_LABELS[reels[i]]}</span>
                {effects?.[i] && effects[i].length > 0 && (
                  <ul className="reel__fx">
                    {effects[i].slice(0, 4).map((e) => (
                      <li key={e.label} className={e.value >= 0 ? 'is-up' : 'is-down'}>
                        <span>{e.label}</span>
                        <strong>{fmtEffect(e)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
        <div className="slot__line" />
      </div>
    </div>
  );
}
