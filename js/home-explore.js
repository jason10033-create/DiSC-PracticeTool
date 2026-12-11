/* 首頁「DiSC 探索」三個互動區塊（index.html 與 admin.html 載入）
   區塊一：DiSC 標準模型（點選風格→亮起＋吉祥物自我介紹，可多選）
   區塊二：12 種細分風格幸運轉盤（點選或轉轉看→亮起＋目標與關注）
   區塊三：圓形圖點位（點選／拖曳圓上任一點→模擬四種風格比例＋八大優先性）
   文字由後台「首頁內容」下方的「首頁探索區塊」編輯（site_content key: home_explore）。
   做法：包住 app.js 的 home() 與 admin.js 的 vHome()，不需要修改原本的檔案。 */

const DEFAULT_EXPLORE = {
  t1: "這是大家所熟悉的DiSC",
  hint1: "點選任一風格，聽聽牠怎麼介紹自己；可以同時點亮多個，再點一次就會暗下來。",
  t2: "其實，主型+輔型，總共可以有12種細分的風格",
  hint2: "點選轉盤上任一個細分風格，或按中間的「轉」讓轉盤幫你選！",
  t3: "更進階來看，每個人都是四種風格的混和體，只是比例不同",
  hint3: "點選（或拖曳）圓上任一點，模擬那個位置的四種風格比例。",
  note3: "點位越靠近圓心，四種風格越平均；越靠近外圈，越明顯偏向某一種風格。亮色區域碰到的外圍文字，就是這個人最在意的優先性。",
  outro: "想了解更多DiSC的秘密？按步驟進行，解鎖自己和他人的風格，成為溝通協作大師吧！",
  backBtn: "回到四大功能步驟",
  say: {
    D: "我是直接、果斷、重視結果的人。\n喜歡：挑戰、掌控全局、快速看到成果。\n討厭：拖拖拉拉、繞圈子講話、沒效率的會議。",
    I: "我是熱情、樂觀、愛交朋友的人。\n喜歡：被認可、新鮮有趣的點子、熱鬧的團隊。\n討厭：被冷落忽視、一成不變的例行公事。",
    S: "我是溫和、耐心、值得信賴的人。\n喜歡：穩定和諧的環境、互相支持的夥伴。\n討厭：突如其來的變動、衝突、被催促。",
    C: "我是嚴謹、客觀、講求精確的人。\n喜歡：清楚的規則、充分的資料、高品質的成果。\n討厭：出錯、含糊不清、沒有根據的決定。"
  },
  styles: {
    DC: { goal: "掌控不同挑戰達致成就", focus: "挑戰不同事與人來主導想要的結果" },
    D: { goal: "最終結果、勝利", focus: "目標的達成必須快與狠" },
    Di: { goal: "快速行動、新的機遇", focus: "快速的達成目標並調動不同的人配合" },
    iD: { goal: "激動人心的突破", focus: "行動主導激情與結果" },
    i: { goal: "受歡迎、認可、興奮", focus: "高興、快樂、熱情的 high 起來完成工作" },
    iS: { goal: "帶動協作與每個人的融入", focus: "主動建立關係確保團隊投入" },
    Si: { goal: "用接納的態度融合密切的合作關係", focus: "關係建立在相互支持的穩健基礎上" },
    S: { goal: "和諧、穩定", focus: "支持他人" },
    SC: { goal: "平和的環境、固定的目標、穩步前進", focus: "確保團隊穩定來完成事情" },
    CS: { goal: "穩定、可靠的方案", focus: "在可控基礎上提供具體的支援" },
    C: { goal: "精準、客觀的過程", focus: "準確品質是第一關鍵" },
    CD: { goal: "理智與抱懷疑的分析、獲取個人最佳解決方案", focus: "質疑細節的準確來達成具體結果" }
  }
};
const EX_STYLE_KEYS = ["iD", "i", "iS", "Si", "S", "SC", "CS", "C", "CD", "DC", "D", "Di"]; // 轉盤上順時針（從正上方開始）
/* 文字大小（％，100＝預設）：title＝三個區塊的主標題、hint＝標題下方的說明文字、note＝區塊三比例下方的補充文字 */
const EX_SIZES_DEF = { title: 100, hint: 100, note: 100 };
const exScale = (X, k) => Math.min(200, Math.max(50, +((X.sizes || {})[k]) || 100)) / 100;
function getExplore(site) {
  const d = DEFAULT_EXPLORE, h = (site && site["home_explore"]) || {};
  const styles = {}; Object.keys(d.styles).forEach(k => styles[k] = { ...d.styles[k], ...((h.styles || {})[k] || {}) });
  return { ...d, ...h, say: { ...d.say, ...(h.say || {}) }, styles, sizes: { ...EX_SIZES_DEF, ...(h.sizes || {}) } };
}

/* ---------- SVG 小工具（角度：從正上方順時針，單位度）---------- */
const exP = (cx, cy, r, a) => { const t = a * Math.PI / 180; return [cx + r * Math.sin(t), cy - r * Math.cos(t)]; };
const exN = n => Math.round(n * 10) / 10;
function exArc(cx, cy, r0, r1, a0, a1) {
  const [x0, y0] = exP(cx, cy, r1, a0), [x1, y1] = exP(cx, cy, r1, a1), lg = a1 - a0 > 180 ? 1 : 0;
  if (!r0) return `M${cx} ${cy}L${exN(x0)} ${exN(y0)}A${r1} ${r1} 0 ${lg} 1 ${exN(x1)} ${exN(y1)}Z`;
  const [x2, y2] = exP(cx, cy, r0, a1), [x3, y3] = exP(cx, cy, r0, a0);
  return `M${exN(x0)} ${exN(y0)}A${r1} ${r1} 0 ${lg} 1 ${exN(x1)} ${exN(y1)}L${exN(x2)} ${exN(y2)}A${r0} ${r0} 0 ${lg} 0 ${exN(x3)} ${exN(y3)}Z`;
}
const EX_QSTART = { I: 0, S: 90, C: 180, D: 270 };          // 各象限起始角度
const EX_ORDER = ["D", "I", "S", "C"];
const exLines = (txt, x, y, cls, lh = 1.35) => `<text class="${cls}" x="${x}" y="${y}">${txt.map((t, i) => `<tspan x="${x}" dy="${i ? lh + "em" : 0}">${esc(t)}</tspan>`).join("")}</text>`;
const exSayHtml = (t, X) => `<b class="dx-say-h">${TLABEL[t]} ${TNAME[t]}</b>${String(X.say[t] || "").split("\n").filter(s => s.trim()).map(s => `<span>${esc(s)}</span>`).join("")}`;

/* ---------- 區塊一：DiSC 標準模型 ---------- */
const M1 = { cx: 600, cy: 360, R: 228, r0: 104 };
const M1_LABEL = { D: ["Dominance", "主導型", 205, 150], I: ["Influence", "影響型", 995, 150], S: ["Steadiness", "穩健型", 995, 590], C: ["Conscientiousness", "謹慎型", 205, 590] };
function model1Svg() {
  const { cx, cy, R, r0 } = M1;
  const segs = EX_ORDER.map(t => {
    const a0 = EX_QSTART[t], mid = a0 + 45, [lx, ly] = exP(cx, cy, (R + r0) / 2 + 8, mid), L = M1_LABEL[t];
    return `<g class="dx-seg t-${t}" data-t="${t}" tabindex="0" role="button" aria-pressed="false" aria-label="${TNAME[t]}">
      <path d="${exArc(cx, cy, r0, R, a0 + 1.6, a0 + 88.4)}"/>
      <text class="dx-letter" x="${exN(lx)}" y="${exN(ly)}">${TLABEL[t]}</text></g>
      <g class="dx-name t-${t}" data-t="${t}"><text class="en" x="${L[2]}" y="${L[3]}">${L[0]}</text><text class="zh" x="${L[2]}" y="${L[3] + 42}">${L[1]}</text></g>`;
  }).join("");
  const ah = (x, y, dir) => { const s = 17; const pts = { u: [[x, y], [x - s, y + s * 1.5], [x + s, y + s * 1.5]], d: [[x, y], [x - s, y - s * 1.5], [x + s, y - s * 1.5]], l: [[x, y], [x + s * 1.5, y - s], [x + s * 1.5, y + s]], r: [[x, y], [x - s * 1.5, y - s], [x - s * 1.5, y + s]] }[dir]; return `<path d="M${pts.map(p => p.join(" ")).join("L")}Z"/>`; };
  const top = cy - R - 42, bot = cy + R + 42, lft = cx - R - 78, rgt = cx + R + 78;
  return `<svg class="dx-svg" viewBox="0 0 1200 720" aria-label="DiSC 標準模型">
    <circle class="dx-inring" cx="${cx}" cy="${cy}" r="${r0 - 18}"/>
    ${segs}
    <g class="dx-axis"><path d="M${cx} ${top + 20}V${bot - 20}M${lft + 20} ${cy}H${rgt - 20}"/>${ah(cx, top, "u")}${ah(cx, bot, "d")}${ah(lft, cy, "l")}${ah(rgt, cy, "r")}</g>
    <g class="dx-adj">
      <text class="c top" x="${cx}" y="${top - 26}">主動外向</text>
      <text class="c bot" x="${cx}" y="${bot + 26}">被動內省</text>
      <text class="r" x="${lft - 18}" y="${cy}">重任務</text>
      <text class="l" x="${rgt + 18}" y="${cy}">重關係</text>
    </g></svg>`;
}
/* 吉祥物站的位置（%）：站在各象限外緣的對角線附近；對話框往外側（左邊兩型往左、右邊兩型往右）*/
function model1Pins(X) {
  const { cx, cy, R } = M1, ANG = { D: 305, I: 55, S: 125, C: 235 };
  return EX_ORDER.map(t => {
    const [x, y] = exP(cx, cy, R + 4, ANG[t]), left = t === "D" || t === "C", top = t === "D" || t === "I";
    // 上方兩型：吉祥物站在外緣、對話框往上長；下方兩型：吉祥物掛在外緣下方、對話框往下長（蓋住角落的風格名稱，對話框裡有名稱）
    const pos = `${left ? "right" : "left"}:calc(${exN(left ? 100 - x / 12 : x / 12)}% - 4.5cqw);${top ? `bottom:${exN(100 - y / 7.2)}%` : `top:${exN(y / 7.2)}%`}`;
    return `<div class="dx-pin t-${t}${left ? " lf" : ""}${top ? " tp" : ""}" data-pin="${t}" style="${pos}">
      ${typeof mk === "function" ? mk(t, { flip: !left, cls: "dx-mk" }) : ""}<div class="dx-say">${exSayHtml(t, X)}</div></div>`;
  }).join("");
}

/* ---------- 區塊二：12 型幸運轉盤 ---------- */
const M2 = { cx: 360, cy: 392, R: 296 };
function model2Svg() {
  const { cx, cy, R } = M2;
  const secs = EX_STYLE_KEYS.map((k, i) => {
    const a0 = i * 30, t = k[0].toUpperCase(), [lx, ly] = exP(cx, cy, R * 0.79, a0 + 15);
    return `<g class="dx-sec t-${t}" data-k="${k}" tabindex="0" role="button" aria-label="${k} 風格"><path d="${exArc(cx, cy, 0, R, a0, a0 + 30)}"/>
      <text class="dx-lbl" x="${exN(lx)}" y="${exN(ly)}">${k}</text></g>`;
  }).join("");
  const bigs = EX_ORDER.map(t => { const [x, y] = exP(cx, cy, R * 0.43, EX_QSTART[t] + 45); return `<text class="dx-big dx-lbl" x="${exN(x)}" y="${exN(y)}">${TLABEL[t]}</text>`; }).join("");
  const bulbs = Array.from({ length: 24 }, (_, i) => { const [x, y] = exP(cx, cy, R + 17, i * 15 + 7.5); return `<circle class="dx-bulb${i % 2 ? " b2" : ""}" cx="${exN(x)}" cy="${exN(y)}" r="5.5"/>`; }).join("");
  return `<svg class="dx-svg dx-wheel-svg" viewBox="0 0 720 740" aria-label="12 種細分風格轉盤">
    <circle class="dx-rim" cx="${cx}" cy="${cy}" r="${R + 17}"/>${bulbs}
    <g class="dx-wheel" style="transform-origin:${cx}px ${cy}px">${secs}
      <path class="dx-cross" d="M${cx} ${cy - R}V${cy + R}M${cx - R} ${cy}H${cx + R}"/>${bigs}</g>
    <g class="dx-hub" tabindex="0" role="button" aria-label="隨機轉一下"><circle cx="${cx}" cy="${cy}" r="50"/><text x="${cx}" y="${cy}">轉</text></g>
    <path class="dx-pointer" d="M${cx - 24} ${cy - R - 52}H${cx + 24}L${cx} ${cy - R + 16}Z"/></svg>`;
}
function styleInfoHtml(k, X) {
  if (!k) return `<div class="dx-info-empty"><div class="dx-q">?</div><p class="muted">${esc(X.hint2)}</p></div>`;
  const p = k[0].toUpperCase(), s = k[1] ? k[1].toUpperCase() : null, S = X.styles[k] || {};
  return `<div class="dx-info-in t-${p}">
    <div class="dx-info-head"><div><div class="dx-code">${esc(k)}</div><div class="dx-nm">${TNAME[p]}${s ? `<small>・帶有${TNAME[s]}傾向</small>` : ""}</div></div>
      ${typeof mkStage === "function" ? mkStage(s ? [p, s] : [p], { sm: true }) : ""}</div>
    <div class="dx-kv"><b>目標</b><p>${esc(S.goal)}</p></div>
    <div class="dx-kv"><b>關注</b><p>${esc(S.focus)}</p></div></div>`;
}

/* ---------- 區塊三：圓形圖點位＋八大優先性 ---------- */
const M3 = { cx: 400, cy: 400, R: 250, k: 0.62, rr: 0.68 }; // 亮色圓：圓心＝點位往圓心方向縮 k 倍，半徑＝rr×R
const PRIOS = [["Action", "行動", 0], ["Enthusiasm", "熱情", 45], ["Collaboration", "協作", 90], ["Support", "支持", 135], ["Stability", "穩定", 180], ["Accuracy", "精確", 225], ["Challenge", "挑戰", 270], ["Results", "結果", 315]];
function model3Svg(uid) {
  const { cx, cy, R } = M3;
  const quads = cls => EX_ORDER.map(t => { const a0 = EX_QSTART[t], [lx, ly] = exP(cx, cy, R * 0.5, a0 + 45); return `<path class="t-${t}" d="${exArc(cx, cy, 0, R, a0, a0 + 90)}"/><text class="${cls}" x="${exN(lx)}" y="${exN(ly)}">${TLABEL[t]}</text>`; }).join("");
  const prios = PRIOS.map(([en, zh, a], i) => {
    const [x, y] = exP(cx, cy, R + 52, a), up = a <= 90 || a >= 270, rot = up ? a : a - 180;
    return `<g class="dx-prio" data-i="${i}" transform="translate(${exN(x)} ${exN(y)}) rotate(${rot})">${up
      ? `<text class="en" y="-16">${en}</text><text class="zh" y="20">${zh}</text>`
      : `<text class="zh" y="-14">${zh}</text><text class="en" y="22">${en}</text>`}</g>`;
  }).join("");
  return `<svg class="dx-svg dx-dot-svg" viewBox="0 0 800 800" aria-label="四種風格比例模擬圓形圖">
    <defs><clipPath id="${uid}"><circle class="dx-clip" cx="${cx}" cy="${cy}" r="0"/></clipPath></defs>
    <g class="dx-base">${quads("dx-l")}</g><circle class="dx-shade" cx="${cx}" cy="${cy}" r="${R}"/>
    <g class="dx-bright" clip-path="url(#${uid})">${quads("dx-l")}</g>
    <path class="dx-cross" d="M${cx} ${cy - R - 2}V${cy + R + 2}M${cx - R - 2} ${cy}H${cx + R + 2}"/>
    <circle class="dx-hit" cx="${cx}" cy="${cy}" r="${R}"/>
    <circle class="dx-dot" cx="${cx}" cy="${cy}" r="15"/>${prios}</svg>`;
}
function mixBarsHtml(pct) {
  return EX_ORDER.map(t => `<div class="dx-bar t-${t}"><b>${TLABEL[t]}</b><span class="dx-track"><i style="width:${pct ? pct[t] : 0}%"></i></span><em>${pct ? pct[t] + "%" : "–"}</em></div>`).join("");
}

/* ---------- 整個區塊 ---------- */
function exploreHtml(X) {
  return `<section class="dx" id="dxExplore" style="--dx-st:${exScale(X, "title")};--dx-sh:${exScale(X, "hint")};--dx-sn:${exScale(X, "note")}">
    <div class="card dx-block"><h2 class="dx-title">${esc(X.t1)}</h2>${X.hint1 ? `<p class="muted dx-hint">${esc(X.hint1)}</p>` : ""}
      <div class="dx-m1">${model1Svg()}${model1Pins(X)}</div><div class="dx-says-m"></div></div>
    <div class="card dx-block"><h2 class="dx-title">${esc(X.t2)}</h2>${X.hint2 ? `<p class="muted dx-hint">${esc(X.hint2)}</p>` : ""}
      <div class="dx-two"><div class="dx-m2">${model2Svg()}</div><div class="dx-info" aria-live="polite">${styleInfoHtml(null, X)}</div></div></div>
    <div class="card dx-block"><h2 class="dx-title">${esc(X.t3)}</h2>${X.hint3 ? `<p class="muted dx-hint">${esc(X.hint3)}</p>` : ""}
      <div class="dx-two"><div class="dx-m3">${model3Svg("dxClip" + Math.random().toString(36).slice(2, 7))}</div>
        <div class="dx-mix"><h3 class="dx-mix-h">四種風格比例</h3><div class="dx-bars">${mixBarsHtml(null)}</div><p class="dx-top muted small">尚未選擇點位</p>${X.note3 ? `<p class="muted small dx-note">${esc(X.note3)}</p>` : ""}</div></div></div>
    <div class="dx-outro">${X.outro ? `<p>${esc(X.outro)}</p>` : ""}<button type="button" class="dx-back">⬆ ${esc(X.backBtn)}</button></div>
  </section>`;
}

function bindExplore(root, X) {
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const act = (el, fn) => { el.addEventListener("click", fn); el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(e); } }); };

  /* 區塊一：點亮／熄滅（可多選）*/
  const m1 = $(".dx-m1", root), lit = new Set(["D"]), saysM = $(".dx-says-m", root);
  const draw1 = () => {
    EX_ORDER.forEach(t => {
      const on = lit.has(t);
      $$(`[data-t="${t}"]`, m1).forEach(el => { el.classList.toggle("on", on); if (el.classList.contains("dx-seg")) el.setAttribute("aria-pressed", on); });
      $(`[data-pin="${t}"]`, m1).classList.toggle("on", on);
    });
    saysM.innerHTML = EX_ORDER.filter(t => lit.has(t)).map(t => `<div class="dx-say t-${t}">${exSayHtml(t, X)}</div>`).join("");
  };
  $$(".dx-seg, .dx-name", m1).forEach(el => act(el, () => { const t = el.dataset.t; lit.has(t) ? lit.delete(t) : lit.add(t); draw1(); }));
  draw1(); // 預設亮起 D

  /* 區塊二：轉盤 */
  const svg2 = $(".dx-wheel-svg", root), wheel = $(".dx-wheel", root), info = $(".dx-info", root), lbls = $$(".dx-lbl", wheel);
  let rot = 0, spinning = false, cur = null;
  const setRot = (deg, ms) => {
    const tr = ms ? `transform ${ms}ms cubic-bezier(.15,.75,.2,1)` : "none";
    wheel.style.transition = tr; wheel.style.transform = `rotate(${deg}deg)`;
    lbls.forEach(l => { l.style.transition = tr; l.style.transform = `rotate(${-deg}deg)`; });
  };
  const select2 = k => {
    cur = k; $$(".dx-sec", wheel).forEach(s => s.classList.toggle("on", s.dataset.k === k));
    svg2.classList.toggle("has-on", !!k); info.innerHTML = styleInfoHtml(k, X);
  };
  const spinTo = (k, turns) => {
    if (spinning) return;
    const mid = EX_STYLE_KEYS.indexOf(k) * 30 + 15;
    let delta = ((-mid - rot) % 360 + 360) % 360;
    if (!turns && delta > 180) delta -= 360; // 直接點選：走最短路徑（順時鐘或逆時鐘）；中間的「轉」一律順時鐘多轉幾圈
    if (!delta && !turns) return select2(k);
    rot += delta + 360 * turns;
    const ms = motion ? 700 + turns * 650 + Math.abs(delta) * 3 : 0;
    select2(null); setRot(rot, ms); spinning = true; svg2.classList.add("spinning");
    setTimeout(() => { spinning = false; svg2.classList.remove("spinning"); select2(k); }, ms + 60);
  };
  $$(".dx-sec", wheel).forEach(s => act(s, () => { if (s.dataset.k !== cur) spinTo(s.dataset.k, 0); })); // 直接點選：只轉到該格，不多轉一圈
  act($(".dx-hub", root), () => { let k; do { k = EX_STYLE_KEYS[Math.floor(Math.random() * 12)]; } while (k === cur); spinTo(k, 3); });

  /* 區塊三：點位 → 亮色區域與比例 */
  const svg3 = $(".dx-dot-svg", root), clip = $(".dx-clip", root), dot = $(".dx-dot", root), prios = $$(".dx-prio", root);
  const { cx, cy, R, k, rr } = M3;
  const place = (x, y) => {
    let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy), max = R * 0.96;
    if (d > max) { dx *= max / d; dy *= max / d; }
    const br = R * rr;
    // 亮色區域落在四個象限的面積比例（格點取樣）
    const measure = (bx, by) => {
      const cnt = { D: 0, I: 0, S: 0, C: 0 }, st = R / 48; let n = 0;
      for (let px = bx - br; px <= bx + br; px += st) for (let py = by - br; py <= by + br; py += st) {
        if ((px - bx) ** 2 + (py - by) ** 2 > br * br || (px - cx) ** 2 + (py - cy) ** 2 > R * R) continue;
        cnt[py < cy ? (px < cx ? "D" : "I") : (px < cx ? "C" : "S")]++; n++;
      }
      return { cnt, n, min: Math.min(...EX_ORDER.map(t => cnt[t])) / n };
    };
    // 每一型至少 5%：比例不足時，把亮色圓往圓心方向拉回（二分搜尋最遠且仍符合的位置），亮色區域形狀跟著改變
    const MIN = 0.052;
    let s = 1, m = measure(cx + dx * k, cy + dy * k);
    if (m.min < MIN) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (measure(cx + dx * k * mid, cy + dy * k * mid).min >= MIN) lo = mid; else hi = mid; }
      s = lo; m = measure(cx + dx * k * s, cy + dy * k * s);
    }
    const bx = cx + dx * k * s, by = cy + dy * k * s, { cnt, n } = m;
    clip.setAttribute("cx", exN(bx)); clip.setAttribute("cy", exN(by)); clip.setAttribute("r", exN(br));
    dot.setAttribute("cx", exN(cx + dx)); dot.setAttribute("cy", exN(cy + dy)); svg3.classList.add("has-dot");
    const pct = {}; let sum = 0;
    EX_ORDER.forEach(t => { pct[t] = Math.max(5, Math.round(cnt[t] / n * 100)); sum += pct[t]; });
    const top = EX_ORDER.reduce((a, b) => cnt[b] > cnt[a] ? b : a); pct[top] += 100 - sum; // 四捨五入後補足 100%
    $(".dx-bars", root).innerHTML = mixBarsHtml(pct);
    const near = d < R * 0.12;
    $(".dx-top", root).innerHTML = near ? "四種風格相當平均" : `比例最高：<b class="t-${top}" style="color:var(--c)">${TLABEL[top]} ${TNAME[top]}</b>`;
    // 優先性亮起判定：外圍文字方向上、0.8R 處的點落在「亮色圓放大 1.08 倍」內就亮起（點位在某風格外緣正中間時，該風格與左右兩側共三個會亮）
    const reach = br * 1.08;
    prios.forEach(g => { const [px, py] = exP(cx, cy, R * 0.8, PRIOS[+g.dataset.i][2]); g.classList.toggle("on", (px - bx) ** 2 + (py - by) ** 2 <= reach * reach); });
  };
  const toSvg = e => { const pt = svg3.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg3.getScreenCTM().inverse()); };
  let drag = false, raf = 0;
  svg3.addEventListener("pointerdown", e => {
    const p = toSvg(e); if (Math.hypot(p.x - cx, p.y - cy) > R * 1.08) return;
    place(p.x, p.y);
    if (e.pointerType !== "touch") { drag = true; svg3.setPointerCapture(e.pointerId); }
  });
  svg3.addEventListener("pointermove", e => { if (!drag) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const p = toSvg(e); place(p.x, p.y); }); });
  const end = () => { drag = false; };
  svg3.addEventListener("pointerup", end); svg3.addEventListener("pointercancel", end);
  place(290, 244); // 預設點位：D 區左上方（亮色區域以 D 為主，帶一點 i、C、S）

  /* 回到四大功能 */
  $(".dx-back", root).onclick = () => {
    window.scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" }); // 回到網頁最上方
  };
}

/* ---------- 前台：在首頁四大功能下方加上三個區塊 ---------- */
function mountExplore() {
  const appEl = $("#app"); if (!appEl || !$(".hero", appEl) || $("#dxExplore", appEl)) return;
  const grid = $(".hero + .grid", appEl); if (grid) grid.id = "homeFeatures";
  const X = getExplore(typeof SITE !== "undefined" ? SITE : {});
  appEl.insertAdjacentHTML("beforeend", exploreHtml(X));
  bindExplore($("#dxExplore", appEl), X);
}
if (typeof home === "function" && $("#app")) {
  const _home = home;
  home = function () { _home.apply(this, arguments); mountExplore(); };
  mountExplore();
}

/* ---------- 後台：「首頁內容」頁面下方加上編輯區 ---------- */
if (typeof vHome === "function" && typeof A === "function") {
  const _vHome = vHome;
  vHome = async function () { await _vHome.apply(this, arguments); exploreAdmin(); };
}
async function exploreAdmin() {
  const view = $("#view"); if (!view) return;
  const rows = await select("site_content", "key=eq.home_explore&select=key,data");
  const custom = rows.length > 0, X = getExplore(Object.fromEntries(rows.map(r => [r.key, r.data])));
  const inp = (k, label, wide) => `<label class="f">${label}</label>${wide ? `<textarea data-x="${k}" style="min-height:64px">${esc(X[k])}</textarea>` : `<input type="text" data-x="${k}" value="${esc(X[k])}">`}`;
  const el = document.createElement("div"); el.className = "card"; el.style.marginTop = "16px";
  el.innerHTML = `<div class="row between"><h2>🧭 首頁探索區塊（四大功能下方）${custom ? ` <span class="pill" style="background:var(--brand)">已自訂</span>` : ` <span class="small muted">（預設）</span>`}</h2>
      <a class="btn ghost sm" href="index.html" target="_blank" rel="noopener">開啟前台預覽 ↗</a></div>
    <p class="muted">三個互動區塊的標題、說明與內容文字。說明文字留空＝不顯示。</p>
    <h3>區塊一：DiSC 標準模型</h3>${inp("t1", "標題")}${inp("hint1", "說明文字")}
    <label class="f">吉祥物自我介紹（一行一句；建議三行：我是…／喜歡…／討厭…）</label>
    <div class="grid c2">${EX_ORDER.map(t => `<div class="box t-${t}"><b>${TLABEL[t]} ${TNAME[t]}</b><textarea data-say="${t}" style="min-height:86px;margin-top:6px">${esc(X.say[t])}</textarea></div>`).join("")}</div>
    <h3 style="margin-top:20px">區塊二：12 種細分風格轉盤</h3>${inp("t2", "標題")}${inp("hint2", "說明文字（也會顯示在尚未選擇時的右側框）")}
    <div class="grid c3" style="margin-top:8px">${["DC", "D", "Di", "iD", "i", "iS", "Si", "S", "SC", "CS", "C", "CD"].map(k => `<div class="box t-${k[0].toUpperCase()}"><b>${k}</b>
      <label class="f">目標</label><input type="text" data-st="${k}" data-sf="goal" value="${esc(X.styles[k].goal)}">
      <label class="f">關注</label><input type="text" data-st="${k}" data-sf="focus" value="${esc(X.styles[k].focus)}"></div>`).join("")}</div>
    <h3 style="margin-top:20px">區塊三：風格比例與八大優先性</h3>${inp("t3", "標題")}${inp("hint3", "說明文字")}${inp("note3", "比例下方的補充說明", true)}
    <h3 style="margin-top:20px">最下方</h3>${inp("outro", "結語文字", true)}${inp("backBtn", "回到四大功能的按鈕文字")}
    <h3 style="margin-top:20px">文字大小（三個區塊一起調整）</h3>
    ${[["title", "主標題大小"], ["hint", "說明文字大小（標題下方）"], ["note", "補充文字大小（區塊三比例下方）"]].map(([k, label]) => `<div class="sizectl"><span class="small">${label}</span><input type="range" min="50" max="200" step="5" value="${X.sizes[k]}" data-dxsz="${k}" aria-label="${label}"><b data-dxszv="${k}">${X.sizes[k]}%</b><button type="button" class="ghost sm" data-dxszreset="${k}">預設</button></div>`).join("")}
    <div class="row" style="margin-top:16px"><button id="dxSave">💾 儲存首頁探索區塊</button><button class="ghost" id="dxReset" ${custom ? "" : "disabled"}>還原預設</button></div>`;
  view.appendChild(el);
  $$("[data-dxsz]", el).forEach(r => r.oninput = () => { $(`[data-dxszv="${r.dataset.dxsz}"]`, el).textContent = r.value + "%"; });
  $$("[data-dxszreset]", el).forEach(b => b.onclick = () => { const r = $(`[data-dxsz="${b.dataset.dxszreset}"]`, el); r.value = 100; r.oninput(); });
  $("#dxSave", el).onclick = e => busy(e.target, async () => {
    const data = { say: {}, styles: {}, sizes: {} };
    $$("[data-dxsz]", el).forEach(r => data.sizes[r.dataset.dxsz] = +r.value);
    $$("[data-x]", el).forEach(i => data[i.dataset.x] = i.value.trim());
    $$("[data-say]", el).forEach(i => data.say[i.dataset.say] = i.value.trim());
    $$("[data-st]", el).forEach(i => (data.styles[i.dataset.st] = data.styles[i.dataset.st] || {})[i.dataset.sf] = i.value.trim());
    if (!data.t1 || !data.t2 || !data.t3) return toast("三個區塊的標題不可空白");
    await A("admin_upsert_site", { p_key: "home_explore", p_data: data }); toast("已儲存"); vHome();
  });
  $("#dxReset", el).onclick = e => { if (confirm("還原為預設的首頁探索區塊文字？")) busy(e.target, async () => { await A("admin_delete_site", { p_key: "home_explore" }); toast("已還原"); vHome(); }); };
}
