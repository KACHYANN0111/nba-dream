// 選択イベント（メリット・デメリット付き）
import type { ChoiceDef, ChoiceId } from './types';

export const CHOICES: Record<ChoiceId, ChoiceDef> = {
  childClub: {
    id: 'childClub',
    title: '地元クラブから誘いが来た！',
    description: 'バスケを始めて1年。どこで腕を磨く？',
    options: [
      { id: 'club', label: '地元のミニバスクラブに入る', merit: 'IQ・スタミナ・大会経験が伸びる', demerit: '個人技の伸びは控えめ' },
      { id: 'street', label: 'ストリートコートで腕を磨く', merit: 'ドリブルとシュートが大きく伸びる', demerit: '大会経験がなくIQが下がる' },
      { id: 'track', label: '陸上クラブと掛け持ちする', merit: 'スピードとジャンプ力が伸びる', demerit: 'シュートの練習時間が減る' },
    ],
  },
  juniorScout: {
    id: 'juniorScout',
    title: '強豪クラブからスカウトが届いた！',
    description: '中学1年の冬。あなたの決断は？',
    options: [
      { id: 'elite', label: '強豪クラブに移籍する', merit: '練習の質とスカウト評価が上がる', demerit: 'レギュラー争いで出場機会が減るかも' },
      { id: 'ace', label: '地元チームでエースを続ける', merit: '試合経験と大会成績が積み上がる', demerit: 'スカウトの目に留まりにくい' },
      { id: 'trainer', label: '個人トレーナーをつける', merit: '能力と練習実績が大きく伸びる', demerit: '注目度は上がらない' },
    ],
  },
  highFocus: {
    id: 'highFocus',
    title: '高校での目標を決めよう',
    description: '高校1年。3年間をどう過ごす？',
    options: [
      { id: 'team', label: 'チームで全国制覇を目指す', merit: '大会成績とIQが大きく伸びる', demerit: '個人能力の伸びは小さい' },
      { id: 'skill', label: '個人スキルを徹底強化する', merit: 'シュート・ドリブルが大きく伸びる', demerit: '大会成績が伸びにくい' },
      { id: 'camp', label: '海外キャンプに参加する', merit: 'スカウト評価と潜在能力が上がる', demerit: '慣れない環境でケガの恐れ' },
    ],
  },
  path: {
    id: 'path',
    title: '進路のオファーが届いた！',
    description: '18歳。人生最大の決断。',
    options: [
      { id: 'college', label: '強豪大学に進学する', merit: '成長率が高く、NBAドラフト評価が上がる', demerit: '海外プロへの道は遠くなる' },
      { id: 'overseas', label: '海外リーグに挑戦する', merit: '海外プロへの道が開け、評価も上がる', demerit: '環境に適応できないリスク' },
      { id: 'pro', label: 'プロチームに挑戦する', merit: 'プロ候補に選ばれやすい', demerit: '成長が鈍り、NBA評価は下がる' },
    ],
  },
  lowPath: {
    id: 'lowPath',
    title: 'それでもバスケを続ける',
    description: '18歳。次の舞台を選ぼう。',
    options: [
      { id: 'univ', label: '一般大学でバスケを続ける', merit: '成長が続き、活躍のチャンスが広がる', demerit: '練習環境は強豪ほど整っていない' },
      { id: 'club', label: '社会人クラブでプレーする', merit: 'IQとスタミナが伸びる', demerit: '成長が鈍り、注目されにくい' },
    ],
  },
  proMove: {
    id: 'proMove',
    title: '移籍の打診が来た！',
    description: 'プロ3年目のオフ。代理人が3つの道を示した。',
    options: [
      { id: 'contender', label: '優勝候補チームへ移籍', merit: '優勝のチャンスが大きく上がる', demerit: '出場時間が減り個人成績が下がる' },
      { id: 'ace', label: '残留してエースになる', merit: '個人成績とオールスターの可能性が上がる', demerit: '優勝は遠のく' },
      { id: 'money', label: '大型契約を結ぶ', merit: '年俸が大きく上がる', demerit: 'わずかに成績が落ちる' },
    ],
  },
};
