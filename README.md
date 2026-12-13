# NBA DREAM

**FROM STREET COURT TO THE WORLD** — スロットを回して少年の選手人生を進める、ブラウザ向けバスケットボール人生シミュレーションです（1プレイ約1〜2分）。

**遊ぶ：https://nba-dream.pages.dev** （スマートフォンでもそのまま遊べます）

React + TypeScript + Vite で作っています。外部APIは使わず、効果音は Web Audio API で生成し、記録は localStorage に保存します。

> 本作は NBA（National Basketball Association）および実在の団体・選手とは無関係の非公式ファンゲームです。登場するチーム名・選手名はすべて架空で、公式のロゴ・肖像・素材は使用していません。

## 起動方法

```bash
cd nba-dream
npm install
npm run dev        # http://localhost:5180
npm run build      # dist/ に本番ビルド
npm run preview    # ビルド結果を確認
```

## 確率の検証・調整

```bash
npm run sim            # 10万キャリアを自動生成して到達率を集計
npm run calibrate      # 目標到達率に合わせて src/game/calibration.ts を再生成
```

ゲーム内の「設定 → 確率検証」でも、ブラウザ上で10万回のシミュレーションを実行できます。

確率を変えるときの手順:
1. `src/game/config.ts` の値を変更する（目標到達率、選抜の重み・傾き・上限/下限、スロットの重み、成長量など）
2. `npm run calibrate` を実行する（全体の到達率が目標に合うよう、補正値を再計算します）
3. `npm run sim` で確認する

## 遊び方

1. 選手名・ポジション・身長・利き手・背番号を決める
2. 「スピン」で1年ずつ進める。3つのリールのアイコンで能力とイベントが決まる（2つ揃い・3つ揃いで強力なイベント）
3. 人生の分岐点で3つの選択肢から選ぶ（どれにもメリットとデメリットがある）
4. 15歳・18歳・22歳の選抜とNBAドラフトに挑む。直前に自分の選抜確率と評価ランクが表示される
5. 引退すると結果発表が始まり、最終評価と選手カード（PNG保存・シェア可）が作られる

## NBA入りの確率設計（B方式：成長・実績連動型）

| 選抜 | 全体の累積目標 |
|---|---|
| 強豪高校への選抜（15歳） | 50% |
| 大学・海外への選抜（18歳） | 10% |
| プロ候補への選抜（22歳） | 3% |
| NBAドラフト指名 | **0.3%** |

各選抜の個人確率は「総合力・潜在能力・大会成績・スカウト評価・練習実績・身長適性」に進路の補正を加えた評価値から決まり、下限（大逆転の余地）と上限（必ず通るわけではない）があります。
ゲーム全体の目標（`GLOBAL_TARGETS` / `GATE_TARGETS`）と個人の選抜パラメータ（`SELECTION`）は分けて管理しています。

最終到達率の目標: NBA 0.3% ／ 海外プロ 0.7% ／ 国内プロ 2.0% ／ 大学・強豪で活躍 12% ／ 高校・大学で活躍 35% ／ その他 50%
（ゲーム用の設計確率で、実際の統計ではありません）

## 主要ファイル

| ファイル | 役割 |
|---|---|
| `src/game/config.ts` | **バランス設定**（目標到達率・選抜パラメータ・スロットの重み・成長量・プロの基準） |
| `src/game/calibration.ts` | 選抜の補正値（`npm run calibrate` で自動生成） |
| `src/game/engine.ts` | キャリア進行エンジン（スロット・能力成長・選択・選抜・プロのシーズン）。UIとシミュレーションで共通 |
| `src/game/selection.ts` | 個人の選抜確率の計算 |
| `src/game/score.ts` | キャリア合計ポイント・殿堂入り判定・最終ランク |
| `src/game/simulate.ts` | 大量の自動シミュレーションと集計 |
| `src/game/events.ts` / `choices.ts` / `labels.ts` | イベント文章・選択肢・日本語ラベル |
| `src/game/audio.ts` | Web Audio API の効果音 |
| `src/game/storage.ts` | localStorage（設定・プレイ記録） |
| `src/game/card.ts` | 選手カード画像（Canvas → PNG） |
| `src/components/*` | 各画面（タイトル・選手作成・ゲーム・結果発表・記録・設定） |
| `scripts/simulate.ts` / `scripts/calibrate.ts` | CLI の検証・補正ツール |

開発時は URL に `?lucky` を付けると全選抜が通りやすくなります（ドラフト演出の確認用。本番ビルドでは無効）。

## Cloudflare Pages への公開

**Git 連携の場合**（GitHub にプッシュ済み）
1. Cloudflare ダッシュボード → Workers & Pages → Create → Pages → Connect to Git
2. リポジトリを選ぶ
3. Framework preset: `Vite` ／ Build command: `npm run build` ／ Build output directory: `dist`
   （リポジトリのルートがこのフォルダでない場合は、Root directory に `nba-dream` を指定）
4. Save and Deploy

**CLI で直接アップロードする場合**（現在の公開方法）
```bash
npm run deploy   # ビルドして nba-dream.pages.dev に反映
```

単一ページ構成なので、ルーティングの追加設定は不要です。`public/_headers` で静的アセットを長期キャッシュします。
