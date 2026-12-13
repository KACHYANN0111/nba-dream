// 10万回のキャリア自動シミュレーションで到達率を検証
// 実行: npm run sim [-- 件数]
import { GLOBAL_TARGETS } from '../src/game/config';
import { OUTCOME_LABELS, RANK_LABELS, fmtPct } from '../src/game/labels';
import { runSimulation, type Policy } from '../src/game/simulate';
import type { Outcome } from '../src/game/types';

const N = Number(process.argv[2] ?? 100000);
const t0 = Date.now();
const main = runSimulation(N, 777, 'random');
console.log(`\n=== NBA DREAM 到達率検証（${N.toLocaleString()}キャリア・選択はランダム） ${(Date.now() - t0) / 1000}秒 ===`);
for (const o of Object.keys(GLOBAL_TARGETS) as Outcome[]) {
  const c = main.outcomes[o];
  console.log(`${OUTCOME_LABELS[o].padEnd(14, '　')} ${String(c).padStart(7)}人  ${fmtPct(c / N, 2).padStart(7)}  （目標 ${fmtPct(GLOBAL_TARGETS[o], 1)}）`);
}
const pro = main.outcomes.nba + main.outcomes.overseas + main.outcomes.domestic;
console.log(`プロになれなかった人数  ${N - pro}人  ${fmtPct((N - pro) / N, 2)}`);
console.log('\n--- 選抜の通過（全体比） ---');
console.log(`強豪高校 ${fmtPct(main.gatePass.g1 / N)} / 次段階 ${fmtPct(main.gatePass.g2 / N)}（うち無名校からの逆転 ${main.gatePass.comeback}人） / プロ候補 ${fmtPct(main.gatePass.g3 / N, 2)} / NBA ${fmtPct(main.gatePass.g4 / N, 3)}`);
console.log(`NBA最終選抜の個人確率: 平均 ${fmtPct(main.avgGateProb.g4)} / 上位10% ${fmtPct(main.avgGateProb.g4Top10)} / 下位10% ${fmtPct(main.avgGateProb.g4Bottom10)}`);
console.log('\n--- 初期潜在能力別（才能の影響） ---');
for (const b of main.byPotential) console.log(`${b.label.padEnd(12)} ${String(b.n).padStart(6)}人  NBA ${fmtPct(b.nba / Math.max(1, b.n), 3)}  プロ ${fmtPct(b.pro / Math.max(1, b.n), 2)}`);
console.log('\n--- 最終ランク分布 ---');
for (const [k, v] of Object.entries(main.ranks)) console.log(`${RANK_LABELS[k as keyof typeof RANK_LABELS].name.padEnd(12, '　')} ${String(v).padStart(7)}  ${fmtPct(v / N, 3)}`);
console.log(`\n平均スピン数 ${main.avgSpins.toFixed(1)} / 殿堂入り ${main.hof}人 / MVP受賞者 ${main.mvpPlayers}人 / 最高スコア ${main.maxScore}`);
console.log('平均スコア:', Object.fromEntries(Object.entries(main.avgScore).map(([k, v]) => [k, Math.round(v)])));

console.log('\n--- 選択の影響（同じ件数で比較） ---');
for (const p of ['strategic', 'random', 'poor'] as Policy[]) {
  const r = p === 'random' ? main : runSimulation(N, 778, p);
  const pr = r.outcomes.nba + r.outcomes.overseas + r.outcomes.domestic;
  console.log(`${p === 'strategic' ? '良い選択' : p === 'random' ? 'ランダム' : '悪い選択'}: NBA ${fmtPct(r.outcomes.nba / N, 3)} / プロ ${fmtPct(pr / N, 2)} / 強豪高校 ${fmtPct(r.gatePass.g1 / N)}`);
}
