import { ArrowLeft, Dices, PenLine, Play, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { IDEAL_HEIGHT } from '../game/config';
import { POSITION_LABELS, POSITION_NOTES } from '../game/labels';
import type { Hand, Position, Profile } from '../game/types';

const FAMILY = ['大空', '神楽', '朝倉', '久遠', '鷹野', '橘', '藤堂', '鳴海', '桐生', '天城', '真壁', '如月'];
const GIVEN = ['翔', '蓮', '颯太', '陽向', '湊', '大和', '晴', '隼', '昴', '海斗', '樹', '奏'];

function randomName() {
  return `${FAMILY[Math.floor(Math.random() * FAMILY.length)]} ${GIVEN[Math.floor(Math.random() * GIVEN.length)]}`;
}

function suggestions(n = 4): string[] {
  const set = new Set<string>();
  while (set.size < n) set.add(randomName());
  return [...set];
}

const NAME_MAX = 12;

const POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export function CreateScreen({ onBack, onCreate }: { onBack: () => void; onCreate: (p: Profile) => void }) {
  const [name, setName] = useState('');
  const [ideas, setIdeas] = useState(() => suggestions());
  const nameRef = useRef<HTMLInputElement>(null);
  const [position, setPosition] = useState<Position>('SG');
  const [height, setHeight] = useState(192);
  const [hand, setHand] = useState<Hand>('right');
  const [number, setNumber] = useState(23);
  const [error, setError] = useState('');

  const ideal = IDEAL_HEIGHT[position];
  const fit = Math.max(0, 100 - Math.abs(height - ideal) * 4);

  const submit = () => {
    const n = name.trim();
    if (!n) {
      setError('選手名を入力してください（候補から選ぶこともできます）。');
      nameRef.current?.focus();
      nameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (n.length > NAME_MAX) return setError(`選手名は${NAME_MAX}文字以内で入力してください。`);
    if (!Number.isInteger(number) || number < 0 || number > 99) return setError('背番号は0〜99の数字で入力してください。');
    onCreate({ name: n, position, height, hand, number });
  };

  return (
    <div className="screen page create">
      <header className="page__head">
        <button className="icon-btn" onClick={onBack} aria-label="戻る">
          <ArrowLeft size={22} />
        </button>
        <h2>選手を作る</h2>
      </header>

      <section className="panel name-panel">
        <label className="field" htmlFor="player-name">
          <span className="field__label field__label--split">
            <span>
              <PenLine size={14} /> 選手名を決めよう
            </span>
            <em className="name-count">
              {name.length}/{NAME_MAX}
            </em>
          </span>
        </label>
        <div className="name-input">
          <input
            id="player-name"
            ref={nameRef}
            className="input input--name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
            placeholder="好きな名前を入力"
          />
          {name && (
            <button className="name-input__clear" onClick={() => setName('')} aria-label="名前を消す">
              <X size={16} />
            </button>
          )}
        </div>
        <p className="muted small">ひらがな・カタカナ・漢字・英字、自由に入力できます。</p>
        <div className="name-ideas">
          <span className="name-ideas__label">おまかせ候補</span>
          {ideas.map((n) => (
            <button
              key={n}
              className={`name-chip ${name === n ? 'is-active' : ''}`}
              onClick={() => {
                setName(n);
                setError('');
              }}
            >
              {n}
            </button>
          ))}
          <button className="name-chip name-chip--dice" onClick={() => setIdeas(suggestions())} aria-label="候補を入れ替える">
            <Dices size={16} /> 入れ替え
          </button>
        </div>
      </section>

      <section className="panel">
        <span className="field__label">ポジション</span>
        <div className="pos-grid">
          {POSITIONS.map((p) => (
            <button
              key={p}
              className={`pos-card ${position === p ? 'is-active' : ''}`}
              onClick={() => {
                setPosition(p);
                setHeight(IDEAL_HEIGHT[p] - 3);
              }}
            >
              <strong>{POSITION_LABELS[p]}</strong>
              <span>{POSITION_NOTES[p]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="field__label field__label--split">
          <span>身長（成長後）</span>
          <strong className="big-num">
            {height}
            <small>cm</small>
          </strong>
        </div>
        <input
          type="range"
          className="range"
          min={165}
          max={228}
          value={height}
          onChange={(e) => setHeight(Number(e.target.value))}
          aria-label="身長"
        />
        <p className="muted">
          {POSITION_LABELS[position]}の理想は約{ideal}cm ／ 身長適性 <strong>{fit}</strong>
          。高いほどジャンプ力・守備が伸び、低いほどスピード・ドリブルが伸びます。
        </p>
      </section>

      <section className="panel two-col">
        <div>
          <span className="field__label">利き手</span>
          <div className="seg">
            <button className={hand === 'right' ? 'is-active' : ''} onClick={() => setHand('right')}>
              右利き
            </button>
            <button className={hand === 'left' ? 'is-active' : ''} onClick={() => setHand('left')}>
              左利き
            </button>
          </div>
        </div>
        <label className="field">
          <span className="field__label">背番号</span>
          <input
            className="input input--num"
            type="number"
            inputMode="numeric"
            min={0}
            max={99}
            value={Number.isNaN(number) ? '' : number}
            onChange={(e) => {
              setNumber(parseInt(e.target.value, 10));
              setError('');
            }}
          />
        </label>
      </section>

      <p className="muted center">潜在能力（才能）はキャリア開始時にランダムで決まります。</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="sticky-action">
        <button className="btn btn--primary btn--xl" onClick={submit}>
          <Play size={20} fill="currentColor" /> {name.trim() ? `${name.trim()}で10歳から始める` : '10歳から始める'}
        </button>
      </div>
    </div>
  );
}
