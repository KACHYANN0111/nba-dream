// スロット結果のイベント文章（短く・テンポよく）
import type { ComboKind, IconId, StageId } from './types';

export interface StageContext {
  place: string;
  tourney: string;
  bigTourney: string;
  scouter: string;
}

export const STAGE_CONTEXT: Record<StageId, StageContext> = {
  child: { place: '公園のコート', tourney: 'ミニバス大会', bigTourney: '県ミニバス大会', scouter: '地元クラブのコーチ' },
  junior: { place: '中学の体育館', tourney: '地区大会', bigTourney: '全国中学大会', scouter: '強豪クラブのスカウト' },
  high: { place: '高校の体育館', tourney: '県大会', bigTourney: '全国高校選手権', scouter: '大学のスカウト' },
  path: { place: 'アリーナ', tourney: 'リーグ戦', bigTourney: 'リーグ決勝', scouter: 'プロのスカウト' },
  lowPath: { place: '大学の体育館', tourney: 'リーグ戦', bigTourney: '地域リーグ決勝', scouter: '社会人チームのスカウト' },
  pro: { place: 'アリーナ', tourney: 'レギュラーシーズン', bigTourney: 'ファイナル', scouter: 'フロント' },
};

type Template = { title: string; text: string };
type Library = Record<IconId, Record<ComboKind, Template[]>>;

export const EVENT_LIBRARY: Library = {
  BALL: {
    single: [
      { title: 'シュート練習', text: '{place}で毎日100本のシュート。指先の感覚が少し変わった。' },
      { title: 'リングの音', text: 'ネットを揺らす音が心地いい。シュートの軌道が安定してきた。' },
      { title: '居残り練習', text: '最後まで残ってシュートを打ち続けた。' },
    ],
    pair: [
      { title: 'シュートが止まらない', text: '練習試合で外す気がしない。シュート力が大きく伸びた！' },
      { title: '新しいフォーム', text: 'フォームを作り直して、遠くからでも決まるようになった！' },
    ],
    triple: [
      { title: 'シューター覚醒', text: '打てば決まる。周りがざわつくほどのシュート力を手に入れた！' },
      { title: '止まらない連続得点', text: '{tourney}で連続得点の大記録。「あいつに打たせるな」が合言葉に！' },
    ],
  },
  SHOES: {
    single: [
      { title: '新しいシューズ', text: '足になじむ一足。コートを蹴る感覚が軽い。' },
      { title: 'ダッシュ練習', text: '坂道ダッシュで脚力を鍛えた。' },
      { title: '縄跳び千回', text: '地道な縄跳びでバネがついてきた。' },
    ],
    pair: [
      { title: '一歩目が変わった', text: '誰も追いつけない一歩目。スピードとジャンプ力が大きく伸びた！' },
      { title: 'リングに手が届いた', text: '初めてリングに手が届いた。跳躍力が一気に伸びた！' },
    ],
    triple: [
      { title: '身体能力が爆発', text: '{place}が静まり返るダンク。身体能力が一気に覚醒した！' },
      { title: '異次元の加速', text: '速攻で誰も触れられない。陸上部からも声がかかるほどの脚力に！' },
    ],
  },
  TRAINING: {
    single: [
      { title: '基礎練習', text: '地味な練習を積み重ねた。' },
      { title: '朝練', text: '誰よりも早く{place}に来た。' },
      { title: '体幹トレーニング', text: '当たり負けしない身体を作った。' },
    ],
    pair: [
      { title: '猛特訓', text: 'コーチとのマンツーマン特訓。全体的に能力が伸びた！' },
      { title: '合宿で成長', text: '厳しい合宿を乗り越え、一回り大きくなった！' },
    ],
    triple: [
      { title: '限界突破', text: '練習量は誰にも負けない。全能力が大きく伸び、潜在能力まで高まった！' },
      { title: '鬼の特訓', text: '仲間が驚く練習量。努力が才能を追い越し始めた！' },
    ],
  },
  TROPHY: {
    single: [
      { title: '試合で活躍', text: '{tourney}で二桁得点。チームの勝利に貢献した。' },
      { title: '初めての勝利', text: '{tourney}で勝利。試合の流れが読めてきた。' },
      { title: '粘りの勝利', text: '接戦をものにした。勝負強さが身についた。' },
    ],
    pair: [
      { title: '大会で躍進', text: '{tourney}でベスト4！大会優秀選手に選ばれた！' },
      { title: 'エースの仕事', text: '決勝点を決めて{tourney}を勝ち抜いた！' },
    ],
    triple: [
      { title: '頂点に立った', text: '{bigTourney}で優勝！大会MVPに輝いた！' },
      { title: '伝説の決勝', text: '{bigTourney}決勝で40得点。歴史に残る優勝を果たした！' },
    ],
  },
  SCOUT: {
    single: [
      { title: '視線を感じる', text: '観客席に{scouter}の姿があった。' },
      { title: '名前を覚えられた', text: '{scouter}のメモに名前が書かれた。' },
      { title: '練習を見学された', text: '{scouter}が練習を見に来た。' },
    ],
    pair: [
      { title: '注目選手に', text: '{scouter}が何度も足を運ぶ。評価が大きく上がった！' },
      { title: 'スカウトの熱視線', text: '「来年が楽しみだ」と{scouter}が言った。' },
    ],
    triple: [
      { title: '争奪戦', text: '複数の{scouter}が同じ日に視察。注目度が一気に跳ね上がった！' },
      { title: '一番の注目株', text: '専門誌に「今もっとも注目すべき選手」として紹介された！' },
    ],
  },
  CONTRACT: {
    single: [
      { title: '大人の世界', text: '契約の話を耳にした。プロの世界を少し意識した。' },
      { title: '練習生として参加', text: 'プロチームの練習に参加。レベルの違いを肌で感じた。' },
    ],
    pair: [
      { title: 'プロからの関心', text: 'プロチームから練習参加の誘い。評価が上がった！' },
      { title: '代理人が接触', text: '代理人が名刺を持ってきた。プロが現実味を帯びてきた！' },
    ],
    triple: [
      { title: '異例のオファー', text: '複数のプロチームから異例のオファーが届いた！' },
      { title: '争奪戦勃発', text: 'プロチームが獲得を狙って動き出した！' },
    ],
  },
  DRAFT: {
    single: [
      { title: '海の向こうの目', text: 'NBAスカウトのリストに名前が載ったという噂。' },
      { title: '映像が拡散', text: 'プレー映像が海外で話題になった。' },
    ],
    pair: [
      { title: 'NBAスカウトが視察', text: 'NBAのスカウトが試合を見に来た！評価が急上昇！' },
      { title: '海外キャンプ招待', text: '世界のトップ選手が集まるキャンプに招待された！' },
    ],
    triple: [
      { title: 'NBAが注目', text: 'NBA複数球団のスカウトが同時に視察。世界がその名を知った！' },
      { title: '世界ランキング入り', text: '世界の有望選手ランキングに名前が載った！' },
    ],
  },
  CROWN: {
    single: [
      { title: 'スターの片鱗', text: '観客の視線を集める何かがある。' },
      { title: '主役の自覚', text: '大事な場面でボールを要求できるようになった。' },
    ],
    pair: [
      { title: 'スターの素質', text: '「あの子は特別だ」と誰もが言い始めた。潜在能力が上がった！' },
      { title: 'カリスマ', text: 'チームの中心として仲間を引っ張った！' },
    ],
    triple: [
      { title: 'スターへの道', text: '才能が完全に開花。誰もが未来のスターだと確信した！' },
      { title: '選ばれし者', text: 'コートに立つだけで空気が変わる。スターの道が開けた！' },
    ],
  },
};

export function fillTemplate(text: string, ctx: StageContext): string {
  return text
    .replace('{place}', ctx.place)
    .replace('{tourney}', ctx.tourney)
    .replace('{bigTourney}', ctx.bigTourney)
    .replace('{scouter}', ctx.scouter);
}

/** アマチュアの大会実績名（トロフィー揃いで記録） */
export const AMATEUR_TITLES: Record<StageId, { triple: string; pair: string }> = {
  child: { triple: '県ミニバス大会優勝', pair: 'ミニバス大会優秀選手' },
  junior: { triple: '全国中学大会優勝', pair: '地区大会ベスト4' },
  high: { triple: '全国高校選手権優勝', pair: '県大会優秀選手' },
  path: { triple: 'リーグ優勝・MVP', pair: 'リーグ優秀選手' },
  lowPath: { triple: '地域リーグ優勝', pair: 'リーグ優秀選手' },
  pro: { triple: 'リーグ優勝', pair: 'ベスト5' },
};

// ---------------- チーム名（すべて架空） ----------------
export const TEAMS = {
  child: ['城南ジュニアーズ', '港北ミニバスクラブ', 'みどり台スターズ', '川辺ブルーキッズ'],
  juniorLocal: ['市立第二中学校', '北が丘中学校', '南浜中学校'],
  juniorElite: ['東都ユースクラブ', '関西ジュニアアカデミー', '湾岸ユースエリート'],
  highElite: ['桜嶺学園高校', '明峰工業高校', '白鷹学院高校', '洛陽大附属高校'],
  highLocal: ['市立北が丘高校', '県立南浜高校', '県立緑ヶ丘高校'],
  college: ['青峰大学', '東亜体育大学', 'ウエストリッジ大学（アメリカ）', 'レイクショア大学（アメリカ）'],
  overseasYouth: ['リヨン・ブルーオークス下部組織（フランス）', 'ベオグラード・アイアンズ育成（セルビア）', 'バレンシア・ソルズ下部（スペイン）'],
  proChallenge: ['湾岸シーホークス', '北都スノーウルブズ', '浪速サンダース', '博多ブレイカーズ'],
  lowUniv: ['城北大学', '湘南経済大学', '中央工科大学'],
  lowClub: ['クラブチーム「ストリートキングス」', '社会人チーム「港運ドルフィンズ」'],
  nba: [
    'ハーバーシティ・タイズ',
    'デザート・ホークス',
    'メトロ・ネオンズ',
    'ノーザン・ブリザード',
    'ベイエリア・シグナルズ',
    'グランドリバー・ストームズ',
    'ゴールドコースト・ソーラーズ',
    'スチールタウン・フォージ',
  ],
  overseas: [
    'リヨン・ブルーオークス（フランス）',
    'ベオグラード・アイアンズ（セルビア）',
    'イスタンブール・ナイツ（トルコ）',
    'バレンシア・ソルズ（スペイン）',
    'メルボルン・サザンクロス（オーストラリア）',
  ],
  domestic: ['湾岸シーホークス', '北都スノーウルブズ', '浪速サンダース', '博多ブレイカーズ', '杜の都フェニックス'],
} as const;
