import { ArrowLeft } from 'lucide-react';
import { ICONS } from '../game/engine';
import { ICON_LABELS, ICON_NOTES, RARITY_LABELS } from '../game/labels';
import type { Rarity } from '../game/types';
import { SlotIcon } from './SlotIcon';

const RARITIES: { r: Rarity; desc: string }[] = [
  { r: 'normal', desc: '日々の練習や小さな成長' },
  { r: 'rare', desc: '強豪校からのスカウト・大会での活躍' },
  { r: 'superRare', desc: '全国優勝・プロからの注目・オールスター' },
  { r: 'legend', desc: 'NBAドラフト指名' },
  { r: 'mythic', desc: 'NBA MVP・複数回優勝・殿堂入り' },
];

export function HowToScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen page">
      <header className="page__head">
        <button className="icon-btn" onClick={onBack} aria-label="戻る">
          <ArrowLeft size={22} />
        </button>
        <h2>遊び方</h2>
      </header>
      <section className="panel">
        <h3>ゲームの流れ</h3>
        <ol className="howto-steps">
          <li>
            <strong>選手を作る</strong>名前・ポジション・身長・利き手・背番号を決めます。
          </li>
          <li>
            <strong>スロットを回す</strong>1回で約1年。出たアイコンで能力やイベントが決まります。
          </li>
          <li>
            <strong>選択する</strong>人生の分岐点では3つの道から選びます。どれにもメリットとデメリットがあります。
          </li>
          <li>
            <strong>選抜に挑む</strong>15歳・18歳・22歳、そしてNBAドラフト。能力と実績で確率が決まります。
          </li>
          <li>
            <strong>引退・結果発表</strong>通算成績とタイトルから最終評価と選手カードが作られます。
          </li>
        </ol>
      </section>
      <section className="panel">
        <h3>スロットのアイコン</h3>
        <div className="icon-grid">
          {ICONS.map((id) => (
            <div key={id} className="icon-grid__item">
              <SlotIcon id={id} size={36} />
              <div>
                <strong>{ICON_LABELS[id]}</strong>
                <span>{ICON_NOTES[id]}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="muted">同じアイコンが2つ揃うと効果1.35倍×2、3つ揃うと2.3倍×3の強力なイベントが発生します。</p>
      </section>
      <section className="panel">
        <h3>レア演出</h3>
        <ul className="rarity-list">
          {RARITIES.map(({ r, desc }) => (
            <li key={r}>
              <span className={`rarity-chip rarity-chip--${r}`}>{RARITY_LABELS[r]}</span>
              {desc}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h3>NBAへの道は険しい</h3>
        <p>
          NBA選手になれるのは、全キャリアのうち<strong className="gold">約0.3%</strong>
          （ゲーム内の設計確率）。強豪高校 → 大学・海外 → プロ候補 → NBAドラフトと、4つの選抜をすべて突破する必要があります。
        </p>
        <p>
          選抜確率は運だけでなく、<strong>能力・潜在能力・大会成績・スカウト評価・練習実績・進路</strong>
          で決まります。選抜の直前に、あなたの評価と確率が表示されます。
        </p>
        <p className="muted">能力が高くても必ず選ばれるわけではなく、能力が低くてもわずかな大逆転の可能性があります。</p>
      </section>
      <p className="muted small center">
        本作はNBAおよび実在の団体・選手とは無関係の非公式ファンゲームです。登場するチーム名・選手名はすべて架空です。
      </p>
    </div>
  );
}
