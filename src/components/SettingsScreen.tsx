import { ArrowLeft, FlaskConical, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { sfx } from '../game/audio';
import { CALIBRATION } from '../game/calibration';
import { GATE_TARGETS, GLOBAL_TARGETS, SELECTION } from '../game/config';
import { OUTCOME_LABELS, RANK_LABELS, fmtPct } from '../game/labels';
import { runSimulationAsync, type Policy, type SimReport } from '../game/simulate';
import type { Settings } from '../game/storage';
import type { Outcome, RankId } from '../game/types';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClearRecords: () => void;
  onBack: () => void;
}

const OUTCOMES: Outcome[] = ['nba', 'overseas', 'domestic', 'elite', 'general', 'other'];
const GATE_NAMES = {
  g1: '強豪高校への選抜（15歳）',
  g2: '大学・海外への選抜（18歳）',
  elite: '大学リーグでの活躍判定（22歳）',
  g3: 'プロ候補への選抜（22歳）',
  g4: 'NBAドラフト指名（22歳）',
  overseasSplit: '海外プロ契約（NBA以外）',
} as const;

const POLICY_LABELS: Record<Policy, string> = { random: 'ランダムな選択', strategic: '良い選択', poor: '悪い選択' };

export function SettingsScreen({ settings, onChange, onClearRecords, onBack }: Props) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<SimReport | null>(null);
  const [compare, setCompare] = useState<SimReport[] | null>(null);
  const [n, setN] = useState(100000);

  const run = async () => {
    setRunning(true);
    setReport(null);
    setCompare(null);
    setProgress(0);
    const r = await runSimulationAsync(n, 'random', (d) => setProgress(d / n));
    setReport(r);
    setRunning(false);
  };

  const runCompare = async () => {
    setRunning(true);
    setCompare(null);
    const m = 30000;
    const out: SimReport[] = [];
    const policies: Policy[] = ['strategic', 'random', 'poor'];
    for (let i = 0; i < policies.length; i++) {
      out.push(await runSimulationAsync(m, policies[i], (d) => setProgress((i + d / m) / policies.length)));
    }
    setCompare(out);
    setRunning(false);
  };

  return (
    <div className="screen page">
      <header className="page__head">
        <button className="icon-btn" onClick={onBack} aria-label="戻る">
          <ArrowLeft size={22} />
        </button>
        <h2>設定</h2>
      </header>

      <section className="panel">
        <h3>サウンド</h3>
        <div className="setting-row">
          <span>音量</span>
          <input
            type="range"
            className="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => onChange({ ...settings, volume: Number(e.target.value) })}
            onPointerUp={() => sfx.result('normal')}
            aria-label="音量"
          />
          <strong>{Math.round(settings.volume * 100)}</strong>
        </div>
        <div className="setting-row">
          <span>ミュート</span>
          <button className={`toggle ${settings.muted ? 'is-on' : ''}`} onClick={() => onChange({ ...settings, muted: !settings.muted })} aria-pressed={settings.muted}>
            <span />
          </button>
        </div>
        <div className="setting-row">
          <span>演出スピード</span>
          <div className="seg">
            <button className={!settings.fast ? 'is-active' : ''} onClick={() => onChange({ ...settings, fast: false })}>
              通常
            </button>
            <button className={settings.fast ? 'is-active' : ''} onClick={() => onChange({ ...settings, fast: true })}>
              高速
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h3>確率設定（ゲーム全体）</h3>
        <p className="muted small">新しくキャリアを始めた全プレイヤーを母数とした目標到達率です（ゲーム用の設計確率であり、実際の統計ではありません）。</p>
        <table className="table">
          <tbody>
            {OUTCOMES.map((o) => (
              <tr key={o}>
                <th>{OUTCOME_LABELS[o]}</th>
                <td>{fmtPct(GLOBAL_TARGETS[o])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h3>個人の選抜確率（成長・実績連動型）</h3>
        <p className="muted small">
          個人の確率は「総合力・潜在能力・大会成績・スカウト評価・練習実績・身長適性」の評価値と進路の補正で決まり、上限と下限があります。全体の到達率が目標どおりになるよう、自動シミュレーションで補正しています。
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>選抜</th>
              <th>全体の累積目標</th>
              <th>個人の下限〜上限</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(GATE_NAMES) as (keyof typeof GATE_NAMES)[]).map((k) => (
              <tr key={k}>
                <th>{GATE_NAMES[k]}</th>
                <td>{fmtPct(GATE_TARGETS[k])}</td>
                <td>
                  {fmtPct(SELECTION[k].minP)}〜{fmtPct(SELECTION[k].maxP, 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">補正値（調整用）：NBAドラフト 基準 {CALIBRATION.g4.center} ／ 傾き {SELECTION.g4.slope}</p>
      </section>

      <section className="panel">
        <h3>確率検証（自動シミュレーション）</h3>
        <p className="muted small">ゲームと同じ処理でキャリアを自動生成し、各到達率を集計します。選択はランダムに行います。</p>
        <div className="setting-row">
          <span>件数</span>
          <div className="seg">
            {[10000, 100000].map((v) => (
              <button key={v} className={n === v ? 'is-active' : ''} onClick={() => setN(v)} disabled={running}>
                {v.toLocaleString('ja-JP')}回
              </button>
            ))}
          </div>
        </div>
        <div className="row-gap">
          <button className="btn btn--primary" onClick={run} disabled={running}>
            <FlaskConical size={18} /> {running ? `実行中… ${Math.round(progress * 100)}%` : `${n.toLocaleString('ja-JP')}回シミュレーション`}
          </button>
          <button className="btn btn--ghost" onClick={runCompare} disabled={running}>
            選択の影響を検証
          </button>
        </div>
        {running && (
          <div className="progressbar">
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {report && <SimTable r={report} />}
        {compare && (
          <table className="table">
            <thead>
              <tr>
                <th>選択の傾向（各3万回）</th>
                <th>NBA</th>
                <th>プロ全体</th>
                <th>強豪高校</th>
              </tr>
            </thead>
            <tbody>
              {compare.map((c) => {
                const pro = c.outcomes.nba + c.outcomes.overseas + c.outcomes.domestic;
                return (
                  <tr key={c.policy}>
                    <th>{POLICY_LABELS[c.policy]}</th>
                    <td>{fmtPct(c.outcomes.nba / c.n, 2)}</td>
                    <td>{fmtPct(pro / c.n, 2)}</td>
                    <td>{fmtPct(c.gatePass.g1 / c.n)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h3>データ</h3>
        <button
          className="btn btn--danger"
          onClick={() => {
            if (window.confirm('すべてのプレイ記録を削除しますか？\nこの操作は取り消せません。')) onClearRecords();
          }}
        >
          <Trash2 size={18} /> プレイ記録を削除
        </button>
      </section>
    </div>
  );
}

function SimTable({ r }: { r: SimReport }) {
  const pro = r.outcomes.nba + r.outcomes.overseas + r.outcomes.domestic;
  return (
    <div className="sim">
      <table className="table">
        <thead>
          <tr>
            <th>結果</th>
            <th>人数</th>
            <th>割合</th>
            <th>目標</th>
          </tr>
        </thead>
        <tbody>
          {OUTCOMES.map((o) => (
            <tr key={o} className={o === 'nba' ? 'is-gold' : ''}>
              <th>{OUTCOME_LABELS[o]}</th>
              <td>{r.outcomes[o].toLocaleString('ja-JP')}</td>
              <td>{fmtPct(r.outcomes[o] / r.n, 2)}</td>
              <td>{fmtPct(GLOBAL_TARGETS[o])}</td>
            </tr>
          ))}
          <tr>
            <th>プロになれなかった</th>
            <td>{(r.n - pro).toLocaleString('ja-JP')}</td>
            <td>{fmtPct((r.n - pro) / r.n, 2)}</td>
            <td>{fmtPct(1 - GLOBAL_TARGETS.nba - GLOBAL_TARGETS.overseas - GLOBAL_TARGETS.domestic)}</td>
          </tr>
        </tbody>
      </table>
      <table className="table">
        <thead>
          <tr>
            <th>初期の潜在能力</th>
            <th>人数</th>
            <th>NBA</th>
            <th>プロ</th>
          </tr>
        </thead>
        <tbody>
          {r.byPotential.map((b) => (
            <tr key={b.label}>
              <th>{b.label.replace('潜在能力 ', '')}</th>
              <td>{b.n.toLocaleString('ja-JP')}</td>
              <td>{fmtPct(b.nba / Math.max(1, b.n), 3)}</td>
              <td>{fmtPct(b.pro / Math.max(1, b.n), 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        NBAドラフト時の個人確率：平均 {fmtPct(r.avgGateProb.g4)} ／ 評価上位10% {fmtPct(r.avgGateProb.g4Top10)} ／ 下位10%{' '}
        {fmtPct(r.avgGateProb.g4Bottom10)}。無名校からの逆転：{r.gatePass.comeback}人。平均スピン数 {r.avgSpins.toFixed(1)}回。
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>最終評価</th>
            <th>人数</th>
          </tr>
        </thead>
        <tbody>
          {(Object.entries(r.ranks) as [RankId, number][])
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => (
              <tr key={k}>
                <th>{RANK_LABELS[k].name}</th>
                <td>
                  {v.toLocaleString('ja-JP')}（{fmtPct(v / r.n, 3)}）
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
