import { ArrowLeft, ChevronRight } from 'lucide-react';
import { POSITION_LABELS, RANK_LABELS, RANK_ORDER } from '../game/labels';
import type { CareerRecord, RecordsData } from '../game/storage';

interface Props {
  records: RecordsData;
  onBack: () => void;
  onOpen: (r: CareerRecord) => void;
}

export function RecordsScreen({ records: d, onBack, onOpen }: Props) {
  const tiles: [string, string][] = [
    ['プレイ回数', `${d.plays}`],
    ['歴代最高スコア', d.bestScore.toLocaleString('ja-JP')],
    ['最高評価', d.bestRank ? RANK_LABELS[d.bestRank].name : '―'],
    ['NBAドラフト指名', `${d.draftCount}回`],
    ['MVP獲得（通算）', `${d.mvpTotal}回`],
    ['殿堂入り', `${d.hofCount}回`],
    ['プロ到達', `${d.proCount}回`],
  ];
  return (
    <div className="screen page">
      <header className="page__head">
        <button className="icon-btn" onClick={onBack} aria-label="戻る">
          <ArrowLeft size={22} />
        </button>
        <h2>記録</h2>
      </header>

      <section className="tile-grid">
        {tiles.map(([k, v]) => (
          <div key={k} className="tile">
            <span>{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </section>

      <section className="panel">
        <h3>到達した評価</h3>
        <div className="rank-collection">
          {RANK_ORDER.map((r) => {
            const n = d.rankCounts[r] ?? 0;
            return (
              <div key={r} className={`rank-cell ${n ? 'is-got' : ''}`} style={{ ['--rank' as string]: RANK_LABELS[r].color }}>
                <strong>{n ? RANK_LABELS[r].name : '？？？'}</strong>
                <span>{n ? `${n}回` : '未到達'}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h3>過去の選手人生</h3>
        {d.history.length === 0 ? (
          <p className="muted">まだ記録がありません。最初のキャリアを始めよう！</p>
        ) : (
          <ul className="history">
            {d.history.map((r) => (
              <li key={r.id}>
                <button className="history__item" onClick={() => onOpen(r)}>
                  <span className="history__rank" style={{ color: RANK_LABELS[r.rank].color }}>
                    {RANK_LABELS[r.rank].name}
                  </span>
                  <span className="history__name">
                    <strong>{r.name}</strong>
                    <em>
                      {POSITION_LABELS[r.position]} ・ {r.team}
                    </em>
                  </span>
                  <span className="history__score">{r.score.toLocaleString('ja-JP')}</span>
                  <ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
