// @ts-check
// 問題データ。形は仕様書の「2. 問題データ」のとおり。
// 今入っているのは動作確認用に作ったサンプルで、過去問ではない。本物を入れるときに全部消す。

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
 * サンプルの共通部分を埋める（本物のデータでは使わない）
 * @param {string} exam
 * @param {string} prefix
 * @param {number} number
 * @param {string} category
 * @param {string} subcategory
 * @param {string} question
 * @param {string[] | string[][]} choices
 * @param {string} answer
 * @param {Partial<Question>} [extra]
 * @returns {Question}
 */
function sample(exam, prefix, number, category, subcategory, question, choices, answer, extra) {
  return {
    id: `${prefix}-${String(number).padStart(2, "0")}`,
    exam, number, category, subcategory, question, choices, answer,
    source: "動作確認用のサンプル（過去問ではありません）",
    hasFigure: false, choicesHaveFigure: false, choiceColumns: [],
    url: "https://www.ap-siken.com/",
    ...extra,
  };
}

/** @type {Question[]} */
const QUESTIONS = [
  sample("サンプルA", "X01S", 1, "テクノロジ系", "基礎理論",
    "2進数 1011 と 0110 の、ビットごとの排他的論理和はどれか。",
    ["0010", "1101", "1111", "1001"], "イ"),
  sample("サンプルA", "X01S", 2, "テクノロジ系", "基礎理論",
    "8ビットの2の補数表現で表せる、最小の整数はどれか。",
    ["-256", "-255", "-128", "-127"], "ウ"),
  sample("サンプルA", "X01S", 3, "テクノロジ系", "アルゴリズムとプログラミング",
    "整列済みの1,000件のデータを2分探索するとき、比較回数は最大で何回か。",
    ["10", "32", "500", "1,000"], "ア"),
  sample("サンプルA", "X01S", 4, "テクノロジ系", "データベース",
    "関係データベースで表を正規化する主な目的はどれか。",
    ["検索を必ず速くする", "データを暗号化する", "表の数を減らす", "データの重複を減らし、更新時の不整合を防ぐ"], "エ"),
  sample("サンプルA", "X01S", 5, "テクノロジ系", "ネットワーク",
    "IPv4のネットワークで、IPアドレスからMACアドレスを求めるプロトコルはどれか。",
    ["DHCP", "DNS", "ARP", "ICMP"], "ウ"),
  sample("サンプルA", "X01S", 6, "テクノロジ系", "セキュリティ",
    "公開鍵暗号方式で、送信者が受信者だけに読める文書を送る。暗号化に使う鍵 a と、復号に使う鍵 b の組み合わせはどれか。",
    [["送信者の公開鍵", "送信者の秘密鍵"], ["送信者の秘密鍵", "送信者の公開鍵"], ["受信者の秘密鍵", "受信者の公開鍵"], ["受信者の公開鍵", "受信者の秘密鍵"]],
    "エ", { choiceColumns: ["a", "b"] }),
  sample("サンプルB", "X02F", 1, "テクノロジ系", "ネットワーク",
    "（図ありの表示を確かめる問題。正解はア）",
    ["正解", "まちがい1", "まちがい2", "まちがい3"], "ア", { hasFigure: true }),
  sample("サンプルB", "X02F", 2, "テクノロジ系", "基礎理論",
    "（選択肢が図のときの表示を確かめる問題。正解はイ）",
    ["", "", "", ""], "イ", { choicesHaveFigure: true }),
  sample("サンプルB", "X02F", 3, "マネジメント系", "プロジェクトマネジメント",
    "プロジェクトのクリティカルパスの説明はどれか。",
    ["開始から終了までの所要日数が最も長い経路", "費用が最も多くかかる経路", "作業の数が最も多い経路", "担当者が最も多い経路"], "ア"),
  sample("サンプルB", "X02F", 4, "マネジメント系", "システム監査",
    "システム監査人の立場として、適切なものはどれか。",
    ["監査対象のシステムの開発責任者を兼ねる", "監査対象の部門から独立している", "監査対象の部門長の指示で結論を決める", "指摘した問題を自分で改修する"], "イ"),
  sample("サンプルB", "X02F", 5, "ストラテジ系", "経営戦略マネジメント",
    "SWOT分析で、自社にとってプラスになる外部環境の要因はどれか。",
    ["強み", "弱み", "機会", "脅威"], "ウ"),
  sample("サンプルB", "X02F", 6, "ストラテジ系", "法務",
    "著作権法で、保護の対象にならないものはどれか。",
    ["ソースコード", "プログラム言語", "操作マニュアル", "創作性のあるデータベース"], "イ"),
];
