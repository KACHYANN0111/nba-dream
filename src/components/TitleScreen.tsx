import { BookOpen, History, Play, Settings } from 'lucide-react';
import type { RecordsData } from '../game/storage';
import { RANK_LABELS } from '../game/labels';

interface Props {
  records: RecordsData;
  onStart: () => void;
  onHowTo: () => void;
  onRecords: () => void;
  onSettings: () => void;
}

export function TitleScreen({ records, onStart, onHowTo, onRecords, onSettings }: Props) {
  return (
    <div className="screen title">
      <div className="court-bg" aria-hidden>
        <div className="court-bg__circle" />
        <div className="court-bg__key" />
        <div className="court-bg__arc" />
        <div className="court-bg__glow" />
      </div>
      <button className="icon-btn title__settings" onClick={onSettings} aria-label="設定">
        <Settings size={22} />
      </button>
      <div className="title__body">
        <div className="title__ball" aria-hidden>
          <svg viewBox="0 0 48 48" width="72" height="72">
            <circle cx="24" cy="24" r="19" fill="#ff8a2a" />
            <path d="M5 24h38M24 5v38M11 10.5c6 5 6 22 0 27M37 10.5c-6 5-6 22 0 27" stroke="#1b0d02" strokeWidth="2.2" fill="none" />
          </svg>
        </div>
        <h1 className="logo">
          <span className="logo__nba">NBA</span>
          <span className="logo__dream">DREAM</span>
        </h1>
        <p className="title__catch">FROM STREET COURT TO THE WORLD</p>
        <p className="title__lead">スロットを回して、少年の選手人生を切り開け。</p>
        <div className="title__actions">
          <button className="btn btn--primary btn--xl" onClick={onStart}>
            <Play size={22} fill="currentColor" /> キャリアを始める
          </button>
          <div className="title__row">
            <button className="btn btn--ghost" onClick={onHowTo}>
              <BookOpen size={18} /> 遊び方
            </button>
            <button className="btn btn--ghost" onClick={onRecords}>
              <History size={18} /> 記録
            </button>
          </div>
        </div>
        {records.plays > 0 && (
          <div className="title__stats">
            <div>
              <span>プレイ回数</span>
              <strong>{records.plays}</strong>
            </div>
            <div>
              <span>最高スコア</span>
              <strong>{records.bestScore.toLocaleString('ja-JP')}</strong>
            </div>
            <div>
              <span>最高評価</span>
              <strong className="title__best">{records.bestRank ? RANK_LABELS[records.bestRank].name : '―'}</strong>
            </div>
          </div>
        )}
      </div>
      <p className="title__foot">
        ※本作はNBAおよび実在の団体とは無関係の非公式ファンゲームです。チーム名・選手はすべて架空です。
      </p>
    </div>
  );
}
