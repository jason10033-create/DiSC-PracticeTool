/* 共用：Supabase 連線、主題、DiSC 資料／計分／預設建議產生器 */
const SUPABASE_URL = "https://rgtgwmbbbdbygasoknuv.supabase.co";
const SUPABASE_KEY = "sb_publishable_DjB0CSECYgCGf4dS1HMuLA_wSjnFah7"; // 公開金鑰；資料表皆由 RLS / 密碼 RPC 保護
const MEDIA_FN = `${SUPABASE_URL}/functions/v1/admin-media`;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- API ---------- */
const H = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" };
async function api(path, opts = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(text || res.statusText);
  return text ? JSON.parse(text) : null;
}
const rpc = (name, args = {}) => api(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
const select = (table, q = "") => api(`${table}?${q}`);

/* ---------- 主題 ---------- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  // 太陽／月亮兩個按鈕同時顯示，目前採用的模式會反白
  $$("[data-theme-set]").forEach(b => { const on = b.dataset.themeSet === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
}
function initTheme() {
  let t = null; try { t = localStorage.getItem("disc_theme"); } catch {}
  if (t !== "light" && t !== "dark") t = "dark"; // 第一次進入（沒有儲存過偏好）一律預設深色；使用者按太陽／月亮切換後，之後沿用他的選擇
  applyTheme(t);
  $$("[data-theme-set]").forEach(b => b.onclick = () => {
    const n = b.dataset.themeSet;
    applyTheme(n); try { localStorage.setItem("disc_theme", n); } catch {}
  });
}
function toast(msg) {
  let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2200);
}

/* ---------- 簡易 Markdown（粗體、斜體、清單、換行）---------- */
function md(text) {
  const lines = esc(text).split("\n"); let out = "", inList = false;
  const inline = s => s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>")
    .replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  for (const l of lines) {
    const m = l.match(/^\s*[-•]\s+(.*)$/);
    if (m) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${inline(m[1])}</li>`; }
    else { if (inList) { out += "</ul>"; inList = false; } out += l.trim() ? `<p>${inline(l)}</p>` : ""; }
  }
  return out + (inList ? "</ul>" : "");
}

/* 教材區塊渲染（前台預覽與後台共用） */
function embedUrl(u) {
  let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (m) return `https://www.youtube.com/embed/${m[1]}`;
  m = u.match(/vimeo\.com\/(\d+)/); if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return null;
}
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
function renderBlock(b, ctx) {
  const u = safeUrl(b.url);
  switch (b.type) {
    case "heading": return `<h2 class="blk">${esc(b.text)}</h2>`;
    case "text": return `<div class="blk">${md(b.text || "")}</div>`;
    case "callout": return `<div class="blk callout ${esc(b.tone || "info")}">${md(b.text || "")}</div>`;
    case "image": {
      if (!u) return "";
      // 顯示大小：寬度占內容區的百分比（10–100）；100 或未設定＝原本行為（原尺寸、最大不超過內容寬度）
      const w = Math.min(100, Math.max(10, Math.round(+b.width) || 100));
      // 上下間距交給 CSS（.blk），這裡只處理左右對齊
      const side = w >= 100 || !b.align ? "" : b.align === "center" ? "margin-left:auto;margin-right:auto;" : b.align === "right" ? "margin-left:auto;" : "margin-right:auto;";
      return `<figure class="blk${b.plate ? " plate" : ""}"${w < 100 ? ` style="${side}width:${w}%"` : ""}><img src="${esc(u)}" alt="${esc(b.caption || "")}" loading="lazy"${w < 100 ? ` style="width:100%"` : ""}>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ""}</figure>`;
    }
    case "video": {
      if (!u) return "";
      const e = embedUrl(u);
      return e ? `<div class="blk"><iframe class="ratio" src="${esc(e)}" allowfullscreen loading="lazy"></iframe>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ""}</div>`
        : `<div class="blk"><video controls preload="metadata" src="${esc(u)}"></video>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ""}</div>`;
    }
    case "pdf": return u ? `<div class="blk"><iframe class="pdf" src="${esc(u)}"></iframe><p class="small"><a href="${esc(u)}" target="_blank" rel="noopener">📄 ${esc(b.caption || "開啟 PDF")}</a></p></div>` : "";
    case "link": return u ? `<p class="blk"><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">🔗 ${esc(b.text || u)}</a></p>` : "";
    // FAQ、插圖卡片、觀念卡、目錄：定義在 js/teach-blocks.js
    default: return typeof EXTRA_BLOCKS !== "undefined" && EXTRA_BLOCKS[b.type] ? EXTRA_BLOCKS[b.type](b, ctx && typeof ctx === "object" ? ctx : null) : "";
  }
}

/* 彈性調適「情境挑戰」：選單頁（進入情境前）的文字與對話背景音樂（site_content 的 challenge）。
   沒改過的欄位沿用這裡的預設文字。music.mode：builtin（內建配樂）／custom（後台上傳的音樂 url）／off（不播放） */
const CH_TEXT_DEF = {
  heroTitle: "🎮 情境挑戰",
  heroDesc: "走進 12 個科技業職場的真實場景，和四種風格的同事、主管、部屬對話。每回合選出最合適的說法，看看你能不能說服對方！",
  randBtn: "隨機挑戰",
  randTitle: "🎲 隨機挑戰",
  randDesc: "隨機抽一個情境，而且不告訴你對方是哪一型！只能從行為線索判斷，結算時才揭曉。",
  randNote: "會優先抽你還沒挑戰過的情境；進入前可以先猜猜對方的風格。",
  pickBtn: "選擇挑戰",
  pickTitle: "🎯 選擇挑戰",
  pickDesc: "自己選擇關係與對方的風格，針對想加強的情況練習。"
};
/* 說明類文字：後台清空＝不顯示（標題與按鈕文字清空＝使用預設）*/
const CH_TEXT_OPTIONAL = ["heroDesc", "randDesc", "randNote", "pickDesc"];
const CH_TEXT_FIELDS = [
  ["heroTitle", "頁面標題", 1], ["heroDesc", "頁面說明", 3],
  ["randBtn", "「隨機挑戰」按鈕文字", 1], ["randTitle", "隨機挑戰：說明區標題", 1], ["randDesc", "隨機挑戰：說明文字", 3], ["randNote", "隨機挑戰：補充說明（小字）", 2],
  ["pickBtn", "「選擇挑戰」按鈕文字", 1], ["pickTitle", "選擇挑戰：說明區標題", 1], ["pickDesc", "選擇挑戰：說明文字", 3]
];
function getChallengeCfg(site) {
  const c = (site && site.challenge) || {}, t = c.text || {}, m = c.music || {};
  const text = Object.fromEntries(Object.keys(CH_TEXT_DEF).map(k => [k, typeof t[k] === "string" && (t[k].trim() || CH_TEXT_OPTIONAL.includes(k)) ? t[k] : CH_TEXT_DEF[k]]));
  const mode = ["builtin", "custom", "off"].includes(m.mode) ? m.mode : "builtin";
  const vol = Math.min(100, Math.max(5, Math.round(+m.volume) || 50));
  return { text, music: { mode: mode === "custom" && !safeUrl(m.url) ? "builtin" : mode, url: m.url || "", name: m.name || "", volume: vol } };
}

/* 網站回饋彈窗（js/site-feedback.js）的所有文字（site_content 的 site_feedback），後台「使用者回饋 → 網站回饋」編輯。
   沒改過或清空的欄位沿用預設；說明類（SFB_OPTIONAL）清空＝不顯示。help／star 為選項文字陣列（help：非常有幫助→非常沒幫助；star：1→5 顆星）*/
const SFB_DEF = {
  btn: "給回饋", title: "💬 給我們回饋", intro: "每題都可以略過，回答其中一題就能送出。", again: "你之前填過，這次送出會更新上一次的回饋。",
  q1: "1. 這個工具能幫助我看懂自己與識別他人？", q2: "2. 這個工具能幫助我彈性調適與他人的溝通？", q3: "3. 對於這個網站工具的評價？", q4: "4. 對於這個網站工具，我有任何的建議或回饋？",
  help: ["非常有幫助", "有幫助", "普通", "沒有幫助", "非常沒幫助"], star: ["很不滿意", "不太滿意", "普通", "滿意", "非常滿意"],
  placeholder: "選填，最多 100 字", cancel: "取消", submit: "送出", thanks: "謝謝你的回饋！",
  invite: "🙌 這次情境演練對你有幫助嗎？花 30 秒告訴我們你的想法。", inviteBtn: "給回饋 →"
};
const SFB_OPTIONAL = ["intro", "again", "placeholder"];
const SFB_FIELDS = [
  ["入口", [["btn", "頂部列按鈕文字（手機版只顯示 💬）"], ["invite", "情境挑戰結算頁：邀請文字", 2], ["inviteBtn", "情境挑戰結算頁：按鈕文字"]]],
  ["彈窗", [["title", "標題"], ["intro", "說明文字（清空＝不顯示）", 2], ["again", "填過的人再開啟時的提示（清空＝不顯示）", 2]]],
  ["題目", [["q1", "第 1 題（幫助程度）"], ["q2", "第 2 題（幫助程度）"], ["q3", "第 3 題（星等）"], ["q4", "第 4 題（開放式）"], ["placeholder", "第 4 題輸入框提示文字（清空＝不顯示）"]]],
  ["按鈕與訊息", [["cancel", "取消按鈕"], ["submit", "送出按鈕"], ["thanks", "送出成功訊息"]]]
];
function getSiteFb(site) {
  const s = (site && site.site_feedback) || {};
  const T = Object.fromEntries(Object.keys(SFB_DEF).filter(k => typeof SFB_DEF[k] === "string").map(k => [k, typeof s[k] === "string" && (s[k].trim() || SFB_OPTIONAL.includes(k)) ? s[k] : SFB_DEF[k]]));
  const arr = (k, n) => Array.from({ length: n }, (_, i) => Array.isArray(s[k]) && typeof s[k][i] === "string" && s[k][i].trim() ? s[k][i] : SFB_DEF[k][i]);
  return { ...T, help: arr("help", 5), star: arr("star", 5) };
}

/* 彈性調適「基本應對原則」頁的教材圖片區（site_content 的 adapt_images）：{ title, items:[{ url, caption, width, align, for }] }
   for＝"all"（每一型都顯示）或 D／I／S／C（只在選到該風格時顯示）；width／align 與教材圖片區塊相同。t＝目前選到的風格（尚未選＝null） */
const ADAPT_IMG_TITLE = "補充教材";
const adaptImgCfg = site => { const c = (site && site.adapt_images) || {}; return { title: c.title == null ? ADAPT_IMG_TITLE : c.title, items: Array.isArray(c.items) ? c.items : [] }; };
function adaptImagesHtml(site, t) {
  const cfg = adaptImgCfg(site), items = cfg.items.filter(x => safeUrl(x.url) && (!x.for || x.for === "all" || x.for === t));
  if (!items.length) return "";
  return `<div class="card adapt-imgs" style="margin-top:16px">${cfg.title ? `<h2 style="margin-bottom:8px">${esc(cfg.title)}</h2>` : ""}${items.map(x => renderBlock({ ...x, type: "image" })).join("")}</div>`;
}

/* ============ DiSC 核心資料 ============ */
const TYPES = ["D", "I", "S", "C"];
const STYLES = ["D", "Di", "DC", "I", "IS", "ID", "C", "CS", "CD", "S", "Si", "SC"];
const ADJ = { D: ["I", "C"], I: ["D", "S"], S: ["I", "C"], C: ["S", "D"] };
const TNAME = { D: "主導型", I: "影響型", S: "穩健型", C: "謹慎型" };
const TLABEL = { D: "D", I: "i", S: "S", C: "C" }; // Everything DiSC 慣用小寫 i
const styleParts = s => ({ p: s[0].toUpperCase(), s: s[1] ? s[1].toUpperCase() : null });
const styleLabel = s => { const { p, s: q } = styleParts(s); return TLABEL[p] + (q ? TLABEL[q] : ""); };
const styleDesc = s => { const { p, s: q } = styleParts(s); return `${TNAME[p]}` + (q ? `・帶有${TNAME[q]}傾向` : ""); };

/* 風格判定：主型＝分數最高；輔型＝主型相鄰兩型中較高者，且與主型差距 ≤ gap 才成立 */
function scoreAnswers(questions, answers) {
  const n = questions.length, raw = { D: 0, I: 0, S: 0, C: 0 };
  questions.forEach((q, i) => {
    const a = answers[q.id]; if (!a) return;
    raw[q.options[a.most].type]++; raw[q.options[a.least].type]--;
  });
  const scores = {};
  TYPES.forEach(t => scores[t] = Math.round((raw[t] + n) / (2 * n) * 100));
  return { raw, scores };
}
function judgeStyle(scores, gap) {
  const order = [...TYPES].sort((a, b) => scores[b] - scores[a] || TYPES.indexOf(a) - TYPES.indexOf(b));
  const p = order[0];
  const [a1, a2] = ADJ[p];
  const sec = scores[a1] >= scores[a2] ? a1 : a2;
  const hasSec = scores[p] - scores[sec] <= gap;
  // 對應到 12 種風格代碼（Di、Si 的輔型 i 為小寫；I、IS、ID 的主型 I 為大寫）
  const raw = hasSec ? p + sec : p;
  const style = STYLES.find(x => x.toLowerCase() === raw.toLowerCase()) || p;
  return { style, primary: p, secondary: hasSec ? sec : null };
}

/* ============ 分數接近時的結果判讀（只影響結果頁的說明文字，不改變儲存的風格代碼）============
   判定順序（每題約影響 3.3 分，所以 5 分≈差 1 題、7 分≈差 2 題、10 分≈差 3 題）：
   ① 四個分數最高與最低相差 ≤ quad → 四型均衡
   ② 最高與第三高相差 ≤ triple（最低者與最高相差 > quad）→ 三高一低
   ③ 最高與第二高相差 ≤ dual → 雙型並重
   ④ 其餘 → 單一主型（沿用主型＋輔型）。越多類型並重，容許的差距越大，否則四型均衡幾乎不可能出現 */
const CLOSE_GAP = { dual: 5, triple: 7, quad: 10 };
const CIRCLE = ["D", "I", "S", "C"]; // 圓形模型順序，首尾相鄰
const findStyle = (p, s) => STYLES.find(x => x.toLowerCase() === (p + s).toLowerCase());
function analyzeScores(scores) {
  const order = [...TYPES].sort((a, b) => scores[b] - scores[a] || TYPES.indexOf(a) - TYPES.indexOf(b));
  const s = order.map(t => scores[t]);
  const kind = s[0] - s[3] <= CLOSE_GAP.quad ? "quad" : s[0] - s[2] <= CLOSE_GAP.triple ? "triple" : s[0] - s[1] <= CLOSE_GAP.dual ? "dual" : "single";
  const high = order.slice(0, { single: 1, dual: 2, triple: 3, quad: 4 }[kind]);
  return { kind, order, high, low: order.filter(t => !high.includes(t)), spread: s[0] - s[3] };
}
const dualKey = (a, b) => [a, b].sort((x, y) => CIRCLE.indexOf(x) - CIRCLE.indexOf(y)).join(""); // DI、IS、SC、DC（相鄰）／DS、IC（對角）

/* 兩個類型並重：相鄰＝兩種組合（forms 以風格代碼為鍵）；對角＝blend／reasons */
const DUAL_TEXT = {
  DI: {
    forms: {
      Di: "以結果為先，再用熱情與說服力帶動大家。目標導向、敢衝敢拍板，同時擅長把人拉進來一起前進。",
      ID: "以人與氣氛為先，再用行動力把事情推進。先靠熱情與互動凝聚大家，需要時也能果斷收斂、催動進度。"
    },
    why: "D 與 i 都落在圓形模型的上半部（步調快、主動積極），所以很容易同時具備。你可能既想要看到成果，也想要被認同、與人互動，兩種動機並存，分數自然接近。",
    tell: "當「結果」與「氣氛、人際」衝突時（例如要推進進度，卻可能得罪人），你第一個反應是保住結果（較偏 Di），還是顧及關係（較偏 iD）？",
    comm: ["可以直接切入重點，同時帶一點熱度與肯定，兩種需求你都能接住。", "給你明確目標與自由發揮的空間，你會更有動力；避免冗長、沉悶、只談細節的說明。"]
  },
  IS: {
    forms: {
      IS: "以熱情與親和力為先，再用穩定與體貼支持大家。容易成為氣氛的帶動者，也是大家信任的夥伴。",
      Si: "以穩定可靠為先，再用溫暖的互動凝聚大家。比較慢熱，但熟了之後很會照顧人、讓人安心。"
    },
    why: "i 與 S 都落在圓形模型的右半邊（重視人與關係），差別只在步調：i 外放主動，S 內斂穩定。分數接近代表你很重視關係，能同時扮演氣氛的帶動者與可靠的支持者。",
    tell: "到了新場合或陌生團體，你比較常主動破冰、帶動氣氛（較偏 iS），還是先觀察、熟了才慢慢熱絡起來（較偏 Si）？",
    comm: ["用溫暖、真誠的方式開場，你會很快放鬆；重大變動請說明原因並給你一點適應時間。", "多一些肯定與互動會讓你更投入；避免冷冰冰、只談任務的溝通。"]
  },
  SC: {
    forms: {
      SC: "以穩定、體貼為先，再用嚴謹與條理把事情做好。重視團隊和諧，做事細心、有條不紊。",
      CS: "以精準、品質為先，再用耐心與合作維持穩定。先確認做得對，再以溫和、可靠的方式與人配合。"
    },
    why: "S 與 C 都落在圓形模型的下半部（步調從容、審慎）。分數接近代表你既在乎人，也在乎事情是否做對；可靠又細心，但也可能偏向慢慢來、不輕易表態。",
    tell: "遇到意見不合時，你會先顧慮「別人的感受、維持和諧」（較偏 SC），還是先檢視「對不對、有沒有依據」（較偏 CS）？",
    comm: ["給你充足的時間與清楚的資訊，不要當場逼你做決定。", "溫和且有條理的溝通最有效：先說明原因與步驟，再請你回應。"]
  },
  DC: {
    forms: {
      DC: "以結果與速度為先，再用邏輯與標準確保品質。決策快、要求高，對自己與他人都很有標準。",
      CD: "以精準與品質為先，必要時能果斷推進。平常重視分析與依據，遇到關鍵時刻敢於拍板。"
    },
    why: "D 與 C 都落在圓形模型的左半邊（重視任務、邏輯與挑戰）。分數接近代表你要求很高：既要結果，也要做得對；容易對自己與他人都很嚴格。",
    tell: "時間很緊迫時，你會先「做出決定、之後再修正」（較偏 DC），還是「先確認到夠有把握才行動」（較偏 CD）？",
    comm: ["直接說重點與結論，並附上數據或依據，兩種需求你都會買單。", "避免模糊、空泛或情緒化的說法；請給你選項與決策空間。"]
  },
  DS: {
    blend: "這是比較少見的組合：D 與 S 在圓形模型上位置相對，一個快速主動、重結果，一個從容穩定、重關係，兩種做法的方向幾乎相反。",
    reasons: [
      "依情境切換：在工作上果斷主導（D），與親近的人相處時耐心包容（S）。",
      "依角色需求：因職責必須拍板，但個性其實偏穩定；或相反。",
      "作答時想到的情境不同：有些題想到工作、有些題想到家人或朋友，結果被「分攤」到兩邊。",
      "內在拉扯：想推進事情，又不想傷了和氣。"
    ],
    tell: "回想最近一次與人意見不同的情況：你當下是堅持立場、往前推進（D 面），還是退一步、配合對方（S 面）？這兩種反應是否固定出現在不同的場合？",
    comm: ["先確認這次你需要的是「快速做決定」還是「被傾聽與支持」，再決定怎麼溝通。", "給你明確的選項，並留足夠的時間，兩個面向都能兼顧。"]
  },
  IC: {
    blend: "這是比較少見的組合：i 外放、感性、重互動，C 內斂、理性、重精準，兩者在圓形模型上位置相對，表現方式幾乎相反。",
    reasons: [
      "依情境切換：社交場合熱絡投入（i），專業工作時嚴謹仔細（C）。",
      "依角色需求：因職務要求一板一眼，但個性其實愛互動；或相反。",
      "作答時想到的情境不同：有些題想到人際互動、有些題想到專業工作。",
      "內在拉扯：想要自由創新，又希望照規矩把事情做對。"
    ],
    tell: "回想最近一次做簡報或提案：你更在意「聽眾的反應與現場氣氛」（i 面），還是「資料正確、邏輯嚴謹」（C 面）？",
    comm: ["先確認這次的重點是「關係與創意」還是「細節與正確」，再決定溝通方式。", "準備好依據，同時保持友善的熱度，兩者都不要少。"]
  }
};

/* 三個類型並重：以「偏低的類型」為鍵（三個偏高的類型在圓形上連成一段弧，中間那個是偏低類型的對角） */
const TRIPLE_TEXT = {
  C: {
    summary: "你在「結果行動（D）」「人際熱情（i）」「合作穩定（S）」三個面向都偏高，核心落在 i：重視人，同時能推進事情，也能溫柔支持他人。細節、規則與精準度（C）是你最少刻意使用的面向。",
    why: "這個測評每題都要選出「最像」與「最不像」。三個風格的分數接近，代表它們都常被你選為「最像」；而 C 的選項（重細節、重規則、重精準）多半被選為「最不像」。所以並不是你沒有明確的風格，而是你的行為涵蓋範圍很廣，只在 C 這個面向特別少用。",
    possibilities: [
      "多面向彈性型：你能依需求在「衝刺、帶動氣氛、支持他人」之間切換，只是不太花力氣在細節與規則上。",
      "情境切換型：工作上偏 D（要成果）、社交上偏 i（愛互動）、與親近的人相處偏 S（重和諧），所以三個都高。",
      "刻意取捨型：你知道細節重要，但選擇交給別人或工具處理，而不是自己鑽研。"
    ],
    lowNote: "當情境需要嚴謹把關（例如合約、數據、流程）時，你可能覺得比較費力、容易疏漏。可以借助檢查清單，或和 C 傾向的夥伴搭檔。",
    comm: ["可以重視成果與關係，細節用書面補充即可；避免一次塞太多規則與數據。", "給你方向與自由度，你會很快行動；重要細節請約定追蹤方式，以免被忽略。"]
  },
  S: {
    summary: "你在「精準品質（C）」「結果行動（D）」「熱情互動（i）」三個面向都偏高，核心落在 D：要求高、動作快，也能影響他人。穩定、耐心與配合（S）是你最少使用的面向。",
    why: "這個測評每題都要選出「最像」與「最不像」。三個風格的分數接近，代表它們都常被你選為「最像」；而 S 的選項（耐心、配合、維持現狀）多半被選為「最不像」。你的行為涵蓋範圍很廣，只在 S 這個面向特別少用。",
    possibilities: [
      "高要求的行動派：你重視品質與結果，也擅長帶動他人，但不太習慣等待、慢慢磨合。",
      "情境切換型：專業上求精準（C）、行動上求速度（D）、人際上求熱絡（i），三種都被用到，唯獨「慢下來配合」較少。",
      "步調偏快的取捨：你習慣主導節奏，較少機會或意願去扮演「配合者、支持者」。"
    ],
    lowNote: "在需要長期耐心陪伴、配合他人步調、面對變動的情境，你可能容易顯得急躁或讓人有壓力。可以練習放慢，多問一句「你需要多少時間？」。",
    comm: ["可以直接、有依據、有互動；你最不耐煩的是拖延與模糊。", "若要請你配合慢節奏的事，請先說明理由與價值，你比較能接受。"]
  },
  I: {
    summary: "你在「穩定合作（S）」「精準嚴謹（C）」「結果行動（D）」三個面向都偏高，核心落在 C：內斂、重品質，能穩定也能推進。外放表達與社交熱絡（i）是你最少使用的面向。",
    why: "這個測評每題都要選出「最像」與「最不像」。三個風格的分數接近，代表它們都常被你選為「最像」；而 i 的選項（熱情外放、愛社交、愛表達）多半被選為「最不像」。你的行為涵蓋範圍很廣，只在 i 這個面向特別少用。",
    possibilities: [
      "內斂的實幹型：你靠專業、可靠與結果說話，不太需要熱絡的互動。",
      "情境切換型：專業工作求精準（C）、與人相處求穩定（S）、需要時能果斷（D），但不特別在社交上花力氣。",
      "刻意取捨型：你不喜歡自我推銷或場面話，因此選擇低調。"
    ],
    lowNote: "在需要公開表達、說服群眾、建立人脈或帶動氣氛的情境，你可能比較不自在，也容易被低估。可以練習主動分享自己的成果與想法。",
    comm: ["可以重視事實、條理與結果，不必過度熱絡；你不喜歡浮誇的鋪陳。", "給你時間準備與資料，你的貢獻會更精準有力。"]
  },
  D: {
    summary: "你在「熱情互動（i）」「穩定合作（S）」「精準嚴謹（C）」三個面向都偏高，核心落在 S：重視人與關係，也重視把事情做對。強勢主導、快速決斷與爭取主導權（D）是你最少使用的面向。",
    why: "這個測評每題都要選出「最像」與「最不像」。三個風格的分數接近，代表它們都常被你選為「最像」；而 D 的選項（強勢、直接、爭取主導）多半被選為「最不像」。你的行為涵蓋範圍很廣，只在 D 這個面向特別少用。",
    possibilities: [
      "溫和的合作型：你重視和諧、品質與人際，不需要靠強勢取得影響力。",
      "情境切換型：社交上熱絡（i）、相處上體貼（S）、工作上嚴謹（C），但在「要不要拍板、要不要爭取」時較少主動。",
      "刻意取捨型：你不想起衝突或被視為強勢，因此傾向讓別人先決定。"
    ],
    lowNote: "在需要明確表態、拒絕他人、爭取資源或快速決斷的情境，你可能會猶豫或拖延。可以練習「先說結論」，並事先想好自己的底線。",
    comm: ["可以溫和、有條理、有溫度；不要當場逼你做決定。", "你可能不會主動說「不」，請主動詢問你的真實想法與顧慮。"]
  }
};

/* 四個類型都接近：均衡型 */
const QUAD_TEXT = {
  possibilities: [
    "真正的彈性型：你能依情境靈活運用四種風格，沒有明顯的「慣性反應」。這在經常需要扮演多種角色的人身上很常見，例如主管、專案經理、跨部門窗口。",
    "情境不一致：作答時有時想到工作、有時想到家人或朋友，不同場合的你表現不同，結果被「平均」掉了。",
    "想法與行為有落差：有些題是依「我希望自己怎麼做」而不是「我實際會怎麼做」作答，答案互相抵銷。",
    "作答時比較猶豫：每題都覺得四個選項「都有一點像」，所以沒有明顯的傾向。"
  ],
  tips: [
    "重新測驗時，請固定想著同一種情境（例如「平常工作中的我」），並依第一直覺作答。",
    "請 2–3 位熟悉你的人，用「識別他人」幫你觀察，對照他們眼中的你。",
    "留意你在壓力或疲累時會自然走向哪一種風格，那通常更接近你的慣性。"
  ],
  comm: ["你的彈性最大。先確認這次情境需要「結果、人際、穩定、還是品質」，再選擇切入方式。"]
};

/* ============ 預設建議內容（後台可覆寫）============ */
const PROFILE = {
  D: { short: "果斷、直接、重視結果", want: "掌控局面、快速看到成果、迎接挑戰", stress: "被拖延、被質疑能力、失去掌控",
    comm: ["直接講結論與重點，先說「要做什麼、預期成果」", "給予選擇與自主空間，而不是逐步指示", "用事實與效率說服，避免冗長鋪陳與情緒訴求", "保持自信與眼神接觸，敢於表達不同意見"],
    avoid: ["囉嗦、模糊、繞圈子", "過度閒聊或情緒化表達", "在對方面前顯得猶豫、沒有準備"],
    strength: "決斷力與行動力", blind: "可能太快下結論、忽略他人感受與細節",
    ask: "直接說出需求與期限，並提供 1–2 個選項讓對方決定：「我需要您在○日前決定○○，這樣可以達成○○成果。」" },
  I: { short: "熱情、樂觀、擅長影響他人", want: "被認可、有趣、自由表達、與人連結", stress: "被忽略、被批評、過於嚴格的規範",
    comm: ["先建立關係，友善熱情地開場", "給對方發表想法的空間，並表達欣賞與肯定", "用故事、願景與正向語氣描述，而非過多細節", "把重要細節用書面補充或約定追蹤"],
    avoid: ["冷冰冰、只談數字", "當眾批評或忽視其貢獻", "要求長時間獨立處理繁瑣細節"],
    strength: "感染力與人脈連結", blind: "可能承諾過多、細節與追蹤不足",
    ask: "先肯定、拉近距離，再用願景說明價值：「這件事做成會很有影響力，也需要您的支持。」並約定具體的下一步。" },
  S: { short: "耐心、可靠、重視合作", want: "穩定、和諧、被支持、有充足的準備時間", stress: "突發變動、衝突、被催促",
    comm: ["以溫和、真誠的方式開場，給予安全感", "說明變動的原因與影響，給予足夠的適應時間", "主動詢問想法，耐心等待對方表達", "肯定其付出與長期貢獻"],
    avoid: ["突然大幅變動或施壓催促", "強勢逼迫對方立刻表態", "忽視他們的感受"],
    strength: "耐心傾聽與穩定支持", blind: "可能不敢表達異議、抗拒變動",
    ask: "給予安全感與時間：「我知道這需要調整，我會陪你一起完成，我們可以分階段進行。」並說明對團隊的好處。" },
  C: { short: "嚴謹、精確、重視品質", want: "正確性、專業品質、充足資訊與明確標準", stress: "被批評出錯、資訊不足、被迫倉促決定",
    comm: ["提供事實、數據與清楚的邏輯依據", "給予充足時間思考，避免當場逼迫決定", "以書面、條列方式溝通，重點明確", "尊重其專業，用具體例子而非籠統形容"],
    avoid: ["情緒化、模糊、缺乏依據的說法", "逼迫倉促決定", "忽視細節與品質標準"],
    strength: "分析力與品質把關", blind: "可能過度追求完美、批判性強",
    ask: "準備好依據：「根據○○資料，我的建議是○○，風險與因應如下。」並給對方時間檢視後再回覆。" }
};
const PAIR = {
  DD: ["兩位都重效率、敢表態，容易正面碰撞、爭奪主導。", "善用你的果斷，直接把目標與期限講清楚，效率會很高。", "先對齊「共同要達成的成果」，再分工各自掌控的範圍，避免爭誰說了算。"],
  DI: ["對方熱情外向，你偏重結果，可能覺得對方不夠聚焦；對方則可能覺得你太嚴肅。", "善用你的果斷幫對話收斂，同時刻意給對方一點表達與被肯定的空間。", "用「有趣又有成果」的方式推進：短時間的分享＋明確的行動事項。"],
  DS: ["你步調快、對方偏穩，容易讓對方覺得被催促，你則覺得對方太慢。", "善用你的行動力給出清楚方向，同時放慢節奏、主動關心對方的感受。", "約定合理的時程與進度節點：你看得到進度，對方也有足夠的準備時間。"],
  DC: ["你們都重任務與邏輯，但你求快、對方求準，容易因速度與細節產生摩擦。", "善用你的決斷力，在對方提供的資料基礎上快速做決定並負責。", "約定「夠用就行」的資訊門檻與決策期限，讓速度與品質取得平衡。"],
  ID: ["你熱情愛表達，對方直接重結果，可能覺得你話多、缺乏重點。", "善用你的感染力與說服力，但先講結論與價值，再補充故事。", "用簡短、聚焦成果的方式呈現熱情，讓對方看到你的行動力與可靠。"],
  II: ["兩人都熱情愛聊，氣氛很好，但容易離題、忽略執行與細節。", "善用你的創意與感染力共同發想，並刻意留意時間與行動項目。", "每次交流結束前用一句話確認「誰、做什麼、何時」。"],
  IS: ["你外向熱絡、對方溫和穩重，可能讓對方感到壓力或跟不上你的節奏。", "善用你的親和力建立信任，並放慢節奏，給對方安靜思考與回應的空間。", "用一對一、輕鬆溫暖的方式互動，讓對方參與決定過程。"],
  IC: ["你重感覺與人際、對方重邏輯與正確，可能覺得你不夠嚴謹，你則覺得對方冷淡。", "善用你的熱情與創意，但備妥資料與依據，避免只靠感覺說服。", "把創意轉成有依據的方案：你提供願景，對方協助檢核可行性。"],
  SD: ["對方強勢快速、你偏穩重配合，容易覺得被壓迫而不敢表達。", "善用你的穩定與可靠，用明確、簡潔的方式表達你的觀點與需求。", "事先確認優先順序與期限，並清楚說出你需要的資源或時間。"],
  SI: ["對方熱情多話、你溫和穩重，相處輕鬆，但你可能一直配合對方而累積壓力。", "善用你的傾聽與支持，同時適度說出自己的想法與界線。", "讓對方多表達，你負責把承諾落實與追蹤細節，形成互補。"],
  SS: ["兩人都溫和、重和諧，相處舒服，但可能都避免衝突、遲遲不做決定。", "善用你的耐心與支持，主動提出想法，並約定決策時點。", "指定一人主導推進，避免因為互相禮讓而拖延。"],
  SC: ["兩人都偏謹慎穩健，合作踏實，但可能過度保守、面對變動反應較慢。", "善用你的穩定與體貼，關心對方的同時，鼓勵嘗試小幅調整。", "用循序漸進的方式試行新做法，並保留檢視與調整的空間。"],
  CD: ["對方直接快速、你重視細節與正確，可能覺得被催促、被要求太快決定。", "善用你的分析力，事先整理精簡的重點與數據，直接提出建議與風險。", "約定決策所需的最低資訊，先給對方結論與建議，再提供細節備查。"],
  CI: ["對方熱情跳躍、重感覺，你重邏輯與細節，可能覺得對方不夠嚴謹。", "善用你的精準與條理，把對方的創意轉化為可行的步驟與細節。", "肯定對方的想法，再用提問方式協助釐清可行性，避免直接否定。"],
  CS: ["對方溫和穩重、你嚴謹謹慎，相處穩定，但可能過於保守或壓抑真實想法。", "善用你的專業與細心，同時用溫和的方式表達意見與關心。", "約定清楚的流程與角色，讓雙方都有安全感與時間準備。"],
  CC: ["兩人都重細節與正確，合作嚴謹，但可能過度分析、彼此挑剔。", "善用你的分析與品質意識，並主動表達肯定，減少過度批判。", "先約定品質標準與決策截止時間，避免無止盡地修正。"]
};

/* 四型基本應對之道（後台 key: type:D） */
function defaultType(t) {
  const P = PROFILE[t];
  return {
    summary: `${TLABEL[t]} ${TNAME[t]}：${P.short}。`,
    want: P.want, stress: P.stress,
    dos: P.comm.slice(), donts: P.avoid.slice(),
    tip: `想讓${TLABEL[t]}型的人買單：${P.ask}`
  };
}
/* 關係方向（風格應對神器用）：平行沿用原本無後綴的 key，向下相容既有 144 組自訂內容 */
const DIRECTIONS = [
  { id: "peer", label: "平行單位", hint: "同儕或跨部門" },
  { id: "down", label: "上對下", hint: "我是主管，對方是部屬" },
  { id: "up", label: "下對上", hint: "我是部屬，對方是主管" }
];
/* 上對下：key＝我(主管)+對方(部屬)的主型，各給 [互動張力, 善用優勢的具體做法, 怎麼讓部屬買單] */
const PAIR_DOWN = {
  DD: ["你和部屬都要效率與主導權，管得太細他會覺得不被信任，容易正面頂撞。", "把目標與底線講清楚後就放手，給他足夠的決策空間，D型部屬要的是舞台不是監督。", "用「挑戰」說服最有效：把任務講成值得拿下的目標，而不是交辦事項，他會自動衝。"],
  DI: ["你重結果、步調快，i型部屬重視被看見與互動，只下指令不給肯定，他會漸漸提不起勁。", "用你的決斷力定方向，同時刻意留時間讓他發表想法、公開肯定他的貢獻。", "簡短說明「為什麼這麼做、做成有什麼意義」，再給他發揮空間，比單純交辦更讓他投入。"],
  DS: ["你步調快、要直接的回應，S型部屬需要時間消化與安全感，太急會讓他不敢說真話。", "用你的行動力給出清楚方向，同時放慢詢問的節奏，主動問「你覺得呢」。", "給明確的期限與步驟，先肯定他一向的穩定可靠，他會配合，但要感覺被尊重而非被催促。"],
  DC: ["你要速度，C型部屬要精準，一直催促決定，他可能因為怕出錯而更謹慎、顯得拖延。", "設定清楚的時限與「夠用就好」的標準，讓他在範圍內發揮專業，而非等他做到完美。", "說明「最壞的風險是什麼、可接受的誤差多少」，他確認過風險後會更快跟上你的節奏。"],
  ID: ["你喜歡先聊再做，D型部屬只想知道結果跟期限，太多鋪陳他會覺得沒效率、沒方向。", "開口先講清楚目標跟截止日，再用願景補充動機；用熱情激勵士氣，但順序要對。", "給明確的成果指標跟自主空間，少用情感訴求、多給挑戰與授權，他會自己衝出成績。"],
  II: ["你和部屬都熱情愛聊，氣氛融洽，但容易只有共識沒有行動，進度追蹤常被忽略。", "善用共同的感染力一起發想，同時你要主動當「收尾的人」，每次談完訂出行動項目與期限。", "熱情鼓勵加上具體里程碑一起說，例如「這個月做到這樣，我們就會很有成就感」。"],
  IS: ["你表達直接又有感染力，S型部屬習慣安靜觀察，容易在你開口前就選擇不說、默默照做。", "用親和力建立信任感，同時放慢節奏、主動一對一詢問他的想法，給安全的表達空間。", "私下溫和地問「你真正的想法是什麼」，並肯定他一直以來的穩定付出，他才會說真心話。"],
  IC: ["你喜歡先有願景再邊做邊調，C型部屬需要清楚規格與邏輯，太籠統的指示會讓他卡住。", "用你的創意提出方向，把細節確認與規劃交給他負責，讓他把想法落地成可執行步驟。", "提供具體依據或範例、而不只是問「你覺得呢」，他確認規格合理後會比你想像的更快做好。"],
  SD: ["你習慣穩紮穩打、照顧大家感受，D型部屬要明快的決定，太多猶豫會讓他不耐、甚至越級行動。", "善用你的耐心建立信任，同時練習更快給出明確的決定和期限，讓他感受到你也能帶節奏。", "直接告訴他「你的決定是什麼、要他做什麼」，少用委婉徵詢的語氣，他反而會更尊重你。"],
  SI: ["你習慣安靜支持、不太張揚，i型部屬需要熱度與被看見的感覺，太少互動會讓他失去動力。", "用你的傾聽與穩定讓他安心，同時主動多給公開的肯定與一些表現舞台，滿足他被認可的需求。", "用輕鬆、帶點熱度的方式交辦，並明確說出「這件事對團隊有多重要」，他會更有衝勁。"],
  SS: ["你們都溫和重和諧，相處舒服，但可能都不想當那個「逼進度」的人，事情容易一拖再拖。", "善用彼此的信任鼓勵他，同時你要主動扮演推進的角色，溫和但明確地訂出時間點與檢核方式。", "用支持的語氣加上具體期限，例如「我相信你做得到，我們約定這週五前完成」。"],
  SC: ["你習慣用感受和關係帶人，C型部屬需要清楚標準和邏輯依據，太模糊的指示會讓他反覆確認、沒安全感。", "用你的體貼建立信任，同時把要求和標準講得更具體有條理，讓他知道「怎樣算做對」。", "先肯定他的專業，再用數據或明確標準說明你的期待，他確認方向正確後會比誰都可靠。"],
  CD: ["你重視正確與流程，D型部屬要速度與結果，等你確認完所有細節，他可能已經想自己先衝了。", "善用你的分析力先把風險與底線講清楚，然後放手讓他用自己的方式快速執行，別事事要求先匯報。", "直接告訴他「目標跟不能碰的紅線是什麼」，剩下交給他決定怎麼做，他要的是信任不是流程。"],
  CI: ["你重視精準與邏輯，i型部屬重視感覺與被肯定，你覺得理所當然的「就事論事」，對他可能像在挑剔。", "善用你的嚴謹把關品質，同時記得先肯定他的努力和創意，再提出需要修正的地方，順序很重要。", "用具體標準說明「哪裡需要調整、為什麼」，但開場先給一點溫度和肯定，他才聽得進去。"],
  CS: ["你習慣用標準和邏輯溝通，S型部屬習慣配合、不太主動反映困難，你以為沒問題，他可能在默默硬撐。", "善用你的專業把方向定清楚，同時主動關心他的狀況，明確地問「這樣的量你吃得消嗎」。", "把要求拆成清楚步驟、給足夠時間，並肯定他一直以來的穩定，他會比你想像中更願意扛起責任。"],
  CC: ["你們都重視精準與邏輯，討論會很扎實，但也容易陷入反覆確認、彼此挑剔細節，遲遲無法定案。", "善用共同的專業互相把關品質，同時你要主動設定「討論到此為止、該決定了」的時間點。", "明確訂出品質標準與決策期限，並肯定他的嚴謹，他在清楚的規則下會比誰都讓人放心。"]
};
/* 下對上：key＝我(部屬)+對方(主管)的主型，各給 [互動張力, 善用優勢的具體做法, 怎麼讓主管買單] */
const PAIR_UP = {
  DD: ["你和主管都直接果斷，想法不同時容易正面衝突，但把重點講清楚，他反而會尊重有主見的人。", "直接提出你的判斷和建議方案，不要拐彎抹角，D型主管最怕部屬沒有想法。", "先講結論、再講理由，清楚說明「需要他決定或授權的是什麼」，這種直接最對他的胃口。"],
  ID: ["你習慣先聊再切入重點，D型主管只想先知道結果，開場拖太久會讓他失去耐性、覺得你沒重點。", "用親和力建立關係，但報告時先講結論和數字，再補充你的想法和熱情，順序對了才有效。", "開口先說「這樣做能達成什麼目標、要花多少時間」，再補充細節，而不是先閒聊。"],
  SD: ["D型主管步調快、說話直接，你習慣多想一下再回應，不主動跟上節奏容易顯得被動。", "善用你的穩定和可靠贏得信任，同時練習更快、更明確地表達立場，不要只是默默配合。", "需要時間就直接說「我需要到幾號才能給答覆」，他尊重清楚的界線多過模糊的配合。"],
  CD: ["你重視把事情做對、做完整，D型主管重視速度，每次都想確認到完美才回報，他會覺得你在拖。", "善用你的嚴謹把關風險，但先給「重點結論＋關鍵風險」的精簡版，細節備查就好。", "說明「這個決定要花多少時間、風險是什麼」，給他一個可以馬上拍板的簡化版本。"],
  DI: ["你習慣直接講重點，i型主管重視互動和被肯定，每次只回報結果、不給任何回應，他會覺得難溝通。", "善用你的效率把事情做好，同時花一點時間回應他的熱情、給一點肯定和互動，關係會順很多。", "講結果之前先肯定他的想法或這件事的意義，他會更願意支持你接下來要的資源或決定。"],
  II: ["你和主管都健談、容易聊開，關係通常很好，但也容易只有共識沒有具體下一步，事情不了了之。", "善用默契和熱情爭取資源與支持，同時主動把「結論跟行動項目」講清楚，不要全靠他記得。", "用熱情加上具體提案說服他，例如「這樣做大家都會很有感，而且下週就能看到成果」。"],
  SI: ["i型主管喜歡互動和熱度，你習慣安靜做好份內的事，都不主動表達容易被忽略或誤會沒想法。", "善用你的穩定讓他放心交辦任務，同時練習主動分享你的進度和想法，不要等他來問。", "用稍微外顯一點的方式讓他知道你的努力和成果，沉默容易被誤解成沒在做事。"],
  CI: ["i型主管重視感覺和氛圍，你重視精準和邏輯，直接指出問題或風險，容易讓他覺得你在潑冷水。", "善用你的嚴謹把關細節，表達疑慮前先肯定他的想法和方向，再提出具體的修正建議。", "用「這樣做會更好」取代「這樣不對」，他需要先感覺被支持，才聽得進去你的專業意見。"],
  DS: ["你習慣直接要答案、要行動，S型主管需要時間考慮、重視大家的感受，太強勢會讓他感到壓力。", "善用你的行動力提出清楚的建議和時間表，同時放慢語氣、給他消化和討論的空間。", "先說明「這樣做對大家都好」，再提出你的建議，他在感覺安全、沒被逼迫時會更願意支持你。"],
  IS: ["你熱情外向、話多，S型主管習慣安靜傾聽、不太主動打斷，你可能不知不覺就主導了對話。", "善用你的感染力帶動氣氛，同時記得放慢節奏、主動留空檔讓他回應，確認他真正的想法。", "講完想法後具體地問「你覺得呢」並安靜等他回答，他需要空間才會說出真正的意見。"],
  SS: ["你和主管都溫和、重視和諧，相處舒服，但也容易都不想當提出問題的人，小狀況容易被放著。", "善用彼此的信任，覺得不對勁時溫和但明確地主動提出來，不用等他先開口。", "用「我有一個想法，想跟你確認一下」這種溫和但明確的開場，他會認真回應。"],
  CS: ["S型主管重視關係和穩定，你重視邏輯和精準，太直接指出流程或決策的問題，容易讓他感到被針對。", "善用你的分析力提供扎實的建議，但提出疑慮前先表達理解和肯定，讓他感覺你是在幫忙。", "用「我整理了一些資料，想請你參考」取代直接糾正，他在感覺被尊重時會更願意採納。"],
  DC: ["你想要快速拍板、往前推進，C型主管需要足夠資訊和邏輯才安心決定，太急會讓他更謹慎、更慢。", "善用你的行動力先把事情推進到一定程度，同時主動補齊他在意的細節和依據，減少來回。", "附上明確的資料和風險評估，證明「這個決定有把握」，他確認依據後批准速度會比你想像快。"],
  IC: ["C型主管重視精準和依據，你習慣用感覺和熱情表達，報告缺乏具體數據，容易讓他覺得不夠嚴謹。", "善用你的創意提出想法，同時報告前先準備好具體的數字或範例，讓熱情有扎實的內容支撐。", "先條列重點、附上依據，再分享你的想法和熱情，他看到準備充分會更願意相信你的判斷。"],
  SC: ["C型主管重視標準和細節，你習慣配合、不太主動提出困難，久了容易默默累積壓力卻不說。", "善用你的細心把事情做到位，標準不清楚或負荷太重時主動提出來討論，而不是自己硬撐。", "具體說明「目前卡在哪裡、需要什麼協助」，清楚的描述比委婉的暗示對他更有效。"],
  CC: ["你和主管都重視精準和邏輯，討論會很扎實，但也容易陷入反覆確認、要求完美，遲遲沒有定案。", "善用共同的專業把分析做扎實，同時主動提出「這個版本已經足夠，建議這樣定案」，幫忙收斂。", "附上完整的依據和比較，並清楚標示你的建議方案，他在資訊充足、邏輯清楚時會很快決定。"]
};
/* 上對下：key＝我(主管)+對方(部屬)的主型，「找到雙方都能接受的共識」客製版 */
const GROUND_DOWN = {
  DD: "與其爭論誰的方法對，不如一起訂出「這次用誰的方式、下次換誰主導」的規則，兩個D型都需要感覺自己有掌控權。",
  DI: "把成果分成「主管要的數字」和「部屬想要的舞台」分開談：達標的同時，也給他對外分享成果的機會。",
  DS: "約定一個「你盯進度、他抓細節」的分工，讓他在穩定的框架裡有自己能掌控的節奏，雙方都安心。",
  DC: "先定「必須達成的目標」，再讓他決定「用什麼方法、什麼標準」去做，速度和品質各退一步。",
  ID: "把「你重視的氣氛和認同」與「他重視的效率和成果」放在同一個目標裡：例如公開表揚達標的具體數字。",
  II: "找一個你們都負責的角色分工：你主持氣氛、對外溝通，另外指定一個人專門盯進度和截止日。",
  IS: "約定「你來提案、他來把關可行性」的合作模式，讓他有時間消化，也讓你保有主導的熱度。",
  IC: "你提供方向和創意，讓他負責把關細節和風險，彼此在各自擅長的部分有決定權。",
  SD: "約定「重大方向你裁示、執行細節部屬決定」的界線，讓他有可以衝的空間，你也不用事事妥協。",
  SI: "一起規劃一個能讓他發揮、又不失焦的舞台，例如由他負責對外展示成果，你負責把關內容。",
  SS: "明訂「誰是這件事最後拍板的人」，避免兩人都太客氣、互相禮讓而遲遲沒有結論。",
  SC: "先一起確認「做到什麼程度算完成」的具體標準，再各自按自己的步調執行，減少反覆確認的來回。",
  CD: "把決策拆成「你定的風險底線」和「他負責的執行速度」兩塊，讓他在底線內自由發揮。",
  CI: "先一起討論出一個「有邏輯又有溫度」的版本：你把關事實，他負責讓這個方案講起來更有說服力。",
  CS: "明確約定檢核的頻率和方式，讓他知道「什麼時候該回報、回報到什麼程度」，雙方都有安全感。",
  CC: "一起訂出「這個版本已經足夠」的具體判斷標準，避免兩個人都想做到完美而沒完沒了。"
};
/* 下對上：key＝我(部屬)+對方(主管)的主型，「找到雙方都能接受的共識」客製版 */
const GROUND_UP = {
  DD: "與其堅持己見，不如明確提出「我建議這樣做，但最終由你決定」，讓他保有拍板權，你也表達了立場。",
  ID: "把你的想法包成一個「附帶成果預期的提案」，讓他看到具體效益，而不是只感受到你的熱情。",
  SD: "主動提出一個你能負責、又符合他要求速度的方案，讓他看到你不只是配合、也有自己的判斷。",
  CD: "給他一個附風險評估的簡化版建議，讓他能快速拍板，同時你保留了你重視的嚴謹。",
  DI: "在你的結論裡加一句肯定他或團隊的話，讓他感覺到被在乎，也達到你想要的效率溝通。",
  II: "把共識整理成一句簡短的行動宣言，讓你們熱絡的討論真的能收斂成下一步要做的事。",
  SI: "主動安排一個固定的分享時間，讓他感受到你的參與感，你也不用一直被動等他來問。",
  CI: "先肯定他的方向，再附上你整理的資料當作「加分的細節」，讓熱情和嚴謹可以並存。",
  DS: "提出一個有明確時間表、但保留他可以調整空間的方案，讓他感覺被尊重、不是被逼迫。",
  IS: "放慢你說話的速度，主動留時間讓他回應，確認他真正同意後再往下推進，而不是你一個人講完就算數。",
  SS: "你們都重和諧，可以用「我們先試一週，不行再調整」這種低風險的方式取得共識，雙方都有安全感。",
  CS: "用「我提供分析，你做最後決定」的方式合作，讓他感覺被支持，而不是被要求照做。",
  DC: "給他一個附具體數據的精簡版建議，讓他能用邏輯判斷，而不用等你把全部細節講完。",
  IC: "把你的想法用條列、有依據的方式呈現，讓他看到你的熱情背後也有扎實的準備。",
  SC: "主動依照他重視的標準先把你負責的部分整理清楚，讓他感覺流程是在掌控之中。",
  CC: "一起列出「目前已經足夠、不需要再深究」的判斷清單，避免兩人都想追求完美而卡住決策。"
};
/* 上對下：key＝我(主管)+對方(部屬)的主型，「避免踩雷」客製版（3條） */
const AVOID_DOWN = {
  DD: ["不要事事插手細節，會讓他覺得不被信任", "不要用「因為我是主管」壓他，他更吃「誰的方案更好」", "不要在他面前猶豫不決，會讓他對你失去信心"],
  DI: ["不要只看結果不給肯定，他會覺得努力被忽視", "不要在大家面前直接否定他的點子，私下給建議比較有效", "不要用冷冰冰、純數字的方式交辦，他需要一點熱度"],
  DS: ["不要臨時變更方向又要求立刻執行，他需要時間調整", "不要在會議上逼他當場表態，他需要先消化", "不要忽略他長期的穩定付出，只看最新的結果"],
  DC: ["不要催他跳過該有的檢查步驟，他會因此更不安", "不要用「差不多就好」打發他對品質的堅持", "不要在資訊不足的狀態下逼他做決定"],
  ID: ["不要花太多時間閒聊才進入正題，他會失去耐性", "不要只給願景沒有具體的目標和期限", "不要在他已經有結論時還一直想重新討論"],
  II: ["不要只顧著氣氛熱絡卻沒訂出具體的行動項目", "不要兩人都避開需要嚴肅處理的進度落後問題", "不要忘記定期追蹤承諾過的事有沒有做到"],
  IS: ["不要用強勢熱情的語氣逼他立刻回應", "不要公開點名要求他表態，他更適合私下溝通", "不要忽略他安靜背後可能藏著還沒說出口的疑慮"],
  IC: ["不要只給籠統的方向卻沒有具體的規格依據", "不要對他指出的風險或問題表現不耐煩", "不要臨時改變決定卻沒說明原因，他需要邏輯支撐"],
  SD: ["不要用委婉、模糊的方式交辦，他會覺得沒有方向", "不要猶豫太久才做決定，他的耐心有限", "不要因為怕衝突而不糾正他過於強勢的行為"],
  SI: ["不要太少互動和肯定，他會覺得被冷落", "不要讓他長期沒有表現或發聲的機會", "不要用過於安靜含蓄的方式回應他的熱情"],
  SS: ["不要兩人都迴避該做的決定，進度會停滯", "不要因為顧慮和諧而不指出真正的問題", "不要忘記定期檢核進度，只靠彼此信任不夠"],
  SC: ["不要用模糊的標準或口頭交代，他需要明確依據", "不要因為心軟而放寬不該放寬的品質要求", "不要忽略他反覆確認背後其實是想把事情做對"],
  CD: ["不要要求他等所有細節都確認完才能行動", "不要用過多流程綁住他，他需要行動的空間", "不要在他已經準備好執行時還反覆修改方向"],
  CI: ["不要一開口就先指出問題，先肯定再糾正", "不要用太生硬、沒有溫度的方式給回饋", "不要忽視他的創意，只用邏輯全面否定"],
  CS: ["不要只給標準不給足夠完成的時間", "不要忽略他默默配合背後可能已經負荷過重", "不要用過於嚴苛的語氣指出他的疏漏"],
  CC: ["不要兩人都陷入反覆修改、遲遲不定案", "不要用過於挑剔的方式檢視他的成果", "不要忘記在夠好的時候該放手讓他執行"]
};
/* 下對上：key＝我(部屬)+對方(主管)的主型，「避免踩雷」客製版（3條） */
const AVOID_UP = {
  DD: ["不要只質疑他的決定方式，卻不提出替代方案", "不要用強硬的語氣頂撞，會變成意氣之爭", "不要在還沒想清楚替代方案前就直接反對"],
  ID: ["不要用太長的鋪陳才講到重點，他會失去耐性", "不要只靠感覺或熱情說服他，要有具體的依據", "不要忽略他已經下的結論還一直想多聊"],
  SD: ["不要因為怕衝突而完全不表達自己的想法", "不要等他主動來問，應該主動回報進度", "不要用模糊的方式回應，他需要明確的答案"],
  CD: ["不要堅持把每個細節都報告完才給結論", "不要用過於保守、猶豫的語氣提出建議", "不要在他要你快速決定時還一直要求更多時間"],
  DI: ["不要只給結論不給任何情感上的回應", "不要在他分享想法時顯得不耐煩或敷衍", "不要忽略跟他維繫關係，只專注在任務本身"],
  II: ["不要只顧著聊得開心卻沒收斂出具體的下一步", "不要忘記追蹤彼此口頭答應過的事", "不要用情緒化的方式處理意見不合"],
  SI: ["不要太安靜被動，他需要你主動表達和分享", "不要把成果悶著不說，適度讓他看見你的努力", "不要誤以為沉默配合就是最好的支持方式"],
  CI: ["不要太直接指出問題，容易讓他覺得被潑冷水", "不要只給數據不給一點溫度和肯定", "不要用過於嚴肅的語氣回應他的熱情提案"],
  DS: ["不要用強勢、急迫的態度逼他立刻決定", "不要忽略他需要時間消化變動", "不要用「這很簡單」打發他謹慎的考量"],
  IS: ["不要一直主導對話，沒有留空間讓他回應", "不要用太快的節奏推進，讓他來不及消化", "不要誤把他的安靜當成沒意見或默許"],
  SS: ["不要兩人都不想當提出問題的人，小事拖成大事", "不要用過於委婉、模糊的方式表達需求", "不要忘記主動確認彼此對進度的認知是否一致"],
  CS: ["不要用太直接、沒有鋪陳的方式指出流程的問題", "不要讓他覺得你在挑剔而不是在幫忙", "不要忽略他需要時間接受你建議的改變"],
  DC: ["不要跳過他在意的細節，直接要求快速拍板", "不要用「差不多就好」回應他對精準度的要求", "不要在資訊不足時催促他立刻做決定"],
  IC: ["不要只憑感覺和熱情報告，缺乏具體依據", "不要忽略他指出的風險，覺得他想太多", "不要用籠統的說法回應他想要的明確數字"],
  SC: ["不要因為不想造成困擾而隱瞞真實的進度或困難", "不要用模糊的回應敷衍他想要的具體標準", "不要默默硬撐超出負荷的工作量不說"],
  CC: ["不要兩人都陷入反覆確認、遲遲無法定案", "不要忽略在資訊已經足夠時該提出具體建議", "不要用過度保守的方式迴避表達自己的判斷"]
};
/* 依「對方的風格」額外補充一條溝通眉角（上對下看部屬類型／下對上看主管類型） */
const ADAPT_DOWN = {
  D: "交辦時給他清楚的目標和期限，然後放手讓他決定怎麼做，不需要時時確認進度。",
  I: "交辦工作時記得多給他公開肯定和表現的機會，單純的「謝謝」比制式的回饋更有感。",
  S: "給他足夠的準備時間，變動盡量提前告知，讓他有心理準備而不是臨時被通知。",
  C: "把要求的標準和格式講清楚，並讓他知道可以參考的依據，減少他來回確認的次數。"
};
const ADAPT_UP = {
  D: "報告時先講結論和數字，需要他決定的事項列清楚，他沒空聽你鋪陳過程。",
  I: "多花一點時間互動、回應他的想法，純粹的工作彙報對他來說可能顯得生硬。",
  S: "重大的變動或壞消息提早一點讓他知道，給他一些消化和準備的時間。",
  C: "報告附上依據和數據，讓他知道你的判斷是有邏輯根據的，而不只是直覺。"
};
/* 12×12×3 組合建議（後台 key: combo:我的風格>對方風格，上對下/下對上加 :down / :up 後綴）。
   12 種風格各自的內容與 144 組專屬分析在 js/adapt-data.js；這裡再加上依關係方向（主型對主型）的提醒 */
function defaultCombo(my, other, direction = "peer") {
  const a = styleParts(my), b = styleParts(other), A = S12[my], B = S12[other], k = a.p + b.p;
  const pick = (peer, down, up) => direction === "down" ? down : direction === "up" ? up : peer;
  const [summary, baseWhy, baseMove] = P12[my][other].split("|");
  const own = (((P12_DIR[direction] || {})[my] || {})[other] || "").split("|"), move = own[own.length - 1] || baseMove; // 這個關係方向專屬的寫法
  const dirRow = pick(PAIR, PAIR_DOWN, PAIR_UP)[k], avoidRow = pick(null, AVOID_DOWN, AVOID_UP);
  return {
    summary, move,
    insight: own.length > 1 ? own[0] : direction === "peer" ? baseWhy : baseWhy + "\n" + dirRow[0],
    nuance: B.nuance,
    sayRaw: SAY_RAW[my][direction], sayGood: SAY_GOOD[other][direction],
    adapt: [...B.adapt, ...(direction === "peer" ? [] : [pick(null, ADAPT_DOWN, ADAPT_UP)[b.p]])],
    avoid: [...B.avoid, ...(avoidRow ? avoidRow[k].slice(0, 2) : []), `留意你自己的盲點：${A.blind}`],
    leverage: [A.strength, dirRow[1]],
    ground: [direction === "peer" ? PAIR[k][2] : pick(null, GROUND_DOWN, GROUND_UP)[k]],
    ask: direction === "peer" ? [B.ask.peer] : [B.ask[direction], dirRow[2]]
  };
}
const isEdited = (map, key) => !!map[key];
const getType = (map, t) => map["type:" + t] || defaultType(t);
const comboKey = (my, other, direction = "peer") => `combo:${my}>${other}${direction === "peer" ? "" : ":" + direction}`;
/* 後台改過的欄位優先，其餘沿用預設（舊版存的組合沒有新欄位，也能正常顯示） */
const getCombo = (map, my, other, direction = "peer") => ({ ...defaultCombo(my, other, direction), ...(map[comboKey(my, other, direction)] || {}) });

/* ============ DiSC 圓形圖（點位置表示強弱與傾向）============ */
function discPoint(scores, R = 100, cx0 = 110, cy0 = 110) {
  const v = { D: [-1, -1], I: [1, -1], S: [1, 1], C: [-1, 1] };
  let x = 0, y = 0;
  TYPES.forEach(t => { const w = (scores[t] - 50) / 50; x += v[t][0] * w; y += v[t][1] * w; });
  x /= 2; y /= 2; // 約 -1..1
  const len = Math.hypot(x, y), max = 0.92; if (len > max) { x = x / len * max; y = y / len * max; }
  return { x: cx0 + x * R, y: cy0 + y * R };
}
const discQuadrantSvg = size => `<defs><clipPath id="cc${size}"><circle cx="110" cy="110" r="104"/></clipPath></defs>
  <g clip-path="url(#cc${size})">
    <rect x="6" y="6" width="104" height="104" fill="var(--D)" opacity=".85"/><rect x="110" y="6" width="104" height="104" fill="var(--I)" opacity=".85"/>
    <rect x="110" y="110" width="104" height="104" fill="var(--S)" opacity=".85"/><rect x="6" y="110" width="104" height="104" fill="var(--C)" opacity=".85"/></g>
  <circle cx="110" cy="110" r="104" fill="none" stroke="var(--surface)" stroke-width="4"/>
  <line x1="110" y1="6" x2="110" y2="214" stroke="var(--surface)" stroke-width="3"/><line x1="6" y1="110" x2="214" y2="110" stroke="var(--surface)" stroke-width="3"/>
  <text x="58" y="66" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">D</text><text x="162" y="66" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">i</text>
  <text x="162" y="170" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">S</text><text x="58" y="170" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">C</text>`;
function circleSvg(scores) {
  const p = discPoint(scores);
  return `<svg viewBox="0 0 220 220" role="img" aria-label="DiSC 圓形圖">${discQuadrantSvg("main")}
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="11" fill="#fff" stroke="#1d2233" stroke-width="4"/></svg>`;
}
/* 多人散點圖：每個填答者一個點；位置相近（分數雷同）的填答者會合併成同一個圓圈，圈上標示人數。
   - opts.zoom：圖的大小倍率（1～4）。只放大「圓形圖與點的位置」，圓點大小與文字大小不變，所以人多時靠近的點會被拉開。
   - opts.name／opts.style：是否在圖上顯示姓名／風格類型（兩者都不勾＝圖上不顯示文字，滑鼠移到圓圈上仍會立即顯示姓名與風格）。
   標籤位置已自動避開彼此與其他圓圈（8 個方向 × 3 種距離，離太遠時補一條細引線）。 */
function discScatterSvg(rows, info, opts = {}) {
  // info(r) → { label, t }：風格名稱與圓點顏色（後台傳入，可顯示雙型並重／三型並重／四型均衡等特殊類型）；沒傳入時用儲存的風格代碼
  const Z = Math.max(1, Math.min(4, +opts.zoom || 1)), W = 220 * Z, CLUSTER_R = 5; // 兩點在畫面上（座標系單位）相距 ≤ 5 就合併成同一個圓圈
  const groups = [];
  rows.forEach(r => {
    const p0 = discPoint({ D: r.score_d, I: r.score_i, S: r.score_s, C: r.score_c }), p = { x: p0.x * Z, y: p0.y * Z };
    const x = info ? info(r) : { label: r.style ? styleLabel(r.style) : "", t: (r.primary_types && r.primary_types[0]) || "D" };
    let g = groups.find(g => Math.hypot(g.x - p.x, g.y - p.y) <= CLUSTER_R);
    if (!g) { g = { x: p.x, y: p.y, items: [] }; groups.push(g); }
    g.items.push({ name: r.user_name, style: x.label, t: x.t }); // 群中心固定用第一個加入者的位置
  });
  groups.forEach(g => { g.r = Math.min(7 + (g.items.length - 1) * 2.5, 16); });
  const FS = 8.5, FS2 = 7.6, LH = 10.5, GAP = 3, textW = (s, fs = FS) => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? fs : fs * 0.58), 0);
  const showText = !!(opts.name || opts.style);
  // 每個人的標籤：只顯示姓名／只顯示風格＝1 行；兩個都勾＝姓名在第一行、風格類型在第二行（較小字），整塊置中
  const linesOf = i => opts.name && opts.style ? [{ t: i.name, fs: FS }, ...(i.style ? [{ t: "（" + i.style + "）", fs: FS2 }] : [])] : opts.name ? [{ t: i.name, fs: FS }] : [{ t: i.style ? "（" + i.style + "）" : "—", fs: FS }];
  const placed = [];
  const overlapArea = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const circleHit = (b, c) => { const nx = Math.max(b.l, Math.min(c.x, b.r)), ny = Math.max(b.t, Math.min(c.y, b.b)); return Math.hypot(c.x - nx, c.y - ny) < c.r + 0.5; };
  const cost = (b, dist) => {
    let c = dist * 0.4;
    placed.forEach(p => { c += overlapArea(b, p) * 3; });
    groups.forEach(g => { if (circleHit(b, g)) c += 60; });
    const out = Math.max(0, -6 - b.l) + Math.max(0, b.r - (W + 6)) + Math.max(0, -b.t) + Math.max(0, b.b - (W + 2)); // 超出畫面的距離
    return c + out * 8;
  };
  const edges = [];
  const labels = !showText ? "" : [...groups].sort((a, b) => b.items.length - a.items.length || a.y - b.y || a.x - b.x).map(g => {
    const blocks = g.items.map(linesOf), all = blocks.flat(), w = Math.max(...all.map(l => textW(l.t, l.fs))) + 1, h = all.length * LH + (blocks.length - 1) * GAP;
    let best = null;
    for (const dist of [2, 9, 17]) {
      const d = g.r + dist, dd = d * 0.72;
      [[d, 0, "start"], [-d, 0, "end"], [0, d, "middle"], [0, -d, "middle"], [dd, dd, "start"], [dd, -dd, "start"], [-dd, dd, "end"], [-dd, -dd, "end"]].forEach(([dx, dy, anchor]) => {
        const ax = g.x + dx, ay = g.y + dy; // 標籤的錨點
        const l = anchor === "start" ? ax : anchor === "end" ? ax - w : ax - w / 2;
        const t = dy === 0 ? ay - h / 2 : dy > 0 ? ay : ay - h;
        const b = { l, t, r: l + w, b: t + h, anchor, tx: ax, dist, ax, ay };
        b.cost = cost(b, dist); if (!best || b.cost < best.cost) best = b;
      });
      if (best && best.cost < 1) break; // 近距離已有無重疊的位置就不再往外找
    }
    placed.push(best);
    if (best.dist > 2) edges.push(`<line x1="${g.x.toFixed(1)}" y1="${g.y.toFixed(1)}" x2="${best.ax.toFixed(1)}" y2="${best.ay.toFixed(1)}"/>`);
    // 文字整塊置中於標籤方塊：方塊在錨點右側（start）→ 中心在 ax + w/2；左側（end）→ ax - w/2；上下（middle）→ ax
    const cx = best.anchor === "start" ? best.ax + w / 2 : best.anchor === "end" ? best.ax - w / 2 : best.ax;
    let yy = best.t + 7.6;
    return blocks.map(b => b.map(l => { const s = `<text x="${cx.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="middle"${l.fs !== FS ? ` font-size="${l.fs}"` : ""}>${esc(l.t)}</text>`; yy += LH; return s; }).join("") + (yy += GAP, "")).join("");
  }).join("");
  const dots = groups.map(g => {
    const cnt = {}; g.items.forEach(i => cnt[i.t] = (cnt[i.t] || 0) + 1);
    const mainType = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    const tip = g.items.map(i => `${i.name}${i.style ? "（" + i.style + "）" : ""}`).join("\n");
    return `<g><circle class="dot" data-tip="${esc(tip)}" aria-label="${esc(tip.replace(/\n/g, "、"))}" cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${g.r}" fill="var(--${mainType})" stroke="#fff" stroke-width="2" opacity=".92"/>
      ${g.items.length > 1 ? `<text x="${g.x.toFixed(1)}" y="${(g.y + 4).toFixed(1)}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" pointer-events="none">${g.items.length}</text>` : ""}</g>`;
  }).join("");
  // 畫面寬度 ＝ 360px × 倍率：座標系 1 單位的實際大小固定，所以圓點與文字不會跟著放大，只有圓形圖與點的間距放大
  return `<svg class="scatter${showText ? " show-names" : ""}" viewBox="0 0 ${W} ${W}" style="width:${360 * Z}px;max-width:none" role="img" aria-label="所有填答者的 DiSC 分布散點圖"><g transform="scale(${Z})">${discQuadrantSvg("rep")}</g>${dots}<g class="names" font-size="${FS}" pointer-events="none"><g class="leaders">${edges.join("")}</g>${labels}</g></svg>`;
}
/* 滑鼠移到有 data-tip 的元素（散點圖的圓圈、長條圖的列）上時，立即顯示提示（不用瀏覽器內建 title，避免延遲）*/
function bindTips(root, selector) {
  let tip = $("#scatterTip"); if (!tip) { tip = document.createElement("div"); tip.id = "scatterTip"; document.body.appendChild(tip); }
  const move = e => { const pad = 14, w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(4, Math.min(e.clientX + pad, innerWidth - w - 6)) + "px"; tip.style.top = Math.max(4, Math.min(e.clientY + pad, innerHeight - h - 6)) + "px"; };
  root.addEventListener("mouseover", e => { const d = e.target.closest(selector); if (!d || !d.dataset.tip) return; tip.textContent = d.dataset.tip; tip.classList.add("on"); move(e); });
  root.addEventListener("mousemove", e => { if (tip.classList.contains("on")) move(e); });
  root.addEventListener("mouseout", e => { if (e.target.closest(selector)) tip.classList.remove("on"); });
  root.addEventListener("mouseleave", () => tip.classList.remove("on"));
}
const bindScatter = root => bindTips(root, "circle.dot");
/* 把散點圖存成 PNG 圖片（目前畫面的樣子，包含姓名／風格文字與大小）。SVG 用到的 CSS 變數與樣式先換成實際顏色，再畫到 canvas */
async function scatterToPng(svg, filename) {
  const root = getComputedStyle(document.documentElement), col = v => root.getPropertyValue(v).trim();
  const vb = svg.viewBox.baseVal, px = parseFloat(svg.style.width) || 360, scale = 2; // 輸出 2 倍解析度
  const bg = getComputedStyle(document.body).backgroundColor, card = col("--surface");
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg"); clone.setAttribute("width", px * scale); clone.setAttribute("height", px * (vb.height / vb.width) * scale); clone.removeAttribute("style");
  clone.setAttribute("font-family", `"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif`);
  const st = document.createElementNS("http://www.w3.org/2000/svg", "style");
  st.textContent = `.names{display:none}.show-names .names{display:inline}.names text{fill:#fff;stroke:rgba(15,20,40,.75);stroke-width:2.4px;paint-order:stroke;stroke-linejoin:round;font-weight:700}.names .leaders line{stroke:rgba(255,255,255,.85);stroke-width:.7}`;
  clone.insertBefore(st, clone.firstChild);
  let xml = new XMLSerializer().serializeToString(clone);
  ["--D", "--I", "--S", "--C", "--brand", "--surface", "--text", "--muted"].forEach(v => { xml = xml.split(`var(${v})`).join(col(v)); });
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("圖片產生失敗")); });
  const pad = 24, cv = document.createElement("canvas"); cv.width = img.width + pad * 2 * scale; cv.height = img.height + pad * 2 * scale;
  const g = cv.getContext("2d"); g.fillStyle = card || bg || "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, pad * scale, pad * scale);
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function barsHtml(scores, suffix = "") {
  return [...TYPES].sort((a, b) => scores[b] - scores[a]).map(t => `
    <div class="bar-row t-${t}"><b>${TLABEL[t]} ${TNAME[t]}</b><div class="track"><div class="fill" style="width:${scores[t]}%"></div></div><span>${scores[t]}${suffix}</span></div>`).join("");
}

/* ============ 首頁文字內容（後台「首頁內容」可覆寫；key: home）============ */
const DEFAULT_HOME = {
  siteName: "DiSC 人際風格工作坊",
  heroTitle: "看懂自己，也看懂別人",
  heroText: "DiSC 人際風格工作坊的學習夥伴：課前完成自我測評，課後隨時查閱教材、識別他人，並用更聰明的方式溝通。",
  stepLabel: "STEP",
  sizes: { heroTitle: 100, heroText: 100, featName: 100, featDesc: 100, blockT: 78 }, // 文字大小（％，100＝預設），後台「首頁內容」可調整
  features: {
    tools: { name: "解密工具", desc: "掌握 DiSC 的原理與應用：教材、圖文、影音一次看。" },
    self: { name: "看懂自己", desc: "15 題自我測評，發現「原來我在別人眼中是這樣！」" },
    others: { name: "識別他人", desc: "從生活中的行為線索，觀察他人的風格與溝通偏好。" },
    adapt: { name: "彈性調適", desc: "依對方風格調整溝通，讓你的想法更容易被接受。" }
  },
  lockTitleHint: "此功能尚未開放，請輸入講師提供的密碼解鎖。",
  adminLinkText: "管理後台",
  // 頁尾版權文字有兩種：copyright＝其他功能頁面；copyrightHome＝首頁（主頁面）
  copyright: { enabled: true, title: "", text: "© 2026 JasonCH Kuo. Learning & Development Dept., Moxa. All rights reserved." },
  copyrightHome: { enabled: true, title: "", text: "本網站為Everything DiSC® Certified Trainer 以官方授權內容為基礎所開發製作之教材，僅供Moxa 內部工作坊學習用途，未經同意請勿對外轉載、重製或散佈。" }
};
function getHome(map) {
  const d = DEFAULT_HOME, h = (map && map["home"]) || {};
  const features = {};
  Object.keys(d.features).forEach(k => features[k] = { ...d.features[k], ...((h.features || {})[k] || {}) });
  return { ...d, ...h, features, sizes: { ...d.sizes, ...(h.sizes || {}) }, copyright: { ...d.copyright, ...(h.copyright || {}) }, copyrightHome: { ...d.copyrightHome, ...(h.copyrightHome || {}) } };
}

/* ============ 測評開頭文字（後台「開頭文字」可覆寫；key: intro_self / intro_others）============ */
const DEFAULT_INTRO = {
  self: {
    title: "🪞 看懂自己",
    subtitle: "15 題精簡版 DiSC 行為風格自我測評，發現「原來我在別人眼中是這樣！」",
    noticeTitle: "施測前請留意",
    notices: ["請想著**「工作中的自己」**作答：平常開會、合作、趕進度時，你最自然的反應。", "請選**「實際的你」**，不是你希望成為的樣子，也不是別人期待的樣子。", "請盡量在 **5 分鐘內**完成。"],
    howTitle: "作答方式",
    howText: "每題有四個描述，請選出「最像我」與「最不像我」各一個。",
    exampleTitle: "填答範例",
    examplePrompt: "在路上發現 1000 元時，我會？",
    exampleOptions: ["撿起來占為己有", "大聲問誰掉的錢", "裝作沒看到", "主動拿給相關單位"],
    exampleMost: 3,
    exampleLeast: 0,
    nameLabel: "你的姓名",
    namePlaceholder: "例如：王小明",
    startBtn: "開始測評"
  },
  others: {
    title: "🔍 識別他人",
    subtitle: "想著一位你想了解的人（同事、主管、客戶或家人），依據平常觀察到的行為線索作答。",
    noticeTitle: "",
    notices: ["請憑「實際觀察到的行為」作答，不要憑猜測或刻板印象。", "每題選最符合的一項；沒觀察過可以略過。", "結果只是「可能的傾向」，請搭配更多觀察驗證。"],
    howTitle: "",
    howText: "",
    nameLabel: "",
    namePlaceholder: "",
    startBtn: "開始",
    resultNote: "如果你已經非常熟悉他／她的行為與處事方式，可以改用「看懂自己」的測評，站在對方的角度換位思考作答，推測他／她更完整的**主型＋輔型**。"
  }
};
const getIntro = (map, kind) => ({ ...DEFAULT_INTRO[kind], ...((map && map["intro_" + kind]) || {}) });

/* 「識別他人」入口與快速判斷的所有文字（後台「識別他人 → 快速判斷：文字」可編輯；key: others_quick）
   流程：心態準備 → 選擇識別方式 → 快速判斷（上面或下面 → 左側或右側 → 結果）。陣列欄位＝一行一條（例如每題四個方位的描述、圓球中的字） */
const DEFAULT_QUICK = {
  heroTitle: "識別他人",
  mindsetTitle: "心態準備",
  mindset: ["風格不分「優劣」、沒有「最佳」風格", "每個人都是四種風格的混合體，只是傾向性（Tendency）和優先性（Priority）不同", "不隨便貼自己、別人標籤", "大膽假設，小心求證"],
  mindsetHint: "請逐項勾選確認", mindsetNext: "下一步",
  chooseTitle: "選擇識別方式", backMindset: "← 心態準備",
  quickName: "快速判斷", quickSub: "兩個問題，馬上得到結果",
  detailName: "詳細識別", detailSub: "逐題觀察，了解更完整",
  backLabel: "← 上一步",
  q1Title: "上面或下面？", q1Hub: ["這個人", "平常的", "行為反應？"],
  q1Top: ["快節奏的", "自信的", "有活力的"], q1Bottom: ["中等或慢節奏的", "沉著冷靜的", "謹慎仔細的"],
  q2Title: "左側或右側？", q2Hub: ["這個人", "平常給你的", "感覺是？"],
  q2Left: ["關注邏輯的", "客觀的", "任務導向的"], q2Right: ["認同、接受的", "親切友善的", "有同理心的"],
  q2LeftNote: "通常表情不明顯", q2RightNote: "通常表情較豐富",
  resultKicker: "快速判斷的結果",
  note: "這只是初步假設，請小心求證",
  againBtn: "重新判斷", detailBtn: "改用詳細識別", adaptBtn: "前往彈性調適 →"
};
const getQuick = site => {
  const il = (site && site["intro_others"]) || {}, old = {}; // 相容：先前存在「開頭文字」裡的心態準備與提示框文字
  if (il.mindsetTitle) old.mindsetTitle = il.mindsetTitle; if (Array.isArray(il.mindset) && il.mindset.length) old.mindset = il.mindset; if (il.quickNote != null) old.note = il.quickNote;
  return { ...DEFAULT_QUICK, ...old, ...((site && site["others_quick"]) || {}) };
};

/* 「看懂自己」結果準確度回饋（前台滑桿／後台列表共用） */
const RATE_LABELS = { 1: "非常不準確", 2: "不太準確", 3: "不確定", 4: "大多準確", 5: "非常準確" };

/* 「看懂自己」結果頁設定（後台「看懂自己 → 題目與設定」可調整；key: self_result）
   feedbackEnabled＝是否顯示「評估結果的準確度回饋」；highlight＝回饋下方的重點提示文字（留空＝不顯示）；
   highlightEnabled＝是否顯示這段文字；highlightSize＝文字大小（％，100＝預設 15px） */
const DEFAULT_SELF_RESULT = {
  feedbackEnabled: true,
  highlightEnabled: true,
  highlightSize: 100,
  highlight: "**看懂自己只是第一步，參加工作坊和大家一起共學掌握完整的 DiSC 工具！**"
};
const getSelfResult = map => ({ ...DEFAULT_SELF_RESULT, ...((map && map["self_result"]) || {}) });

initTheme();

/* ============ 吉祥物（老鷹 D／鸚鵡 i／鴿子 S／貓頭鷹 C）============
   開關優先順序：網址 ?mascot=off|on（預覽用）> 後台「基本設定」（site_content 的 mascot）> 預設開。
   關閉時 mk()／mkStage() 一律回傳空字串，前台版面與沒有吉祥物時完全相同。 */
const MASCOT = {
  D: { animal: "老鷹", say: "先講重點，我們直接開始！" },
  I: { animal: "鸚鵡", say: "太好玩了，一起來試試看！" },
  S: { animal: "鴿子", say: "不急，慢慢來，我陪著你。" },
  C: { animal: "貓頭鷹", say: "讓我先想一想，再來決定。" }
};
let MASCOT_ON = true;
function mascotInit(site) {
  let on = !(site && site["mascot"] && site["mascot"].enabled === false);
  const q = new URLSearchParams(location.search).get("mascot");
  if (q === "off" || q === "0") on = false; else if (q === "on" || q === "1") on = true;
  MASCOT_ON = on;
  document.documentElement.classList.toggle("mascot-on", on);
  try { localStorage.setItem("disc_mascot", on ? "1" : "0"); } catch {}
  return on;
}
/* 單隻吉祥物。深色模式自動換成白色描邊版（CSS 控制）；opt.sticker＝一律用白邊版（放在彩色底上）*/
function mk(t, { size = "", flip = false, cls = "", scale = null, eager = false } = {}) {
  if (!MASCOT_ON) return "";
  const ld = eager ? "" : ` loading="lazy"`;
  return `<span class="mk${size ? " mk-" + size : ""}${flip ? " flip" : ""}${cls ? " " + cls : ""}"${scale ? ` style="--s:${scale}"` : ""} aria-hidden="true">` +
    `<img class="mk-l" src="assets/mascot/${t}.webp" alt=""${ld} decoding="async"><img class="mk-d" src="assets/mascot/${t}-w.webp" alt=""${ld} decoding="async"></span>`;
}
/* 一組吉祥物：types 依重要性排序，第 1 隻最大、其餘較小；equal＝等大（四型均衡）。rev＝大的放最右（左右面對面時用在「我」這一側）*/
function mkStage(types, { equal = false, flip = false, rev = false, sm = false } = {}) {
  if (!MASCOT_ON || !types.length) return "";
  return `<div class="mk-stage${equal ? "" : " t-" + types[0]}${rev ? " rev" : ""}${sm ? " sm" : ""}" role="img" aria-label="${esc(types.map(t => MASCOT[t].animal + "吉祥物").join("、"))}">` +
    types.map((t, i) => mk(t, { flip, scale: equal ? 0.7 : i === 0 ? 1 : 0.62 })).join("") + `</div>`;
}
const mkSay = (t, cls = "") => MASCOT_ON ? `<div class="mk-say t-${t} ${cls}">${esc(MASCOT[t].say)}</div>` : "";

/* ============ 測評結果頁內容（看懂自己／識別他人）============
   每一種結果類型都有「預設內容」（程式內建），後台可逐欄覆寫（site_content：self_results／others_results）。
   覆寫只存「改過的欄位」，沒改的欄位仍用預設內容，所以之後調整「四型基本應對」等資料，沒改過的欄位會跟著更新。
   文字可用代號：{gap}＝分數（比重）差距（例如「相差 3 分」「分數相同」）、{spread}＝四型分數最高與最低的差距。*/
const GAP_TEXT = n => n === 0 ? "分數相同" : `相差 ${n} 分`;

/* 結果頁文字的簡易排版：空行分段；「- 」開頭為清單；**粗體**；段落內換行＝換行 */
function rbody(text) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const out = []; let list = null, para = [];
  const flushP = () => { if (para.length) { out.push(`<p>${para.map(inline).join("<br>")}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<ul>${list.map(x => `<li>${inline(x)}</li>`).join("")}</ul>`); list = null; } };
  for (const raw of String(text == null ? "" : text).split("\n")) {
    const l = raw.trim();
    if (!l) { flushP(); flushL(); continue; }
    const m = l.match(/^[-•]\s+(.*)$/);
    if (m) { flushP(); (list = list || []).push(m[1]); } else { flushL(); para.push(l); }
  }
  flushP(); flushL(); return out.join("");
}

const SELF_TYPE_KEYS = [...STYLES.map(s => "style:" + s), "dual:DI", "dual:IS", "dual:SC", "dual:DC", "dual:DS", "dual:IC", ...CIRCLE.map(t => "triple:" + t), "quad"];
const OTHERS_TYPE_KEYS = ["o1:D", "o1:I", "o1:S", "o1:C", "o2:DI", "o2:IS", "o2:SC", "o2:DC", "o2:DS", "o2:IC", "o0"];
const dotJoin = ts => CIRCLE.filter(t => ts.includes(t)).map(t => TLABEL[t]).join("・");
/* 後台列表用的類型名稱 */
function resultTypeLabel(key) {
  const [k, v] = key.split(":");
  if (k === "style") return styleLabel(v);
  if (k === "o0") return "線索不夠集中";
  if (k === "o2" && (v === "DS" || v === "IC")) return `${dotJoin(v.split(""))} 互相矛盾`;
  if (k === "dual" || k === "o2") return `${dotJoin(v.split(""))} ${k === "o2" ? "接近" : "並重"}`;
  if (k === "triple") return `${dotJoin(CIRCLE.filter(t => t !== v))} 偏高（${TLABEL[v]} 偏低）`;
  if (k === "o1") return `${TLABEL[v]} ${TNAME[v]}`;
  return "四型均衡";
}
/* 後台預覽用的範例資料：每種類型一組剛好會落在該類型的分數／題數 */
const SELF_SAMPLE = (() => {
  const S = {};
  STYLES.forEach(s => {
    const { p, s: q } = styleParts(s), [a1, a2] = ADJ[p], opp = CIRCLE.find(t => t !== p && t !== a1 && t !== a2);
    const sc = { D: 30, I: 30, S: 30, C: 30 }; sc[p] = q ? 72 : 78; sc[opp] = 30;
    if (q) { sc[q] = 64; sc[q === a1 ? a2 : a1] = 45; } else { sc[a1] = 55; sc[a2] = 50; }
    S["style:" + s] = sc;
  });
  [["D", "I"], ["I", "S"], ["S", "C"], ["D", "C"], ["D", "S"], ["I", "C"]].forEach(([a, b]) => {
    const o = CIRCLE.filter(t => t !== a && t !== b), sc = {}; sc[a] = 68; sc[b] = 65; sc[o[0]] = 40; sc[o[1]] = 27; S["dual:" + a + b] = sc;
  });
  CIRCLE.forEach(low => {
    const sc = {}, hs = [1, 2, 3].map(k => CIRCLE[(CIRCLE.indexOf(low) + k) % 4]);
    [62, 60, 58].forEach((v, i) => sc[hs[i]] = v); sc[low] = 20; S["triple:" + low] = sc;
  });
  S["quad"] = { D: 52, I: 50, S: 49, C: 49 };
  return S;
})();
const OTHERS_SAMPLE = {
  "o1:D": { D: 7, I: 1, S: 1, C: 1 }, "o1:I": { D: 1, I: 7, S: 1, C: 1 }, "o1:S": { D: 1, I: 1, S: 7, C: 1 }, "o1:C": { D: 1, I: 1, S: 1, C: 7 },
  "o2:DI": { D: 4, I: 4, S: 1, C: 1 }, "o2:IS": { D: 1, I: 4, S: 4, C: 1 }, "o2:SC": { D: 1, I: 1, S: 4, C: 4 },
  "o2:DC": { D: 4, I: 1, S: 1, C: 4 }, "o2:DS": { D: 4, I: 1, S: 4, C: 1 }, "o2:IC": { D: 1, I: 4, S: 1, C: 4 }, "o0": { D: 3, I: 3, S: 2, C: 2 }
};

/* 套用後台覆寫（只覆寫有改過的欄位）並代入 {gap}／{spread} */
function applyResultOvr(model, ovr, tok) {
  const sub = s => String(s == null ? "" : s).replace(/\{gap\}/g, tok.gap == null ? "" : tok.gap).replace(/\{spread\}/g, tok.spread == null ? "" : tok.spread);
  const o = ovr || {}, ob = o.boxes || {};
  return {
    ...model,
    title: sub(o.title != null ? o.title : model.title), tagline: sub(o.tagline != null ? o.tagline : model.tagline),
    boxes: model.boxes.map(b => { const x = ob[b.id] || {}; return { ...b, title: sub(x.title != null ? x.title : b.title), body: sub(x.body != null ? x.body : b.body) }; })
  };
}
const resultBoxHtml = b => `<div class="box ${b.cls || ""}"><h3>${esc(b.title)}</h3>${rbody(b.body)}</div>`;

/* 看懂自己：預設內容（model）。boxes 依序顯示；每個 box 有固定 id 供後台覆寫 */
function selfModel(r, pat, adaptMap) {
  const T = t => getType(adaptMap, t), list = a => a.map(x => "- " + x).join("\n");
  const typeBody = t => { const d = T(t); return `${d.summary}\n\n**在乎：**${d.want}\n**壓力來源：**${d.stress}`; };
  const typeBox = t => ({ id: "type-" + t, cls: `t-${t}`, title: `${TLABEL[t]} ${TNAME[t]}`, body: typeBody(t) });
  const brief = ts => ({ id: "brief", title: "各風格的特質", body: ts.map(t => `- **${TLABEL[t]} ${TNAME[t]}**：${T(t).summary.replace(/^[^：]*：/, "")}`).join("\n") });
  const comm = a => ({ id: "comm", title: "別人怎麼跟你溝通最有效？", body: list(a) });
  if (pat.kind === "single") {
    const { p, s } = styleParts(r.style);
    return {
      key: "style:" + r.style, title: `${TNAME[p]}${s ? `・帶有${TNAME[s]}傾向` : ""}`, tagline: PROFILE[p].short,
      boxes: [{ id: "main", cls: `t-${p}`, title: `主型：${TLABEL[p]} ${TNAME[p]}`, body: typeBody(p) },
        ...(s ? [{ id: "sec", cls: `t-${s}`, title: `輔型：${TLABEL[s]} ${TNAME[s]}`, body: T(s).summary }] : []), comm(T(p).dos)]
    };
  }
  if (pat.kind === "dual") {
    const [h, l] = pat.high, TT = DUAL_TEXT[dualKey(h, l)], key = "dual:" + dualKey(h, l);
    if (TT.forms) {
      const f1 = findStyle(h, l), f2 = findStyle(l, h);
      return {
        key, title: `${styleLabel(f1)} 或 ${styleLabel(f2)}`, tagline: `${TLABEL[h]} 與 ${TLABEL[l]} 的分數非常接近（{gap}），兩種組合都有可能`,
        boxes: [{ id: "forms", title: "兩種組合都有可能", body: `**${styleLabel(f1)}**：${TT.forms[f1]}\n\n**${styleLabel(f2)}**：${TT.forms[f2]}` },
          { id: "why", title: "為什麼分數會這麼接近？", body: TT.why }, { id: "tell", title: "怎麼判斷哪一個更像你？", body: TT.tell },
          typeBox(h), typeBox(l), comm(TT.comm)]
      };
    }
    return {
      key, title: `${TLABEL[h]} 與 ${TLABEL[l]} 並重（對角型）`, tagline: "兩個風格的分數非常接近（{gap}），不分主型與輔型",
      boxes: [{ id: "blend", title: "這是比較少見的組合", body: TT.blend }, { id: "reasons", title: "可能的原因（可能不只一種）", body: list(TT.reasons) },
        { id: "tell", title: "怎麼觀察自己？", body: TT.tell }, typeBox(h), typeBox(l), comm(TT.comm)]
    };
  }
  if (pat.kind === "triple") {
    const low = pat.low[0], TT = TRIPLE_TEXT[low], arc = [1, 2, 3].map(k => CIRCLE[(CIRCLE.indexOf(low) + k) % 4]);
    return {
      key: "triple:" + low, title: `${arc.map(t => TLABEL[t]).join("、")} 三個風格偏高，${TLABEL[low]} 偏低`, tagline: "三個風格的分數很接近（{gap}），不分主型與輔型",
      boxes: [{ id: "summary", title: "你的分數形態", body: TT.summary }, { id: "why", title: "為什麼會這樣？", body: TT.why },
        { id: "reasons", title: "可能的原因（可能不只一種）", body: list(TT.possibilities) },
        { id: "low", cls: `t-${low}`, title: `偏低的面向：${TLABEL[low]} ${TNAME[low]}`, body: TT.lowNote }, brief(arc), comm(TT.comm)]
    };
  }
  return {
    key: "quad", title: "四種風格分數接近（均衡型）", tagline: "四個分數最高與最低只差 {spread} 分，沒有哪一個風格特別突出，不分主型與輔型",
    boxes: [{ id: "form", title: "你的分數形態", body: "你的 D、i、S、C 四個分數非常接近（最高與最低相差 {spread} 分），沒有哪一個風格特別突出。" },
      { id: "reasons", title: "可能的原因（可能不只一種）", body: list(QUAD_TEXT.possibilities) }, { id: "tips", title: "可以怎麼做？", body: list(QUAD_TEXT.tips) },
      brief(CIRCLE), comm(QUAD_TEXT.comm)]
  };
}
/* 結果頁用的吉祥物組合：單一主型＝主型（＋輔型）；雙型／三型並重＝依分數高低；四型均衡＝四隻等大 */
function mascotPlan(r, pat) {
  if (pat.kind === "quad") return { types: CIRCLE, equal: true };
  if (pat.kind !== "single") return { types: pat.high, equal: false };
  const { p, s } = styleParts(r.style); return { types: s ? [p, s] : [p], equal: false };
}
/* 看懂自己結果卡片的主要內容（標題區＋圓形圖／長條圖＋說明區塊）。前台結果頁與後台預覽共用。
   r＝{ scores, style }；ovrMap＝site_content 的 self_results */
function selfResultHtml(r, adaptMap, ovrMap, extra) {
  const pat = analyzeScores(r.scores), sc = r.scores;
  const base = selfModel(r, pat, adaptMap);
  const tok = { gap: pat.kind === "dual" ? GAP_TEXT(sc[pat.high[0]] - sc[pat.high[1]]) : pat.kind === "triple" ? GAP_TEXT(sc[pat.high[0]] - sc[pat.high[2]]) : "", spread: pat.spread };
  const m = applyResultOvr(base, (ovrMap || {})[base.key], tok);
  const letters = ts => ts.map(t => `<span class="t-${t}" style="color:var(--c)">${TLABEL[t]}</span>`).join("");
  const { p } = styleParts(r.style || "D"), plan = mascotPlan(r, pat);
  const badge = pat.kind === "single" ? `<div class="styleBadge t-${p}" style="color:var(--c)">${styleLabel(r.style)}</div>`
    : `<div class="styleBadge">${letters(pat.kind === "quad" ? CIRCLE : pat.kind === "dual" ? pat.high : [1, 2, 3].map(k => CIRCLE[(CIRCLE.indexOf(pat.low[0]) + k) % 4]))}</div>`;
  const headRow = `<div class="row" style="gap:20px">${badge}<div><h2 style="margin:0">${esc(m.title)}</h2><p class="muted" style="margin:0">${esc(m.tagline)}</p></div></div>`;
  // 吉祥物：左欄＝主標題風格在圓形圖正上方；右欄＝吉祥物在長條圖正上方；三個風格以上不顯示（維持由上而下的排法）
  const mkSide = MASCOT_ON && !plan.equal && plan.types.length <= 2 ? mkStage(plan.types, { sm: true }) : "";
  const barsBlock = `<div>${barsHtml(r.scores)}<p class="muted small">分數 0–100，越高代表該傾向越明顯。</p></div>`;
  const circleBlock = `<div><div class="circleWrap">${circleSvg(r.scores)}</div>${strengthHtml(r.scores, getSelfExtra({ self_extra: extra }))}</div>`;
  const split = mkSide
    ? `<div class="grid c2 res-split"><div class="res-left"><div class="res-title">${headRow}</div>${circleBlock}</div><div class="res-right">${mkSide}${barsBlock}</div></div>`
    : `${headRow}<div class="grid c2" style="margin-top:20px;align-items:center">${circleBlock}${barsBlock}</div>`;
  const card = { types: plan.types, equal: plan.equal, scores: r.scores, label: pat.kind === "single" ? styleLabel(r.style) : plan.types.map(t => TLABEL[t]).join(" "), title: m.title, tagline: m.tagline };
  return { html: `${split}<div class="tips" style="margin-top:16px">${m.boxes.map(resultBoxHtml).join("")}</div>`, card, key: base.key, base, model: m, pat };
}

/* 識別他人：每個答案換算成兩條軸線——步調（D、i 快／S、C 慢）與重點（i、S 對人／D、C 對事），合起來是圓形圖上的一個點。
   r＝點離圓心的距離（0–1，越遠越明確）；對角的線索（D 和 S、i 和 C）方向相反，會互相抵銷，所以能發現「觀察互相矛盾」 */
const OTHERS_MIN_R = 0.25, OTHERS_CLEAR_R = 0.5; // 低於 0.25＝還不能判斷；0.5 以上＝線索很集中
const OTHERS_PURE = { D: 315, I: 45, S: 135, C: 225 };
function othersCalc(cnt) {
  const n = TYPES.reduce((a, t) => a + cnt[t], 0), pct = {}; TYPES.forEach(t => pct[t] = Math.round(cnt[t] / n * 100));
  const x = (cnt.I + cnt.S - cnt.D - cnt.C) / n, y = (cnt.D + cnt.I - cnt.S - cnt.C) / n, r = Math.hypot(x, y) / Math.SQRT2;
  const base = { n, cnt, pct, x, y, r, sec: null };
  if (r < OTHERS_MIN_R - 1e-9) {
    const pair = [["D", "S"], ["I", "C"]].find(([a, b]) => Math.min(cnt[a], cnt[b]) / n >= .3 - 1e-9);
    return { ...base, kind: pair ? "conflict" : "unclear", cands: pair || [], level: 0 };
  }
  const ang = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360, off = t => ((ang - OTHERS_PURE[t] + 540) % 360) - 180;
  const near = [...TYPES].sort((a, b) => Math.abs(off(a)) - Math.abs(off(b)) || cnt[b] - cnt[a]), [p, q] = near, d = Math.abs(off(p));
  const level = n < 4 ? 0 : r >= OTHERS_CLEAR_R - 1e-9 && n >= 6 ? 2 : 1; // 題數太少時，方向再集中也不算有把握
  if (d >= 40) return { ...base, kind: "pair", cands: cnt[q] > cnt[p] ? [q, p] : [p, q], level };
  return { ...base, kind: "single", cands: [p], sec: d > 15 ? q : null, level };
}
const OTHERS_WATCH = {
  DS: "- 意見不同時：直接說出來，還是先退讓？\n- 計畫臨時改變時：馬上調整，還是需要一點時間？",
  IC: "- 討論事情時：邊說邊想，還是想好才說？\n- 做決定時：憑感覺，還是先看資料？"
};
function othersModel(o) {
  const [top] = o.cands, inOrder = CIRCLE.filter(t => o.cands.includes(t));
  if (o.kind === "single") return { key: "o1:" + top, title: TNAME[top], tagline: PROFILE[top].short, boxes: [] };
  if (o.kind === "conflict") {
    const k = dualKey(...o.cands), [a, b] = inOrder.map(t => TLABEL[t]);
    return { key: "o2:" + k, title: `${a} 和 ${b} 的線索互相矛盾`, tagline: "這兩種風格在圓形的對角，目前還不能判斷是哪一種",
      boxes: [{ id: "watch", title: "為什麼還不能判斷？", body: `你看到的線索有些偏 ${a}、有些偏 ${b}。這兩型的步調和重視的事剛好相反，放在一起會互相抵銷。\n\n可能的原因：\n- 這個人在不同場合的表現不一樣，例如開會和私下\n- 有幾題是用猜的，不是親眼看到的\n\n下次可以留意：\n${OTHERS_WATCH[k]}` }] };
  }
  if (o.kind === "unclear") return { key: "o0", title: "線索還不夠集中", tagline: "四種風格的線索都有一些，目前還不能判斷",
    boxes: [{ id: "watch", title: "接下來可以怎麼做？", body: `先不用急著下結論。下次相處時，挑下面一兩項留意看看：\n${OTHERS_WATCH.DS}\n${OTHERS_WATCH.IC}` }] };
  return {
    key: "o2:" + dualKey(...o.cands), title: o.cands.map(t => `${TLABEL[t]} 型`).join("或 "),
    tagline: "這兩種風格的線索差不多，兩種都有可能",
    boxes: [{ id: "watch", title: "可能需要搭配更多觀察", body: o.cands.map(t => `- **${TLABEL[t]} ${TNAME[t]}**：${PROFILE[t].short}`).join("\n") + "\n\n建議再多觀察這個人在不同情境（開會、閒聊、遇到壓力或變動時）的表現，再判斷更貼近哪一種。" }]
  };
}
/* 圓形圖＋兩條軸線：每條軸線用題數說明，讓學員看得懂結果怎麼來的 */
function othersMapHtml(o) {
  const L = Math.hypot(o.x, o.y) || 1, px = 110 + o.x / L * o.r * 88, py = 110 - o.y / L * o.r * 88, c = o.cnt;
  const ax = (title, lo, hi, v, a, b, wa, wb) => `<div class="ox-ax"><h4>${title}</h4><div class="ox-ends"><span>${lo}</span><span>${hi}</span></div>
      <div class="ox-line"><i style="left:${(50 + v * 50).toFixed(1)}%"></i></div><p>${o.n} 題裡，${a} 題偏${wa}、${b} 題偏${wb}</p></div>`;
  return `<div class="ox-grid"><svg viewBox="0 0 220 220" role="img" aria-label="對方在 DiSC 圓形圖上的位置">${discQuadrantSvg("oth")}
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="11" fill="#fff" stroke="#1d2233" stroke-width="4"/></svg>
    <div>${ax("步調", "從容、謹慎", "快速、主動", o.y, c.D + c.I, c.S + c.C, "快", "慢")}${ax("重點", "事情與邏輯", "人與關係", o.x, c.I + c.S, c.D + c.C, "人", "事")}</div></div>`;
}
const OTHERS_CONF = ["還需要觀察", "中", "高"];
/* 識別他人結果卡片的主要內容（前台結果頁與後台預覽共用）；note＝底部藍色提示框文字（後台「測評開頭文字」可編輯）*/
function othersResultHtml(cnt, ovrMap, note) {
  const o = othersCalc(cnt), { n, cands, sec, kind } = o, multi = cands.length > 1, base = othersModel(o);
  const m = applyResultOvr(base, (ovrMap || {})[base.key], { gap: multi ? (cnt[cands[0]] === cnt[cands[1]] ? "比重相同" : `相差 ${Math.abs(o.pct[cands[0]] - o.pct[cands[1]])}%`) : "" });
  const L = t => `<span class="t-${t}" style="color:var(--c)">${TLABEL[t]}</span>`;
  const badge = !cands.length ? `<span class="muted">？</span>` : multi ? cands.map(L).join(`<span class="muted" style="font-size:.5em;margin:0 6px">／</span>`) : L(cands[0]) + (sec ? L(sec) : "");
  const conf = `<div class="ox-conf">把握程度：${OTHERS_CONF[o.level]}<span class="st-m" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i <= o.level ? "on" : ""}"></i>`).join("")}</span></div>`;
  const head = `<div class="row" style="gap:20px"><div class="styleBadge">${badge}</div>
      <div><h2 style="margin:0">${esc(m.title)}${sec ? `<span class="muted" style="font-size:.62em;font-weight:700">・可能帶有 ${TLABEL[sec]} 的傾向</span>` : ""}</h2><p class="muted" style="margin:0">${esc(m.tagline)}</p>${conf}</div></div>`;
  const html = `<p class="muted">依據你的 ${n} 題觀察，${kind === "single" ? "這個人最可能的風格是" : kind === "pair" ? "這個人可能是" : "目前的線索是"}</p>
    ${MASCOT_ON && cands.length ? `<div class="res-head">${mkStage(sec ? [cands[0], sec] : cands)}<div class="res-text">${head}</div></div>` : head}
    ${othersMapHtml(o)}
    ${m.boxes.map(b => `<div class="notice small watch" style="margin-top:16px"><b>${esc(b.title)}</b>${rbody(b.body)}</div>`).join("")}
    <h3 style="margin-top:20px">四種風格的可能比重</h3>${barsHtml(o.pct, "%")}
    ${n < 6 ? `<p class="notice small">作答題數較少，結果僅供參考。</p>` : ""}
    ${(note || "").trim() ? `<div class="callout info" style="margin-top:16px">${md(note.trim())}</div>` : ""}`;
  return { html, base, model: m, n, cands, multi };
}

/* ============ 首頁主視覺與四大功能（前台首頁與後台「首頁內容」預覽共用）============
   H＝getHome() 的結果；文字大小用 H.sizes（％，100＝預設）換算成倍率，再用 CSS 變數套用到預設字級上（保留手機版的自動縮放）。 */
const HOME_FEATURES = [
  { id: "tools", no: "01", t: "D", icon: "📖" }, { id: "self", no: "02", t: "I", icon: "🪞" },
  { id: "others", no: "03", t: "S", icon: "🔍" }, { id: "adapt", no: "04", t: "C", icon: "🧭" }
];
const HOME_SIZE_RANGE = [50, 200];
const homeScale = (H, k) => Math.min(HOME_SIZE_RANGE[1], Math.max(HOME_SIZE_RANGE[0], +((H.sizes || {})[k]) || 100)) / 100;
/* 四大功能色塊右下角的線條圖示（淡淡的、與色塊同色；形狀對應功能名稱前面的小圖示：書本／鏡子／放大鏡／指南針）*/
const HOME_ICONS = {
  tools: `<svg class="bgicon" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 15C26 11 16 10.500 8 13.500V50C16 47 26 47.500 32 51.500C38 47.500 48 47 56 50V13.500C48 10.500 38 11 32 15Z" class="ac"/><path d="M32 15V51.500M14 23H26M14 31H26M38 23H50M38 31H50"/></svg>`,
  self: `<svg class="bgicon" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="25" rx="17" ry="21" class="ac"/><ellipse cx="32" cy="25" rx="12" ry="16"/><path d="M26 20L33 12M25 29L37 15M32 46V52M22 60L32 52L42 60"/></svg>`,
  others: `<svg class="bgicon" viewBox="0 0 64 64" aria-hidden="true"><circle cx="27" cy="27" r="17" class="ac"/><path d="M39.500 39.500L56 56M18 23A10 10 0 0 1 25 17"/></svg>`,
  adapt: `<svg class="bgicon" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="25"/><path d="M32 15L39 32L32 49L25 32Z" class="ac"/><path d="M32 7V11M32 53V57M7 32H11M53 32H57"/></svg>`
};
function homeHtml(H, locked) {
  const sc = k => homeScale(H, k);
  const bt = (() => { const v = (H.sizes || {}).blockT; return v == null || isNaN(+v) ? 78 : Math.min(95, Math.max(0, +v)); })(), fill = 100 - bt; // 色塊透明度 → 顏色濃度（％）
  return `<section class="hero" style="--hs-title:${sc("heroTitle")};--hs-text:${sc("heroText")}"><h1>${esc(H.heroTitle)}</h1>
    <p>${esc(H.heroText)}</p></section>
  <div class="grid c2" style="margin-top:20px;--hs-fname:${sc("featName")};--hs-fdesc:${sc("featDesc")};--bo:${fill}%">${HOME_FEATURES.map(f => {
    const F = H.features[f.id], lk = locked ? locked(f.id) : false;
    return `<button class="feature t-${f.t} ${lk ? "locked" : ""}${fill >= 70 ? " solid" : ""}" data-f="${f.id}">
      ${HOME_ICONS[f.id]}<span class="lock">${lk ? "🔒" : ""}</span><div class="no">${esc(H.stepLabel)} ${f.no}</div>
      <h3>${esc(F.name)}</h3><p class="muted" style="margin:0">${esc(F.desc)}</p></button>`;
  }).join("")}</div>`;
}
