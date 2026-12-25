// @ts-check
// 画面と保存

/**
 * 解きかけのセット
 * @typedef {object} Session
 * @property {string[]} ids 出す問題
 * @property {string[]} orders 選択肢を出す順（ids と同じ並び。途中で開き直しても変わらないように残す）
 * @property {number} pos 今の問題（0から）
 * @property {number[]} ats 解いた記録の日時。ats.length > pos なら今の問題は答え合わせ済み
 * @property {boolean} finished 結果の画面まで来たか
 */

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
function load(key, fallback) {
  const text = localStorage.getItem(key);
  return text === null ? fallback : JSON.parse(text);
}

/** @type {Answer[]} */
const answers = load("study-app.answers", []);
/** @type {Session | null} */
let session = load("study-app.session", null);

function save() {
  localStorage.setItem("study-app.answers", JSON.stringify(answers));
  if (session) localStorage.setItem("study-app.session", JSON.stringify(session));
  else localStorage.removeItem("study-app.session");
}

const topBar = /** @type {HTMLElement} */ (document.getElementById("top"));
const main = /** @type {HTMLElement} */ (document.getElementById("main"));
const bar = /** @type {HTMLElement} */ (document.getElementById("bar"));

/**
 * 要素を作る
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {Partial<HTMLElementTagNameMap[K]>} [props]
 * @param {...(Node | string)} children
 * @returns {HTMLElementTagNameMap[K]}
 */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** まだ答え合わせしていない、選んだだけの選択肢（ア〜エ）。保存はしない */
let picked = "";

/**
 * 画面の中身を入れかえる
 * @param {Node[]} head 上のバー（問題の画面だけ）
 * @param {Node[]} body
 * @param {Node[]} foot 下のボタン
 * @param {string} [tone] 下を答え合わせの帯にするときのクラス
 */
function show(head, body, foot, tone = "") {
  topBar.replaceChildren(...head);
  main.replaceChildren(...body);
  bar.className = tone;
  bar.replaceChildren(...foot);
}

function render() {
  if (!session) showSelect();
  else if (session.finished) showResult(session);
  else showQuestion(session);
}

/** 画面を切りかえて、いちばん上から見せる */
function go() {
  picked = "";
  save();
  render();
  scrollTo(0, 0);
}

// ---- 分野と年度の選択 ----

/** 試験の直前に解くために取っておく年度。最初はチェックを外しておく */
const KEPT_EXAMS = ["令和7年度秋期", "令和7年度春期"];

function showSelect() {
  /** @param {string} value */
  const box = (value) => el("input", { type: "checkbox", checked: true, value });

  /**
   * 親のチェックで、中のチェックをまとめて付け外しする
   * @param {string} name
   * @param {HTMLInputElement[]} children
   * @param {boolean} [foldable] 中のチェックを折りたためるようにする（最初は閉じておく）
   */
  const group = (name, children, foldable = false) => {
    const parent = box(name);
    parent.onchange = () => children.forEach((c) => (c.checked = parent.checked));
    const sync = () => {
      const n = children.filter((x) => x.checked).length;
      parent.checked = n === children.length;
      parent.indeterminate = n > 0 && n < children.length;
    };
    children.forEach((c) => (c.onchange = sync));
    sync();
    const chips = el("div", { className: "chips" }, ...children.map((c) => el("label", {}, c, c.value)));
    if (!foldable) return el("div", { className: "group" }, el("label", {}, parent, name), chips);

    // 閉じていても、いくつ選んでいるか分かるように数を出す
    const fold = el("button", { className: "fold" });
    const show = (/** @type {boolean} */ open) => {
      chips.hidden = !open;
      fold.setAttribute("aria-expanded", String(open));
      fold.textContent = `${children.filter((c) => c.checked).length} / ${children.length}　${open ? "▲" : "▼"}`;
    };
    fold.onclick = () => show(chips.hidden);
    parent.addEventListener("change", () => show(!chips.hidden));
    children.forEach((c) => c.addEventListener("change", () => show(!chips.hidden)));
    show(false);
    return el("div", { className: "group" }, el("div", { className: "row" }, el("label", {}, parent, name), fold), chips);
  };

  const exams = [...new Set(QUESTIONS.map((q) => q.exam))].map(box);
  exams.forEach((e) => (e.checked = !KEPT_EXAMS.includes(e.value)));
  /** @type {HTMLInputElement[]} */
  const subs = [];
  const fields = [...new Set(QUESTIONS.map((q) => q.category))].map((category) => {
    const names = new Set(QUESTIONS.filter((q) => q.category === category).map((q) => q.subcategory));
    const children = SUBCATEGORIES.filter((s) => names.has(s)).map(box);
    subs.push(...children);
    return group(category, children, true);
  });

  const count = el("p", { className: "small" });
  const range = () => QUESTIONS.filter((q) =>
    exams.some((e) => e.checked && e.value === q.exam) && subs.some((s) => s.checked && s.value === q.subcategory));

  // 復習の日が来た問題だけを出す。最初はいつも外しておく（ふだんは新しい問題も混ぜる）
  const reviewOnly = el("input", { type: "checkbox" });
  const reviewLabel = el("span");

  // 問題数。前に入れた数を覚えておく
  const amount = el("input", { type: "number", min: "1", inputMode: "numeric", value: String(load("study-app.size", SET_SIZE)) });
  amount.onfocus = () => amount.select();
  /** 入れた問題数。空や0など、使えない数なら 0 */
  const size = () => Math.max(0, Math.floor(Number(amount.value)) || 0);

  const start = el("button", { className: "main", onclick: () => {
    localStorage.setItem("study-app.size", String(size()));
    const from = reviewOnly.checked ? dueReviews(range(), answers, Date.now()) : range();
    const ids = makeSet(from, answers, Date.now(), size());
    session = { ids, orders: makeOrders(ids, QUESTIONS), pos: 0, ats: [], finished: false };
    go();
  } }, "はじめる");

  const update = () => {
    const all = range();
    const free = available(all, answers, Date.now()).length;
    const due = dueReviews(all, answers, Date.now()).length;
    const n = reviewOnly.checked ? due : free;
    const waiting = all.length - free;
    reviewLabel.textContent = `復習の問題だけ（今日 ${due}問）`;
    count.textContent = `${reviewOnly.checked ? "復習" : ""}${n}問の中から${Math.min(n, size())}問` + (waiting > 0 ? `（ほかに、復習の日がまだの問題が${waiting}問）` : "");
    start.disabled = Math.min(n, size()) === 0;
  };
  const form = el("div", {},
    el("div", { className: "row" }, el("label", {}, reviewOnly, reviewLabel)),
    el("h2", {}, "分野"), ...fields,
    el("h2", {}, "年度"), group("すべての年度", exams));
  form.addEventListener("change", update);
  amount.oninput = update;
  update();

  show([], [el("h1", {}, "応用情報 科目A"), form, count], [el("label", { className: "amount" }, amount, "問"), start]);
}

// ---- 問題と答え合わせ ----

/** 出している問題の図。答え合わせのたびに読み直すと画面がずれるので、使い回す */
let figure = el("img");

/**
 * @param {Session} s
 * @param {boolean} [justChecked] 答え合わせを押した直後か（帯を下から出す）
 */
function showQuestion(s, justChecked = false) {
  const q = /** @type {Question} */ (QUESTIONS.find((x) => x.id === s.ids[s.pos]));
  const done = s.ats.length > s.pos ? answers.find((a) => a.at === s.ats[s.pos] && a.id === q.id) : undefined;

  /** @param {string} kana */
  const mark = (kana) => done && kana === q.answer ? "correct" : kana === (done ? done.answer : picked) ? "picked" : "";
  /** 選択肢を出す順。中身は元の記号なので、記録・解説・コピーの文とそのまま合う */
  const order = [...s.orders[s.pos]];
  // 並べかえた問題は、答え合わせまで記号のかわりに丸を出す（記号もヒントになるため）。答え合わせのあとは元の記号
  const hideKana = !done && canShuffle(q);
  /** @param {string} kana */
  const sign = (kana) => hideKana ? el("b", { className: "dot" }) : el("b", {}, (mark(kana) === "correct" ? "○ " : "") + kana);

  /** 選ぶだけ。答え合わせのボタンを押すまで記録しない（選び直せる）
   * @param {string} kana */
  const pick = (kana) => {
    picked = kana;
    for (const [i, c] of choices.entries()) {
      c.classList.toggle("picked", order[i] === kana);
      (c.querySelector("button") ?? c).setAttribute("aria-pressed", String(order[i] === kana));
    }
    check.disabled = false;
  };

  const isTable = q.choiceColumns.length > 0;
  /** @type {HTMLElement[]} order の順 */
  const choices = order.map((kana) => {
    const c = q.choices[KANA.indexOf(kana)];
    if (!isTable) {
      return el("button", { className: `choice ${mark(kana)}`, disabled: !!done, onclick: () => pick(kana) },
        sign(kana), el("span", {}, /** @type {string} */ (c)));
    }
    const row = el("tr", { className: mark(kana) },
      el("td", {}, el("button", { disabled: !!done }, sign(kana))),
      .../** @type {string[]} */ (c).map((cell) => el("td", {}, cell)));
    row.dataset.kana = kana;
    if (hideKana) row.querySelector("button")?.setAttribute("aria-label", /** @type {string[]} */ (c).join("、"));
    if (!done) row.onclick = () => pick(kana);
    return row;
  });

  const hasImage = q.hasFigure || q.choicesHaveFigure;
  if (hasImage && figure.id !== q.id) figure = el("img", { id: q.id, className: "figure", src: figurePath(q), alt: "問題の図" });

  const quit = el("button", { onclick: () => {
    if (s.ats.length > 0) s.finished = true;
    else session = null;
    go();
  } }, "やめる");
  const progress = el("div");
  progress.style.width = `${(s.ats.length / s.ids.length) * 100}%`;
  const head = [
    el("div", { className: "where" }, quit, el("span", {}, `${q.id}　`, el("b", {}, q.subcategory)), `${s.pos + 1} / ${s.ids.length}`),
    el("div", { className: "progress" }, progress)];
  const body = [
    el("div", { className: "question" }, q.question),
    ...(hasImage ? [figure] : []),
    ...(isTable ? [el("table", {}, el("tr", {}, el("th"), ...q.choiceColumns.map((c) => el("th", {}, c))), ...choices)] : choices),
    el("p", { className: "small source" }, `出典：${q.source}`)];

  const check = el("button", { className: "main", disabled: !picked, onclick: () => {
    const at = Date.now();
    answers.push({ id: q.id, answer: picked, correct: picked === q.answer, lucky: false, at, reason: "" });
    s.ats.push(at);
    picked = "";
    save();
    showQuestion(s, true);
  } }, "答え合わせ");
  if (!done) { show(head, body, [check]); return; }

  // 外したときも、やる気が下がる言葉・赤・×は出さない（本人の希望。赤は「運だけ」に使う）
  // 答え合わせの帯。下からそろえるので、理由の欄が出ても「解説」「運だけ」「次へ」は動かない
  const foot = [el("p", { className: "result wide" },
    !done.correct ? `答えは ${q.answer}` : done.lucky ? "正解（運だけ）" : "正解")];
  if (needsReview(done)) {
    const reason = el("textarea", { className: "wide", rows: 1, value: done.reason, placeholder: "選んだ理由・何と迷ったか（30字以内・空でもOK）" });
    reason.oninput = () => { done.reason = reason.value; save(); };
    foot.push(reason);
  }
  const explain = el("a", { className: "button", href: q.url, target: "_blank", rel: "noopener" }, "解説（過去問道場）");
  const lucky = el("button", {
    className: done.correct ? (done.lucky ? "on" : "") : "hidden",
    onclick: () => { done.lucky = !done.lucky; save(); render(); },
  }, "運だけ");
  lucky.setAttribute("aria-pressed", String(done.lucky));
  const next = el("button", { className: "main", onclick: () => {
    if (s.pos + 1 < s.ids.length) s.pos++;
    else s.finished = true;
    go();
  } }, s.pos + 1 < s.ids.length ? "次へ" : "結果へ");
  show(head, body, [...foot, explain, lucky, next],
    `band ${done.lucky ? "luck" : done.correct ? "ok" : ""} ${justChecked ? "up" : ""}`);
}

// ---- 結果 ----

/** @param {Session} s */
function showResult(s) {
  const inSet = answers.filter((a) => s.ats.includes(a.at));
  const correct = inSet.filter((a) => a.correct).length;
  // 「運だけ」も当たりなので、正答率に入れる
  showSummary("結果",
    `正答率 ${Math.round((correct / inSet.length) * 100)}%（${inSet.length}問中 ${correct}問正解、運だけ ${inSet.filter((a) => a.lucky).length}問）`,
    inSet, () => { session = null; go(); });
}

/**
 * 今日のまちがい・運だけを出す画面（結果と、QRを取りこんだあとで使う）
 * @param {string} title
 * @param {string} message
 * @param {Answer[]} extra 今日の分のほかに入れる記録（0時をまたいだセットなど）
 * @param {() => void} onClose
 */
function showSummary(title, message, extra, onClose) {
  const now = Date.now();
  const target = answers.filter((a) => dayNumber(a.at) === dayNumber(now) || extra.includes(a));
  const text = copyText(target, QUESTIONS, now, answers);

  const body = [
    el("h1", {}, title),
    el("p", {}, message),
    el("h2", {}, "今日の復習"),
    el("textarea", { id: "copy", rows: 12, readOnly: true, value: text })];

  const copy = el("button", { onclick: async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "コピー済み";
    } catch {
      // 自動でコピーできないブラウザでは、選んだ状態にして手でコピーしてもらう
      /** @type {HTMLTextAreaElement} */ (document.getElementById("copy")).select();
      copy.textContent = "選んだ文をコピーしてください";
    }
  } }, "コピー");
  const back = () => showSummary(title, message, extra, onClose);
  show([], body, [
    el("button", { onclick: onClose }, "閉じる"),
    el("button", { disabled: target.length === 0, onclick: () => openQr(target, back) }, "QR"),
    copy]);
}

// ---- QRで記録を移す ----

/**
 * QRのライブラリは、この画面を開いたときだけ読みこむ
 * @param {Answer[]} target
 * @param {() => void} back
 */
function openQr(target, back) {
  const pages = transferUrls(target, location.href.split("#")[0]);
  if ("qrcode" in window) { showQr(pages, 0, back); return; }
  const script = el("script", { src: "js/qrcode.js" });
  script.onload = () => showQr(pages, 0, back);
  document.head.append(script);
}

/**
 * @param {{ url: string, count: number }[]} pages
 * @param {number} index
 * @param {() => void} back
 */
function showQr(pages, index, back) {
  const page = pages[index];
  // @ts-ignore js/qrcode.js が作るグローバル
  const qr = qrcode(0, "L");
  qr.addData(page.url, "Byte");
  qr.make();
  const image = el("div", { className: "qr" });
  image.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });

  const body = [
    el("h1", {}, `QR ${index + 1} / ${pages.length}（${page.count}問）`),
    image,
    el("p", { className: "small" }, location.protocol === "file:"
      ? "このPCのファイルを直接開いているので、スマホで読んでもアプリは開きません。"
      : "スマホのカメラで読むと、アプリが開いて記録が取りこまれます。")];
  /** @param {number} i */
  const move = (i) => { showQr(pages, i, back); scrollTo(0, 0); };
  show([], body, [
    el("button", { onclick: back }, "戻る"),
    el("button", { disabled: index === 0, onclick: () => move(index - 1) }, "前のQR"),
    el("button", { disabled: index === pages.length - 1, onclick: () => move(index + 1) }, "次のQR")]);
}

/** QRから開いたとき、記録を取りこんで結果を見せる。QRから開いていなければ false */
function importFromUrl() {
  if (!location.hash.startsWith(TRANSFER_MARK)) return false;
  const incoming = readTransfer(location.hash);
  // 開き直したときにもう一度取りこまないように、URLから消す
  history.replaceState(null, "", location.href.split("#")[0]);
  if (!incoming) {
    show([], [el("p", {}, "QRの記録を読みとれませんでした。アプリを新しくしてから、もう一度読んでください。")],
      [el("button", { onclick: go }, "閉じる")]);
    return true;
  }
  const added = mergeAnswers(answers, incoming);
  save();
  const skipped = incoming.length - added;
  showSummary("取りこみ", `${added}問の記録を取りこみました` + (skipped > 0 ? `（${skipped}問は取りこみ済み）` : ""), incoming, go);
  return true;
}

// 問題データが変わって、解きかけの問題がなくなっていたら捨てる
if (session && !session.ids.every((id) => QUESTIONS.some((q) => q.id === id))) {
  session = null;
  save();
}
// 並びを変えるようになる前の、解きかけのセットにも並びを付ける
if (session && !session.orders) {
  session.orders = makeOrders(session.ids, QUESTIONS);
  save();
}
addEventListener("hashchange", importFromUrl);
if (!importFromUrl()) render();

// オフラインで開けるようにする（ファイルを直接開いたときは使えない）
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
