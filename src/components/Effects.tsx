import { useEffect, useState } from 'react';
import { RARITY_LABELS } from '../game/labels';
import type { Rarity } from '../game/types';

const DURATION: Record<Rarity, number> = { normal: 900, rare: 1400, superRare: 2000, legend: 2600, mythic: 3600 };

/** レア度に応じた画面演出 */
export function RarityEffect({ rarity, trigger }: { rarity: Rarity; trigger: number }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!trigger) return;
    setActive(true);
    if (rarity === 'superRare' || rarity === 'mythic' || rarity === 'legend') {
      document.body.classList.remove('shake', 'shake-big');
      void document.body.offsetWidth;
      document.body.classList.add(rarity === 'superRare' ? 'shake' : 'shake-big');
    }
    const t = window.setTimeout(() => setActive(false), DURATION[rarity]);
    const t2 = window.setTimeout(() => document.body.classList.remove('shake', 'shake-big'), 900);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [trigger, rarity]);
  if (!active) return null;
  return (
    <div className={`fx fx--${rarity}`} aria-hidden>
      {rarity !== 'normal' && <div className="fx__rays" />}
      {(rarity === 'mythic' || rarity === 'legend' || rarity === 'superRare') && (
        <div className="fx__particles">
          {Array.from({ length: rarity === 'mythic' ? 36 : 20 }).map((_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.08}s` }} />
          ))}
        </div>
      )}
      {rarity !== 'normal' && <div className="fx__label">{RARITY_LABELS[rarity]}</div>}
    </div>
  );
}

/** NBAドラフト指名の専用演出 */
export function DraftReveal({ team, pick, round, onClose }: { team: string; pick: number; round: number; onClose: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const ts = [900, 2100, 3300].map((t, i) => window.setTimeout(() => setStep(i + 1), t));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, []);
  return (
    <div className={`draft draft--s${step}`} role="dialog" aria-label="NBAドラフト指名">
      <div className="draft__spot" />
      {step >= 1 && <p className="draft__pre">コミッショナーが壇上に立った…</p>}
      {step >= 2 && (
        <>
          <div className="draft__rays" />
          <h2 className="draft__title">NBAドラフト指名！</h2>
        </>
      )}
      {step >= 3 && (
        <div className="draft__info">
          <p className="draft__pick">
            {round}巡目・全体<strong>{pick}</strong>位
          </p>
          <p className="draft__team">{team}</p>
          <p className="draft__note">あなたは世界最高峰の舞台に立つ、ほんの一握りの選手になった。</p>
          <button className="btn btn--gold" onClick={onClose}>
            NBAキャリアを始める
          </button>
        </div>
      )}
    </div>
  );
}
