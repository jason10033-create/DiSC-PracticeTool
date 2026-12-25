/* ============ 識別他人：心態準備 → 選擇方式 → 快速判斷（沉浸式三步驟）============
   流程：① 心態準備（要點全部勾選才能進入下一頁；勾選過一次後，之後再進來會自動勾好）→ ② 選擇「快速判斷」或「詳細識別」
   快速判斷：第 1 步「上面或下面？」→ 第 2 步「左側或右側？」→ 第 3 步亮起結果風格（含吉祥物與基本風格說明）
   詳細識別：原本的開頭說明與 10 題作答（othersDetail，在 app.js，內容與操作完全不變）
   所有文字都來自 getQuick(SITE)（預設值在 common.js 的 DEFAULT_QUICK；後台「識別他人 → 快速判斷：文字」可編輯）
   用到 app.js／common.js 的共用函式：app、$、$$、esc、md、setImm、orbHtml、mk、MASCOT_ON、TLABEL、getQuick、SITE */

/* 上／下 × 左／右 → 風格（教材「快速判斷」：上＝快節奏 D、i；下＝中等或慢節奏 C、S；左＝關注邏輯 D、C；右＝認同接受 i、S）*/
const QJ_STYLE = { "top:left": "D", "top:right": "I", "bottom:right": "S", "bottom:left": "C" };

let othersQuick = null;
const qjLines = a => (Array.isArray(a) ? a : String(a || "").split("\n")).map(s => esc(s)).join("<br>");
const qjHash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };
const MIND_KEY = "disc_mindset_ok"; // 心態準備勾選過一次就記住（存在學員瀏覽器；要點文字被修改後會重新勾選）
const mindGet = () => { try { return localStorage.getItem(MIND_KEY); } catch { return null; } };
const mindSet = v => { try { localStorage.setItem(MIND_KEY, v); } catch {} };

/* ---------- ① 心態準備 ---------- */
function othersMindset() {
  setImm(true);
  const Q = getQuick(SITE), sig = qjHash(Q.mindset.join("|")), remembered = mindGet() === sig;
  // 要點裡的 **粗體** 只加粗，不加螢光筆底線（nq）
  const items = Q.mindset.map(s => md(s).replace(/^<p>|<\/p>$/g, "").replace(/<b>/g, '<b class="nq">'));
  app.innerHTML = `<div class="imm-wrap">
    <a class="imm-back" href="#/">← 回首頁</a>
    <header class="imm-hero">${orbHtml()}<p class="imm-kicker">READING OTHERS</p><h1>${esc(Q.heroTitle)}</h1></header>
    <section class="imm-card imm-step" id="stepMind">
      <div class="imm-head"><span class="imm-n">1</span><div><h2>${esc(Q.mindsetTitle)}</h2></div><span class="imm-count" id="mindCount">0 / ${items.length}</span></div>
      <div class="imm-checks">${items.map((n, i) => `<label class="imm-check"><span class="imm-num">${i + 1}</span><span class="imm-txt">${n}</span><input type="checkbox"${remembered ? " checked" : ""}><span class="imm-box" aria-hidden="true"></span></label>`).join("")}</div>
      <div class="imm-gorow"><button id="mindGo" class="imm-go" disabled>${esc(Q.mindsetNext)}</button><p class="imm-gohint small muted" id="mindHint">${esc(Q.mindsetHint)}</p></div>
    </section></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  const checks = $$(".imm-check input"), go = $("#mindGo");
  const refresh = () => {
    const ok = checks.filter(c => c.checked).length, all = ok === checks.length;
    $$(".imm-check").forEach((l, i) => l.classList.toggle("on", checks[i].checked));
    $("#mindCount").textContent = `${ok} / ${checks.length}`; $("#mindCount").classList.toggle("done", all); $("#stepMind").classList.toggle("done", all);
    go.disabled = !all; $("#mindHint").textContent = all ? "" : Q.mindsetHint;
  };
  checks.forEach(c => c.onchange = refresh); refresh();
  go.onclick = () => { mindSet(sig); othersChoose(); };
}

/* ---------- ② 選擇識別方式 ---------- */
const QJ_ICON_FAST = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6V58M6 32H58" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M32 6l-5 7h10zM32 58l-5-7h10zM6 32l7-5v10zM58 32l-7-5v10z" fill="currentColor"/><circle cx="32" cy="32" r="7" fill="currentColor"/></svg>`;
const QJ_ICON_DETAIL = `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none"><rect x="12" y="8" width="40" height="48" rx="7"/><path d="M22 22h20M22 32h20M22 42h12"/></g></svg>`;
function othersChoose() {
  setImm(true);
  const Q = getQuick(SITE);
  app.innerHTML = `<div class="imm-wrap qj-choose">
    <button class="imm-back qj-bk" id="bk">${esc(Q.backMindset)}</button>
    <header class="imm-hero"><h1 class="qj-h1">${esc(Q.chooseTitle)}</h1></header>
    <div class="qj-paths">
      <button class="qj-path" id="goQuick"><span class="qj-pico">${QJ_ICON_FAST}</span><b>${esc(Q.quickName)}</b><span class="qj-psub">${esc(Q.quickSub)}</span></button>
      <button class="qj-path" id="goDetail"><span class="qj-pico">${QJ_ICON_DETAIL}</span><b>${esc(Q.detailName)}</b><span class="qj-psub">${esc(Q.detailSub)}</span></button>
    </div></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#bk").onclick = othersMindset;
  $("#goQuick").onclick = () => { othersQuick = { v: null, h: null }; othersQuickStep(1); };
  $("#goDetail").onclick = othersDetail;
}

/* ---------- ③ 快速判斷 ---------- */
const qjPips = n => `<div class="imm-pips" role="img" aria-label="第 ${n} / 3 步">${[1, 2, 3].map(i => `<i class="pip ${i < n ? "done" : i === n ? "now" : ""}"></i>`).join("")}</div>`;
const qjWords = (ws, note) => `<span class="qj-words">${ws.map(w => `<span>${esc(w)}</span>`).join("")}</span>${(note || "").trim() ? `<span class="qj-note">${esc(note.trim())}</span>` : ""}`;

function othersQuickStep(step) {
  setImm(true);
  const Q = othersQuick, T = getQuick(SITE);
  if (step === 3) return othersQuickResult();
  let board;
  if (step === 1) {
    board = `<button class="qj-opt qj-top" data-pick="top">${qjWords(T.q1Top)}</button>
      <div class="qj-core"><span class="qj-arrow up"></span><div class="qj-hub">${qjLines(T.q1Hub)}</div><span class="qj-arrow down"></span></div>
      <button class="qj-opt qj-bottom" data-pick="bottom">${qjWords(T.q1Bottom)}</button>`;
  } else {
    board = `<button class="qj-opt qj-left" data-pick="left">${qjWords(T.q2Left, T.q2LeftNote)}</button>
      <div class="qj-core"><span class="qj-arrow left"></span><div class="qj-hub">${qjLines(T.q2Hub)}</div><span class="qj-arrow right"></span></div>
      <button class="qj-opt qj-right" data-pick="right">${qjWords(T.q2Right, T.q2RightNote)}</button>`;
  }
  app.innerHTML = `<div class="qj ${step === 1 ? "qj-v" : "qj-h"}">
    <div class="imm-top"><button class="imm-exit qj-bk" id="bk">${esc(T.backLabel)}</button>${qjPips(step)}<span class="imm-no">${step}<small> / 3</small></span></div>
    <h2 class="qj-title">${esc(step === 1 ? T.q1Title : T.q2Title)}</h2>
    <div class="qj-board fresh" id="board">${board}</div></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#bk").onclick = () => step === 1 ? othersChoose() : othersQuickStep(1);
  const board$ = $("#board");
  $$("[data-pick]").forEach(b => b.onclick = () => {
    if (board$.classList.contains("picked")) return;
    board$.classList.add("picked"); b.classList.add("chosen"); // 選到的放大亮起，另一個淡出，中間圓球脈動一下，再進下一步
    if (step === 1) Q.v = b.dataset.pick; else Q.h = b.dataset.pick;
    setTimeout(() => othersQuickStep(step + 1), reduceMotion() ? 120 : 780);
  });
}

/* 第 3 步：亮起快速判斷的結果風格，加上吉祥物與基本風格說明 */
const QJ_SECTORS = [
  { t: "D", d: "M120 120V14A106 106 0 0 0 14 120Z", x: 62, y: 70, ox: -7, oy: -7 },
  { t: "I", d: "M120 120H226A106 106 0 0 0 120 14Z", x: 178, y: 70, ox: 7, oy: -7 },
  { t: "S", d: "M120 120V226A106 106 0 0 0 226 120Z", x: 178, y: 188, ox: 7, oy: 7 },
  { t: "C", d: "M120 120H14A106 106 0 0 0 120 226Z", x: 62, y: 188, ox: -7, oy: 7 }
];
function othersQuickResult() {
  const Q = othersQuick, T = getQuick(SITE), t = QJ_STYLE[Q.v + ":" + Q.h];
  // 風格名稱與一句話說明和「詳細識別」結果頁相同（含後台「結果類型內容」的文字覆寫）；其他文字來自 getQuick
  const m = applyResultOvr(othersModel({ kind: "single", cands: [t] }), (SITE["others_results"] || {})["o1:" + t], { gap: "" }), note = T.note;
  const dial = `<svg viewBox="0 0 240 240" class="qr-svg" aria-hidden="true">${QJ_SECTORS.map(s => `<g class="qs ${s.t === t ? "on" : "off"}" style="--ox:${s.ox}px;--oy:${s.oy}px"><path d="${s.d}" fill="var(--${s.t})"/><text x="${s.x}" y="${s.y + 11}">${TLABEL[s.t]}</text></g>`).join("")}
    <circle cx="120" cy="120" r="30" class="qr-hole"/></svg>`;
  app.innerHTML = `<div class="qj qr">
    <div class="imm-top"><button class="imm-exit qj-bk" id="bk">${esc(T.backLabel)}</button>${qjPips(3)}<span class="imm-no">3<small> / 3</small></span></div>
    <section class="imm-card qr-card t-${t}">
      <p class="qr-kick">${esc(T.resultKicker)}</p>
      <div class="qr-body"><div class="qr-dial">${dial}</div>${MASCOT_ON ? `<div class="qr-mk">${mk(t, { size: "xl", eager: true })}</div>` : ""}</div>
      <h2 class="qr-name"><span>${TLABEL[t]}</span> ${esc(m.title)}</h2>
      <p class="qr-note">${esc(m.tagline)}</p>
      ${(note || "").trim() ? `<div class="callout info qr-callout">${md(note.trim())}</div>` : ""}
      <div class="qr-actions"><button class="ghost" id="again">${esc(T.againBtn)}</button><button class="ghost" id="detail">${esc(T.detailBtn)}</button><a class="btn" href="#/adapt">${esc(T.adaptBtn)}</a></div>
    </section></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#bk").onclick = () => othersQuickStep(2);
  $("#again").onclick = () => { othersQuick = { v: null, h: null }; othersQuickStep(1); };
  $("#detail").onclick = othersDetail;
}
