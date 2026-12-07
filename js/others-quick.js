/* ============ 識別他人：心態準備 → 選擇方式 → 快速判斷（沉浸式三步驟）============
   流程：① 心態準備（四點全部勾選才能進入下一頁）→ ② 選擇「快速判斷」或「詳細識別」
   快速判斷：第 1 步「上面或下面？」→ 第 2 步「左側或右側？」→ 第 3 步亮起結果風格（含吉祥物）
   詳細識別：原本的開頭說明與 10 題作答（othersDetail，在 app.js，內容與操作完全不變）
   用到 app.js／common.js 的共用函式：app、$、$$、esc、setImm、orbHtml、mk、MASCOT_ON、TLABEL、TNAME、getIntro、SITE、back */

/* 心態準備的文字（後台「識別他人 → 開頭文字」可編輯，預設值在 common.js 的 DEFAULT_INTRO.others）。
   快速判斷兩個問題（教材第 2、3 頁）：上＝快節奏（D、i），下＝中等或慢節奏（C、S）；左＝關注邏輯（D、C），右＝認同接受（i、S） */
const QJ_Q1 = {
  title: "上面或下面？", hub: "這個人<br>平常的<br>行為反應？",
  top: { words: ["快節奏的", "自信的", "有活力的"], types: ["D", "I"] },
  bottom: { words: ["中等或慢節奏的", "沉著冷靜的", "謹慎仔細的"], types: ["C", "S"] }
};
const QJ_Q2 = {
  title: "左側或右側？", hub: "這個人<br>平常給你的<br>感覺是？",
  left: { words: ["關注邏輯的", "客觀的", "任務導向的"] },
  right: { words: ["認同、接受的", "親切友善的", "有同理心的"] }
};
/* 上／下 × 左／右 → 風格 */
const QJ_STYLE = { "top:left": "D", "top:right": "I", "bottom:right": "S", "bottom:left": "C" };

let othersQuick = null;

/* ---------- ① 心態準備 ---------- */
function othersMindset() {
  setImm(true);
  const I = getIntro(SITE, "others"), title = String(I.title || "識別他人").replace(/^[^\p{L}\p{N}]+/u, "").trim() || "識別他人";
  const items = (I.mindset && I.mindset.length ? I.mindset : DEFAULT_INTRO.others.mindset).map(s => md(s).replace(/^<p>|<\/p>$/g, "").replace(/<b>([^<]*「[^<]*)<\/b>/g, '<b class="nq">$1</b>'));
  app.innerHTML = `<div class="imm-wrap">
    <a class="imm-back" href="#/">← 回首頁</a>
    <header class="imm-hero">${orbHtml()}<p class="imm-kicker">READING OTHERS</p><h1>${esc(title)}</h1></header>
    <section class="imm-card imm-step" id="stepMind">
      <div class="imm-head"><span class="imm-n">1</span><div><h2>${esc(I.mindsetTitle || DEFAULT_INTRO.others.mindsetTitle)}</h2></div><span class="imm-count" id="mindCount">0 / ${items.length}</span></div>
      <div class="imm-checks">${items.map((n, i) => `<label class="imm-check"><span class="imm-num">${i + 1}</span><span class="imm-txt">${n}</span><input type="checkbox"><span class="imm-box" aria-hidden="true"></span></label>`).join("")}</div>
      <div class="imm-gorow"><button id="mindGo" class="imm-go" disabled>下一步</button><p class="imm-gohint small muted" id="mindHint">請逐項勾選確認</p></div>
    </section></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  const checks = $$(".imm-check input"), go = $("#mindGo");
  const refresh = () => {
    const ok = checks.filter(c => c.checked).length, all = ok === checks.length;
    $$(".imm-check").forEach((l, i) => l.classList.toggle("on", checks[i].checked));
    $("#mindCount").textContent = `${ok} / ${checks.length}`; $("#mindCount").classList.toggle("done", all); $("#stepMind").classList.toggle("done", all);
    go.disabled = !all; $("#mindHint").textContent = all ? "" : "請逐項勾選確認";
  };
  checks.forEach(c => c.onchange = refresh); refresh();
  go.onclick = othersChoose;
}

/* ---------- ② 選擇識別方式 ---------- */
const QJ_ICON_FAST = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6V58M6 32H58" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M32 6l-5 7h10zM32 58l-5-7h10zM6 32l7-5v10zM58 32l-7-5v10z" fill="currentColor"/><circle cx="32" cy="32" r="7" fill="currentColor"/></svg>`;
const QJ_ICON_DETAIL = `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none"><rect x="12" y="8" width="40" height="48" rx="7"/><path d="M22 22h20M22 32h20M22 42h12"/></g></svg>`;
function othersChoose() {
  setImm(true);
  app.innerHTML = `<div class="imm-wrap qj-choose">
    <button class="imm-back qj-bk" id="bk">← 心態準備</button>
    <header class="imm-hero"><h1 class="qj-h1">選擇識別方式</h1></header>
    <div class="qj-paths">
      <button class="qj-path" id="goQuick"><span class="qj-pico">${QJ_ICON_FAST}</span><b>快速判斷</b><span class="qj-psub">兩個問題，馬上得到結果</span></button>
      <button class="qj-path" id="goDetail"><span class="qj-pico">${QJ_ICON_DETAIL}</span><b>詳細識別</b><span class="qj-psub">逐題觀察，了解更完整</span></button>
    </div></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#bk").onclick = othersMindset;
  $("#goQuick").onclick = () => { othersQuick = { v: null, h: null }; othersQuickStep(1); };
  $("#goDetail").onclick = othersDetail;
}

/* ---------- ③ 快速判斷 ---------- */
const qjPips = n => `<div class="imm-pips" role="img" aria-label="第 ${n} / 3 步">${[1, 2, 3].map(i => `<i class="pip ${i < n ? "done" : i === n ? "now" : ""}"></i>`).join("")}</div>`;
const qjWords = ws => `<span class="qj-words">${ws.map(w => `<span>${esc(w)}</span>`).join("")}</span>`;

function othersQuickStep(step) {
  setImm(true);
  const Q = othersQuick;
  if (step === 3) return othersQuickResult();
  let board;
  if (step === 1) {
    board = `<button class="qj-opt qj-top" data-pick="top">${qjWords(QJ_Q1.top.words)}</button>
      <div class="qj-core"><span class="qj-arrow up">▲</span><div class="qj-hub">${QJ_Q1.hub}</div><span class="qj-arrow down">▼</span></div>
      <button class="qj-opt qj-bottom" data-pick="bottom">${qjWords(QJ_Q1.bottom.words)}</button>`;
  } else {
    board = `<button class="qj-opt qj-left" data-pick="left">${qjWords(QJ_Q2.left.words)}</button>
      <div class="qj-core"><span class="qj-arrow left">◀</span><div class="qj-hub">${QJ_Q2.hub}</div><span class="qj-arrow right">▶</span></div>
      <button class="qj-opt qj-right" data-pick="right">${qjWords(QJ_Q2.right.words)}</button>`;
  }
  const q = step === 1 ? QJ_Q1 : QJ_Q2;
  app.innerHTML = `<div class="qj ${step === 1 ? "qj-v" : "qj-h"}">
    <div class="imm-top"><button class="imm-exit qj-bk" id="bk">← 上一步</button>${qjPips(step)}<span class="imm-no">${step}<small> / 3</small></span></div>
    <h2 class="qj-title">${q.title}</h2>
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
  const Q = othersQuick, t = QJ_STYLE[Q.v + ":" + Q.h];
  // 基本風格說明：標題與一句話說明和「詳細識別」結果頁相同（含後台「結果類型內容」的文字覆寫）；底部提示框是快速判斷專用文字（後台「開頭文字」可編輯）
  const m = applyResultOvr(othersModel([t]), (SITE["others_results"] || {})["o1:" + t], { gap: "" }), note = getIntro(SITE, "others").quickNote;
  const dial = `<svg viewBox="0 0 240 240" class="qr-svg" aria-hidden="true">${QJ_SECTORS.map(s => `<g class="qs ${s.t === t ? "on" : "off"}" style="--ox:${s.ox}px;--oy:${s.oy}px"><path d="${s.d}" fill="var(--${s.t})"/><text x="${s.x}" y="${s.y + 11}">${TLABEL[s.t]}</text></g>`).join("")}
    <circle cx="120" cy="120" r="30" class="qr-hole"/></svg>`;
  app.innerHTML = `<div class="qj qr">
    <div class="imm-top"><button class="imm-exit qj-bk" id="bk">← 上一步</button>${qjPips(3)}<span class="imm-no">3<small> / 3</small></span></div>
    <section class="imm-card qr-card t-${t}">
      <p class="qr-kick">快速判斷的結果</p>
      <div class="qr-body"><div class="qr-dial">${dial}</div>${MASCOT_ON ? `<div class="qr-mk">${mk(t, { size: "xl", eager: true })}</div>` : ""}</div>
      <h2 class="qr-name"><span>${TLABEL[t]}</span> ${esc(m.title)}</h2>
      <p class="qr-note">${esc(m.tagline)}</p>
      ${(note || "").trim() ? `<div class="callout info qr-callout">${md(note.trim())}</div>` : ""}
      <div class="qr-actions"><button class="ghost" id="again">重新判斷</button><button class="ghost" id="detail">改用詳細識別</button><a class="btn" href="#/adapt">前往彈性調適 →</a></div>
    </section></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#bk").onclick = () => othersQuickStep(2);
  $("#again").onclick = () => { othersQuick = { v: null, h: null }; othersQuickStep(1); };
  $("#detail").onclick = othersDetail;
}
