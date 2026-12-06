// メモ（人名辞典・用語集）：romeo
// 形式は docs/data-format.md。初登場の位置は tools/build.mjs が本文から自動計算（ネタバレ防止に使う）
// 逍遥訳は話者名を略して書く（ロレ・カピ長 など）。略し方も aliases に入れてある
window.BOOK_NOTES = window.BOOK_NOTES || {};
window.BOOK_NOTES['romeo'] = {
 "title": "人物・用語メモ",
 "groups": [
  {
   "label": "モンタギュー家",
   "items": [
    { "ja": "ロミオ", "en": "Romeo", "aliases": ["ローミオー", "Romeo"],
      "desc": "モンタギュー家の一人息子。はじめは片思いの相手ローザラインのことで沈みこんでいる。",
      "descEn": "The only son of the Montagues. At the start he is moping over Rosaline, who does not return his love." },
    { "ja": "モンタギュー", "en": "Montague", "aliases": ["モン長", "Montague"],
      "desc": "モンタギュー家の当主で、ロミオの父。キャピューレット家とは古くからの敵どうし。逍遥訳の話者名は「モン長」。",
      "descEn": "Head of the house of Montague and Romeo’s father, locked in an old feud with the Capulets. Tsubouchi labels his lines ‘モン長’." },
    { "ja": "モンタギュー夫人", "en": "Lady Montague", "aliases": ["モン妻", "Lady Montague"],
      "desc": "モンタギューの妻で、ロミオの母。話者名は「モン妻」。",
      "descEn": "Montague’s wife and Romeo’s mother. Her lines are labelled ‘モン妻’." },
    { "ja": "ベンヺーリオー", "en": "Benvolio", "aliases": ["ベンヺ", "Benvolio"],
      "desc": "モンタギューの甥で、ロミオの友。争いを止めに入る穏やかな人。話者名は「ベンヺ」。",
      "descEn": "Montague’s nephew and Romeo’s friend, a peaceable man who tries to stop fights. His lines are labelled ‘ベンヺ’." },
    { "ja": "バルターザー", "en": "Balthasar", "aliases": ["バルタ", "Balthasar"],
      "desc": "ロミオに仕える下人。話者名は「バルタ」。",
      "descEn": "Romeo’s servant. His lines are labelled ‘バルタ’." }
   ]
  },
  {
   "label": "キャピューレット家",
   "items": [
    { "ja": "ヂュリエット", "en": "Juliet", "aliases": ["ヂューリエット", "ヂュリ", "Juliet"],
      "desc": "キャピューレット家の一人娘。まだ十四にならない。話者名は「ヂュリ」。",
      "descEn": "The only daughter of the Capulets, not yet fourteen. Her lines are labelled ‘ヂュリ’." },
    { "ja": "カピューレット", "en": "Capulet", "aliases": ["キャピューレット", "カピ長", "Capulet"],
      "desc": "キャピューレット家の当主で、ヂュリエットの父。陽気だが短気。話者名は「カピ長」。",
      "descEn": "Head of the house of Capulet and Juliet’s father, jovial but quick-tempered. His lines are labelled ‘カピ長’." },
    { "ja": "カピューレット夫人", "en": "Lady Capulet", "aliases": ["キャピューレット夫人", "カピ妻", "Lady Capulet"],
      "desc": "カピューレットの妻で、ヂュリエットの母。話者名は「カピ妻」。",
      "descEn": "Capulet’s wife and Juliet’s mother. Her lines are labelled ‘カピ妻’." },
    { "ja": "乳母", "en": "the Nurse", "aliases": ["Nurse"],
      "desc": "ヂュリエットを赤子の頃から育ててきた乳母。おしゃべりで下品な冗談も好きだが、姫をかわいがっている。",
      "descEn": "The nurse who has looked after Juliet since she was a baby: talkative and fond of bawdy jokes, but devoted to her." },
    { "ja": "チッバルト", "en": "Tybalt", "aliases": ["チッバ", "Tybalt"],
      "desc": "カピューレット夫人の甥で、ヂュリエットの従兄。喧嘩っ早い剣の名手。話者名は「チッバ」。",
      "descEn": "Lady Capulet’s nephew and Juliet’s cousin, a hot-headed and skilled swordsman. His lines are labelled ‘チッバ’." },
    { "ja": "ピーター", "en": "Peter", "aliases": ["ピータ", "Peter"],
      "desc": "乳母に仕える下人。",
      "descEn": "The Nurse’s servant." }
   ]
  },
  {
   "label": "そのほかの人々",
   "items": [
    { "ja": "ロレンス", "en": "Friar Laurence", "aliases": ["ロレ", "Friar Laurence", "Laurence"],
      "desc": "フランシス派の僧。薬草にくわしく、ロミオが何でも打ち明ける相談相手。話者名は「ロレ」。",
      "descEn": "A Franciscan friar, learned in herbs, in whom Romeo confides everything. His lines are labelled ‘ロレ’." },
    { "ja": "マーキューシオー", "en": "Mercutio", "aliases": ["マーキュ", "Mercutio"],
      "desc": "領主の親族で、ロミオの友。口が達者で、皮肉と洒落が止まらない。話者名は「マーキュ」。",
      "descEn": "A kinsman of the Prince and Romeo’s friend, endlessly witty and full of puns. His lines are labelled ‘マーキュ’." },
    { "ja": "パリス", "en": "Paris", "aliases": ["パーリス", "Paris"],
      "desc": "領主の親族の若い貴公子。ヂュリエットとの縁組みを望んでいる。",
      "descEn": "A young nobleman, kinsman to the Prince, who hopes to marry Juliet." },
    { "ja": "領主", "en": "the Prince", "aliases": ["エスカラス", "Prince", "Escalus"],
      "desc": "ヹローナの領主エスカラス。両家の争いに手を焼いている。",
      "descEn": "Escalus, Prince of Verona, exasperated by the feud between the two houses." },
    { "ja": "ヂョン", "en": "Friar John", "aliases": ["Friar John"],
      "desc": "ロレンスと同じフランシス派の僧。",
      "descEn": "A Franciscan friar of the same order as Laurence." },
    { "ja": "序詞役", "en": "the Chorus", "aliases": ["Chorus"],
      "desc": "幕の前に出て、これから起こることを前もって語る役。",
      "descEn": "The speaker who comes before the curtain and tells the audience what is to come." }
   ]
  },
  {
   "label": "土地",
   "items": [
    { "ja": "ヹローナ", "en": "Verona", "aliases": ["Verona"],
      "desc": "北イタリアの町。物語の舞台。逍遥は V の音を「ヹ」「ヺ」と書き分けた（ヹローナ、ベンヺーリオー）。",
      "descEn": "A town in northern Italy where the play is set. Tsubouchi wrote the V sound with the rare kana ヹ and ヺ (ヹローナ, ベンヺーリオー)." },
    { "ja": "マンチュア", "en": "Mantua", "aliases": ["Mantua"],
      "desc": "ヹローナの南にある町。",
      "descEn": "A town to the south of Verona." }
   ]
  }
 ]
};
