// @ts-check
// 画面と保存

/**
 * 解きかけのセット
 * @typedef {object} Session
 * @property {string[]} ids 出す問題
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

function render() {
  if (!session) showSelect();
  else if (session.finished) showResult(session);
  else showQuestion(session);
}

/** 画面を切りかえて、いちばん上から見せる */
function go() {
  save();
  render();
  scrollTo(0, 0);
}

// ---- 分野と年度の選択 ----

function showSelect() {
  /** @param {string} value */
  const box = (value) => el("input", { type: "checkbox", checked: true, value });

  const exams = [...new Set(QUESTIONS.map((q) => q.exam))].map(box);
  /** @type {HTMLInputElement[]} */
  const subs = [];
  const fields = [...new Set(QUESTIONS.map((q) => q.category))].map((category) => {
    const names = new Set(QUESTIONS.filter((q) => q.category === category).map((q) => q.subcategory));
    const children = SUBCATEGORIES.filter((s) => names.has(s)).map(box);
    subs.push(...children);
    const parent = box(category);
    parent.onchange = () => children.forEach((c) => (c.checked = parent.checked));
    children.forEach((c) => (c.onchange = () => {
      const n = children.filter((x) => x.checked).length;
      parent.checked = n === children.length;
      parent.indeterminate = n > 0 && n < children.length;
    }));
    return el("div", {},
      el("label", {}, parent, ` ${category}`),
      el("div", { className: "sub" }, ...children.map((c) => el("label", {}, c, ` ${c.value}`))));
  });

  const count = el("p", { className: "small" });
  const range = () => QUESTIONS.filter((q) =>
    exams.some((e) => e.checked && e.value === q.exam) && subs.some((s) => s.checked && s.value === q.subcategory));

  /** @param {"group" | "mix"} mode */
  const start = (mode) => {
    session = { ids: makeSet(range(), answers, mode, Date.now()), pos: 0, ats: [], finished: false };
    go();
  };
  const group = el("button", { onclick: () => start("group") }, "分野ごと");
  const mix = el("button", { onclick: () => start("mix") }, "混ぜる");

  const update = () => {
    const all = range();
    const n = available(all, answers, Date.now()).length;
    const waiting = all.length - n;
    count.textContent = `${n}問の中から${Math.min(n, SET_SIZE)}問` + (waiting > 0 ? `（ほかに、復習の日がまだの問題が${waiting}問）` : "");
    group.disabled = mix.disabled = n === 0;
  };
  const form = el("div", {},
    el("h2", {}, "分野"), ...fields,
    el("h2", {}, "年度"), ...exams.map((e) => el("label", {}, e, ` ${e.value}`)));
  form.addEventListener("change", update);
  update();

  main.replaceChildren(el("h1", {}, "応用情報 科目A"), form, count);
  bar.replaceChildren(group, mix);
}

// ---- 問題と答え合わせ ----

/** @param {Session} s */
function showQuestion(s) {
  const q = /** @type {Question} */ (QUESTIONS.find((x) => x.id === s.ids[s.pos]));
  const done = s.ats.length > s.pos ? answers.find((a) => a.at === s.ats[s.pos] && a.id === q.id) : undefined;

  /** @param {string} kana */
  const choose = (kana) => {
    const at = Date.now();
    answers.push({ id: q.id, answer: kana, correct: kana === q.answer, lucky: false, at, reason: "" });
    s.ats.push(at);
    save();
    render();
  };
  /** @param {string} kana */
  const mark = (kana) => !done ? "" : kana === q.answer ? "correct" : kana === done.answer ? "wrong" : "";
  /** @param {string} kana */
  const sign = (kana) => ({ correct: "○ ", wrong: "× ", "": "" })[mark(kana)];

  /** @type {HTMLElement[]} */
  let choices;
  if (q.choiceColumns.length > 0) {
    choices = [el("table", {},
      el("tr", {}, el("th"), ...q.choiceColumns.map((c) => el("th", {}, c))),
      ...q.choices.map((cells, i) => {
        const kana = KANA[i];
        const row = el("tr", { className: mark(kana) },
          el("td", {}, el("button", { disabled: !!done }, sign(kana) + kana)),
          .../** @type {string[]} */ (cells).map((c) => el("td", {}, c)));
        if (!done) row.onclick = () => choose(kana);
        return row;
      }))];
  } else {
    choices = q.choices.map((text, i) => el("button", {
      className: `choice ${mark(KANA[i])}`, disabled: !!done, onclick: () => choose(KANA[i]),
    }, `${sign(KANA[i])}${KANA[i]}　${text}`));
  }

  main.replaceChildren(
    el("div", { className: "small" }, `${s.pos + 1} / ${s.ids.length}　${q.source}`),
    el("div", { className: "question" }, q.question),
    ...(q.hasFigure || q.choicesHaveFigure ? [el("img", { className: "figure", src: figurePath(q), alt: "問題の図" })] : []),
    ...choices);

  if (done) {
    main.append(el("p", { className: "result" }, done.correct ? "正解" : `まちがい（正解は${q.answer}）`));
    if (needsReview(done)) {
      const reason = el("textarea", { rows: 2, value: done.reason, placeholder: "なぜその選択肢にしたか（30字以内・空でもOK）" });
      reason.oninput = () => { done.reason = reason.value; save(); };
      main.append(reason);
    }
  }

  // ボタンはいつも同じ場所。答える前は、使えないものを見えなくするだけ
  const hidden = done ? "" : "hidden";
  const quit = el("button", { onclick: () => {
    if (s.ats.length > 0) s.finished = true;
    else session = null;
    go();
  } }, "やめる");
  const explain = el("a", { className: `button ${hidden}`, href: q.url, target: "_blank", rel: "noopener" }, "解説");
  const lucky = el("button", {
    className: done?.correct ? (done.lucky ? "on" : "") : "hidden",
    onclick: () => { if (done) { done.lucky = !done.lucky; save(); render(); } },
  }, "運だけ");
  lucky.setAttribute("aria-pressed", String(!!done?.lucky));
  const next = el("button", { className: hidden, onclick: () => {
    if (s.pos + 1 < s.ids.length) s.pos++;
    else s.finished = true;
    go();
  } }, s.pos + 1 < s.ids.length ? "次へ" : "結果へ");
  bar.replaceChildren(quit, explain, lucky, next);
}

// ---- 結果 ----

/** @param {Session} s */
function showResult(s) {
  const inSet = answers.filter((a) => s.ats.includes(a.at));
  showSummary("結果",
    `${inSet.length}問中 ${inSet.filter((a) => a.correct).length}問正解（運だけ ${inSet.filter((a) => a.lucky).length}問）`,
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
  const text = copyText(target, QUESTIONS, now);

  main.replaceChildren(
    el("h1", {}, title),
    el("p", {}, message),
    el("h2", {}, "今日のまちがい・運だけ"),
    el("textarea", { id: "copy", rows: 12, readOnly: true, value: text }));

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
  bar.replaceChildren(
    el("button", { onclick: onClose }, "閉じる"),
    el("button", { disabled: target.length === 0, onclick: () => openQr(target, back) }, "QR"),
    copy);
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

  main.replaceChildren(
    el("h1", {}, `QR ${index + 1} / ${pages.length}（${page.count}問）`),
    image,
    el("p", { className: "small" }, location.protocol === "file:"
      ? "このPCのファイルを直接開いているので、スマホで読んでもアプリは開きません。"
      : "スマホのカメラで読むと、アプリが開いて記録が取りこまれます。"));
  /** @param {number} i */
  const move = (i) => { showQr(pages, i, back); scrollTo(0, 0); };
  bar.replaceChildren(
    el("button", { onclick: back }, "戻る"),
    el("button", { disabled: index === 0, onclick: () => move(index - 1) }, "前のQR"),
    el("button", { disabled: index === pages.length - 1, onclick: () => move(index + 1) }, "次のQR"));
}

/** QRから開いたとき、記録を取りこんで結果を見せる。QRから開いていなければ false */
function importFromUrl() {
  if (!location.hash.startsWith(TRANSFER_MARK)) return false;
  const incoming = readTransfer(location.hash);
  // 開き直したときにもう一度取りこまないように、URLから消す
  history.replaceState(null, "", location.href.split("#")[0]);
  if (!incoming) {
    main.replaceChildren(el("p", {}, "QRの記録を読みとれませんでした。アプリを新しくしてから、もう一度読んでください。"));
    bar.replaceChildren(el("button", { onclick: go }, "閉じる"));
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
addEventListener("hashchange", importFromUrl);
if (!importFromUrl()) render();

// オフラインで開けるようにする（ファイルを直接開いたときは使えない）
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
