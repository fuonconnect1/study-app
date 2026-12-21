// @ts-check
// 問題データ。形は仕様書の「2. 問題データ」のとおり。
// 中身は js/data/ に試験1回ごとに分けて置く。足すときは index.html と sw.js にも書く。

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {string} exam
 * @property {number} number
 * @property {string} category
 * @property {string} subcategory
 * @property {string} question
 * @property {string[] | string[][]} choices 組み合わせの表のときは、1つ1つがマスのリスト
 * @property {string} answer "ア"〜"エ"
 * @property {string} source
 * @property {boolean} hasFigure
 * @property {boolean} choicesHaveFigure
 * @property {string[]} choiceColumns ふつうは []
 * @property {string} url
 */

/**
 * 図の画像の場所。選択肢の図も、問題文の図と同じ1枚に入れる
 * @param {Question} q
 */
function figurePath(q) {
  return `img/${q.id}.png`;
}

/** @type {Question[]} */
const QUESTIONS = [];
