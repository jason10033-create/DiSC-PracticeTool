/* 教材加值區塊（前台與後台預覽共用）：FAQ 手風琴、插圖卡片、觀念卡、快速目錄。
   common.js 的 renderBlock 遇到不認得的 type 會來這裡找。內容全部存在教材的 blocks 欄位，後台都能改。
   - faq     { title, items:[{ q, a }] }
   - scenes  { layout:"wide|side", items:[{ title, text, art（內建插圖 id）, url（自己上傳的圖）}] }
   - concept { title, en, when, key, body, steps（每行「名稱：說明」）, flow, example, disc, discLabel, keywords, color }
   - toc     { title }（自動抓本篇的「標題」與「觀念卡」，不用自己維護） */
const TB_COLORS = { violet: "紫", teal: "青綠", rose: "玫瑰", slate: "灰藍", amber: "琥珀" };
const TB_COLOR_IDS = Object.keys(TB_COLORS);
const tbLines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
/* 「名稱：說明」→ [名稱, 說明]；沒有冒號就只有名稱 */
const tbPair = l => { const m = l.replace(/^[-•]\s*/, "").match(/^(.{1,24}?)[：:]\s*(.*)$/); return m ? [m[1].trim(), m[2].trim()] : [l.replace(/^[-•]\s*/, ""), ""]; };
const tbWords = s => String(s || "").split(/[、,，\n]/).map(x => x.trim()).filter(Boolean);
const tbInline = s => md(s || "").replace(/^<p>|<\/p>$/g, "").replace(/<\/p><p>/g, "<br>");

const EXTRA_BLOCKS = {
  faq(b, ctx) {
    const items = (b.items || []).filter(x => (x.q || "").trim());
    if (!items.length) return "";
    return `<div class="blk tb-faq"><div class="tb-faq-bar">${b.title ? `<b>${esc(b.title)}</b>` : `<span class="small muted">點問題看答案</span>`}
      ${items.length > 1 ? `<button type="button" class="ghost sm" data-tbfaq="open">全部展開</button>` : ""}</div>
      ${items.map((x, i) => `<details class="tb-q"><summary><span class="tb-qn">Q${i + 1 + ((ctx && ctx.start) || 0)}</span><span class="tb-qt">${esc(x.q)}</span><span class="tb-qa" aria-hidden="true"></span></summary><div class="tb-a">${md(x.a || "")}</div></details>`).join("")}</div>`;
  },
  scenes(b) {
    const items = (b.items || []).filter(x => (x.title || "").trim() || (x.text || "").trim() || x.art || x.url);
    if (!items.length) return "";
    return `<div class="blk tb-scenes ${b.layout === "side" ? "side" : "wide"}">${items.map((x, i) => {
      const u = safeUrl(x.url), art = typeof TEACH_ART !== "undefined" && TEACH_ART[x.art];
      const pic = u ? `<img src="${esc(u)}" alt="${esc(x.title || "")}" loading="lazy">` : art ? art.svg() : "";
      return `<section class="tb-scene n${i % 4 + 1}">${pic ? `<div class="tb-pic">${pic}</div>` : ""}<div class="tb-cap"><span class="tb-no" aria-hidden="true">${i + 1}</span><div>${x.title ? `<h3>${esc(x.title)}</h3>` : ""}${md(x.text || "")}</div></div></section>`;
    }).join("")}</div>`;
  },
  concept(b, ctx) {
    const no = ctx && ctx.no, color = TB_COLORS[b.color] ? b.color : (ctx && ctx.color) || "violet", steps = tbLines(b.steps).map(tbPair), kw = tbWords(b.keywords);
    return `<article class="blk tb-con c-${color}">
      <header>${no ? `<span class="tb-cn">${no}</span>` : ""}<div><h3>${esc(b.title || "")}</h3>${b.en ? `<span class="tb-en">${esc(b.en)}</span>` : ""}</div></header>
      <div class="tb-cb">
        ${b.key ? `<p class="tb-key">${tbInline(b.key)}</p>` : ""}
        ${b.when ? `<p class="tb-when"><b>使用時機</b><span>${tbInline(b.when)}</span></p>` : ""}
        ${b.body ? `<div class="tb-body">${md(b.body)}</div>` : ""}
        ${steps.length ? `<ol class="tb-steps ${b.flow ? "flow" : ""} k${Math.min(steps.length, 7)}">${steps.map(([n, d], i) => `<li>${b.flow ? `<i>${i + 1}</i>` : ""}<b>${tbInline(n)}</b>${d ? `<span>${tbInline(d)}</span>` : ""}</li>`).join("")}</ol>` : ""}
        ${b.example ? `<details class="tb-ex"><summary>看例子</summary><div>${md(b.example)}</div></details>` : ""}
        ${b.disc ? `<div class="tb-disc"><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 11V2A9 9 0 0 0 2 11Z" fill="var(--D)"/><path d="M13 11h9A9 9 0 0 0 13 2Z" fill="var(--I)"/><path d="M13 13v9a9 9 0 0 0 9-9Z" fill="var(--S)"/><path d="M11 13H2a9 9 0 0 0 9 9Z" fill="var(--C)"/></svg>${esc(b.discLabel || "搭配 DiSC")}</b><div>${md(b.disc)}</div></div>` : ""}
        ${kw.length ? `<p class="tb-kw"><span>🗝️ 關鍵字</span>${kw.map(k => `<a href="https://www.google.com/search?q=${encodeURIComponent(k)}" target="_blank" rel="noopener" title="搜尋「${esc(k)}」">${esc(k)}</a>`).join("")}</p>` : ""}
      </div></article>`;
  },
  toc(b, ctx) {
    const gs = []; let g = null;
    ((ctx && ctx.outline) || []).forEach(x => { if (x.kind === "heading") gs.push(g = { ...x, items: [] }); else { if (!g) gs.push(g = { items: [] }); g.items.push(x); } });
    if (!gs.length) return ctx && ctx.outline ? "" : `<p class="blk muted small">（快速目錄：會自動列出本篇的標題與觀念卡）</p>`;
    return `<nav class="blk tb-toc" aria-label="本篇目錄">${b.title ? `<h3>${esc(b.title)}</h3>` : ""}<div class="tb-tocg">${gs.map(s => `<div class="c-${s.color || "violet"}">${s.title ? `<button type="button" class="tb-th" data-tbgo="${s.id}">${esc(s.title)}</button>` : ""}
      ${s.items.map(x => `<button type="button" class="tb-ti" data-tbgo="${x.id}"><b>${esc(x.title)}</b>${x.when ? `<span>${esc(x.when.replace(/\*\*/g, ""))}</span>` : ""}</button>`).join("")}</div>`).join("")}</div></nav>`;
  }
};

/* 整篇教材：替標題與觀念卡加上錨點、依段落自動編號與配色，並產生目錄 */
function renderBlocks(blocks) {
  blocks = blocks || [];
  const hasCon = blocks.some(b => b.type === "concept"), outline = [], ctx = [];
  let sec = -1, no = 0, qn = 0;
  blocks.forEach((b, i) => {
    if (b.type === "heading") {
      // 後面接著觀念卡的標題才換一種顏色；一般標題維持原樣
      const next = blocks.slice(i + 1).find(x => x.type === "concept" || x.type === "heading");
      if (next && next.type === "concept") sec++;
      no = 0;
      const c = TB_COLOR_IDS[Math.max(0, sec) % TB_COLOR_IDS.length];
      if ((b.text || "").trim()) outline.push({ kind: "heading", id: "tb-" + i, title: b.text, color: c });
      ctx[i] = { color: c, con: next && next.type === "concept" };
    } else if (b.type === "concept") {
      const c = TB_COLOR_IDS[Math.max(0, sec) % TB_COLOR_IDS.length];
      ctx[i] = { no: ++no, color: c };
      outline.push({ kind: "concept", id: "tb-" + i, title: b.title || "", when: b.when || "", color: TB_COLORS[b.color] ? b.color : c });
    } else if (b.type === "faq") { ctx[i] = { start: qn }; qn += (b.items || []).filter(x => (x.q || "").trim()).length; } // 同一篇有多組 FAQ 時，題號接續
  });
  return blocks.map((b, i) => {
    let h = renderBlock(b, b.type === "toc" ? { outline } : ctx[i] || {});
    if (ctx[i] && b.type !== "faq") h = h.replace(/^\s*<(\w+)/, `<$1 id="tb-${i}"`);
    if (hasCon && b.type === "heading" && ctx[i].con) h = h.replace('class="blk"', `class="blk tb-sec c-${ctx[i].color}"`);
    return h;
  }).join("");
}

/* 展開／收合全部、目錄跳轉（委派在 document，前台與後台預覽都有效） */
document.addEventListener("click", e => {
  const f = e.target.closest("[data-tbfaq]");
  if (f) { const open = f.dataset.tbfaq === "open"; f.closest(".tb-faq").querySelectorAll("details").forEach(d => d.open = open); f.dataset.tbfaq = open ? "close" : "open"; f.textContent = open ? "全部收合" : "全部展開"; return; }
  const g = e.target.closest("[data-tbgo]");
  if (g) { const t = document.getElementById(g.dataset.tbgo); if (t) { t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); t.classList.remove("tb-flash"); void t.offsetWidth; t.classList.add("tb-flash"); } }
});
