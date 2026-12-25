// @ts-check
// 画面にさわらない計算だけを置く（復習の日・セット作り・コピーの文）

/**
 * 1問解くごとの記録
 * @typedef {object} Answer
 * @property {string} id 問題のid
 * @property {string} answer 自分の答え（元の並びのア〜エ）
 * @property {boolean} correct
 * @property {boolean} lucky 「運だけ」か
 * @property {number} at 解いた日時（ミリ秒）
 * @property {string} reason なぜその選択肢にしたか（空でもよい）
 */

const KANA = ["ア", "イ", "ウ", "エ"];
/** 1セットの問題数（画面で変えられる。最初の値） */
const SET_SIZE = 20;
/** 選択肢は文字だけれど、図の中にもア〜エが書いてある問題 */
const KANA_IN_FIGURE = ["R03S-01", "R04F-66"];
/** 復習の間隔（日） */
const INTERVALS = [3, 7, 14];

/** 並び順に使う。問題データにある分野だけが画面に出る */
const SUBCATEGORIES = [
  "基礎理論", "アルゴリズムとプログラミング", "コンピュータ構成要素", "システム構成要素",
  "ソフトウェア", "ハードウェア", "ユーザーインタフェース", "情報メディア", "データベース",
  "ネットワーク", "セキュリティ", "システム開発技術", "ソフトウェア開発管理技術",
  "プロジェクトマネジメント", "サービスマネジメント", "システム監査",
  "システム戦略", "システム企画", "経営戦略マネジメント", "技術戦略マネジメント",
  "ビジネスインダストリ", "企業活動", "法務",
];

/**
 * その日時が何日目か（端末の時刻で、0時に日付が変わる）
 * @param {number} ms
 */
function dayNumber(ms) {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

/** @param {Answer} a まちがい・「運だけ」か */
function needsReview(a) {
  return !a.correct || a.lucky;
}

/**
 * 1つの問題の記録から、次に復習する日を出す
 * @param {Answer[]} answers 同じ問題の記録
 * @returns {number | null} 日の番号。復習がいらなければ null
 */
function reviewDay(answers) {
  let step = -1; // -1 は復習なし
  let due = 0;
  for (const a of [...answers].sort((x, y) => x.at - y.at)) {
    const day = dayNumber(a.at);
    if (needsReview(a)) {
      step = 0;
    } else if (step >= 0 && day >= due) {
      step++;
      if (step === INTERVALS.length) step = -1; // 卒業
    } else {
      continue; // 復習中でない、または復習の日より前の正解
    }
    if (step >= 0) due = day + INTERVALS[step];
  }
  return step >= 0 ? due : null;
}

/**
 * @template T
 * @param {T[]} list
 * @returns {T[]}
 */
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 選択肢を並べかえてよいか。図の中にア〜エがある問題は、図と合わなくなるので元の並びのまま出す
 * @param {Question} q
 */
function canShuffle(q) {
  return !q.choicesHaveFigure && !KANA_IN_FIGURE.includes(q.id);
}

/**
 * 選択肢を出す順を決める。位置で答えを覚えないように、セットを作るたびに変える
 * @param {string[]} ids 出す問題
 * @param {Question[]} questions
 * @returns {string[]} 問題ごとの並び。元の記号で書く（"ウアエイ" なら、いちばん上が元のウ）
 */
function makeOrders(ids, questions) {
  return ids.map((id) => {
    const q = questions.find((x) => x.id === id);
    return (q && canShuffle(q) ? shuffle(KANA) : KANA).join("");
  });
}

/**
 * 今日出せる問題だけにする（復習の日がまだの問題を外す）
 * @param {Question[]} range チェックした範囲の問題
 * @param {Answer[]} answers 全部の記録
 * @param {number} now
 */
function available(range, answers, now) {
  const today = dayNumber(now);
  return range.filter((q) => {
    const due = reviewDay(answers.filter((a) => a.id === q.id));
    return due === null || due <= today;
  });
}

/**
 * 今日やる復習の問題だけにする（復習の日が来たもの）
 * @param {Question[]} range チェックした範囲の問題
 * @param {Answer[]} answers 全部の記録
 * @param {number} now
 */
function dueReviews(range, answers, now) {
  const today = dayNumber(now);
  return range.filter((q) => {
    const due = reviewDay(answers.filter((a) => a.id === q.id));
    return due !== null && due <= today;
  });
}

/**
 * 1セットぶんの問題を選んで、分野をばらばらに並べる
 * 選ぶ順：日が来た復習 → まだ解いていない → 解いた（復習なし）
 * 復習の日がまだの問題は出さないので、size に足りないこともある
 * @param {Question[]} range チェックした範囲の問題
 * @param {Answer[]} answers 全部の記録
 * @param {number} now
 * @param {number} size 問題数
 * @returns {string[]} 問題のid
 */
function makeSet(range, answers, now, size) {
  /** @type {{ q: Question, rank: number, due: number }[]} */
  const items = shuffle(available(range, answers, now)).map((q) => {
    const own = answers.filter((a) => a.id === q.id);
    const due = reviewDay(own);
    if (due !== null) return { q, rank: 0, due };
    return { q, rank: own.length === 0 ? 1 : 2, due: 0 };
  });
  items.sort((a, b) => a.rank - b.rank || a.due - b.due);
  return shuffle(items.slice(0, size).map((x) => x.q.id));
}

/**
 * 何回目のまちがいか。同じ日に何度外しても1回と数える。「運だけ」は当たりなので数えない
 * @param {Answer} a 外した記録
 * @param {Answer[]} history 全部の記録
 */
function missCount(a, history) {
  const misses = history.filter((x) => x.id === a.id && !x.correct && x.at <= a.at);
  return new Set(misses.map((x) => dayNumber(x.at))).size;
}

/**
 * Claudeに送る文を作る。同じ問題を何度も外したときは、最後の1回だけ入れる
 * 2回目からのまちがいには、何回目かを書く（くわしく見直す問題を選ぶため）
 * @param {Answer[]} answers 文に入れる記録
 * @param {Question[]} questions
 * @param {number} now
 * @param {Answer[]} history 全部の記録（何回目かを数えるのに使う）
 */
function copyText(answers, questions, now, history) {
  /** @type {Map<string, Answer>} */
  const last = new Map();
  for (const a of answers) if (needsReview(a)) last.set(a.id, a);

  const blocks = [];
  for (const a of last.values()) {
    const q = questions.find((x) => x.id === a.id);
    if (!q) continue;
    const misses = a.correct ? 0 : missCount(a, history);
    const lines = [`${a.id}${a.correct ? " 運だけ" : ""} 自分${a.answer} 正解${q.answer}${misses > 1 ? ` まちがい${misses}回目` : ""}`];
    if (a.reason.trim()) lines.push(`なぜ：${a.reason.trim()}`);
    lines.push(`問題：${q.hasFigure || q.choicesHaveFigure ? "（図あり）" : ""}${q.question}`);
    if (!q.choicesHaveFigure) {
      lines.push(q.choices.map((c, i) => {
        const text = typeof c === "string" ? c : c.map((cell, j) => `${q.choiceColumns[j]}：${cell}`).join("、");
        return `${KANA[i]} ${text}`;
      }).join("／"));
    }
    blocks.push(lines.join("\n"));
  }
  const d = new Date(now);
  return [`${d.getMonth() + 1}/${d.getDate()} 復習 ${blocks.length}問`, ...blocks].join("\n\n");
}
