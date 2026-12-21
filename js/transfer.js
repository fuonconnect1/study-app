// @ts-check
// 記録をQRで移すための、文字への変換と取りこみ
//
// QRの中身：アプリのURL + "#r=" + 版 + "." + 記録 + "." + 記録 …
// 版1の記録：id（ハイフンなし6文字）+ 答え（0〜3）+ 結果（0 まちがい／1 正解／2 運だけ）
//            + 解いた日時（秒、36進数で6文字）+ 理由（UTF-16をbase64urlにしたもの。なければ空）

const TRANSFER_VERSION = "1";
const TRANSFER_MARK = "#r=";
/** QR1枚に入れる上限（文字）。多いと細かくなってカメラで読みにくい */
const QR_MAX_CHARS = 2300;

/** @param {string} text */
function encodeReason(text) {
  let bytes = "";
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    bytes += String.fromCharCode(c >> 8, c & 255);
  }
  return btoa(bytes).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** @param {string} code */
function decodeReason(code) {
  const bytes = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  let text = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    text += String.fromCharCode(bytes.charCodeAt(i) << 8 | bytes.charCodeAt(i + 1));
  }
  return text;
}

/** @param {Answer} a */
function encodeAnswer(a) {
  const result = a.lucky ? 2 : a.correct ? 1 : 0;
  const time = Math.floor(a.at / 1000).toString(36).padStart(6, "0");
  // とても長い理由は、1問だけでQR1枚をこえないように切る
  const reason = a.reason.trim().slice(0, 500);
  return a.id.replace("-", "") + KANA.indexOf(a.answer) + result + time + encodeReason(reason);
}

/**
 * 記録を、QRに入れるURLに変える。1枚に20問まで。文字が多すぎるときは枚数を分ける
 * @param {Answer[]} answers
 * @param {string} appUrl
 * @returns {{ url: string, count: number }[]}
 */
function transferUrls(answers, appUrl) {
  /** @type {{ url: string, count: number }[]} */
  const pages = [];
  for (const a of answers) {
    const part = "." + encodeAnswer(a);
    const page = pages.at(-1);
    if (page && page.count < SET_SIZE && page.url.length + part.length <= QR_MAX_CHARS) {
      page.url += part;
      page.count++;
    } else {
      pages.push({ url: appUrl + TRANSFER_MARK + TRANSFER_VERSION + part, count: 1 });
    }
  }
  return pages;
}

/**
 * URLの # から後ろを記録にもどす。読めない形なら null
 * @param {string} hash
 * @returns {Answer[] | null}
 */
function readTransfer(hash) {
  const [version, ...parts] = hash.slice(TRANSFER_MARK.length).split(".");
  if (version !== TRANSFER_VERSION || parts.length === 0) return null;
  /** @type {Answer[]} */
  const list = [];
  for (const part of parts) {
    const m = /^([A-Z]\d\d[SF])(\d\d)([0-3])([0-2])([0-9a-z]{6})([\w-]*)$/.exec(part);
    if (!m) return null;
    try {
      list.push({
        id: `${m[1]}-${m[2]}`, answer: KANA[Number(m[3])], correct: m[4] !== "0", lucky: m[4] === "2",
        at: parseInt(m[5], 36) * 1000, reason: decodeReason(m[6]),
      });
    } catch {
      return null;
    }
  }
  return list;
}

/**
 * まだ持っていない記録だけを足して、日時の順にそろえる
 * @param {Answer[]} own 自分の記録（ここに足す）
 * @param {Answer[]} incoming
 * @returns {number} 足した数
 */
function mergeAnswers(own, incoming) {
  /** @param {Answer} a QRの日時は秒までなので、秒でくらべる */
  const key = (a) => `${a.id} ${Math.floor(a.at / 1000)}`;
  const known = new Set(own.map(key));
  let added = 0;
  for (const a of incoming) {
    if (known.has(key(a))) continue;
    known.add(key(a));
    own.push(a);
    added++;
  }
  own.sort((a, b) => a.at - b.at);
  return added;
}
