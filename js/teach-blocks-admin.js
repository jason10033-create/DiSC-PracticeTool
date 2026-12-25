/* 後台教材編輯器：FAQ、插圖卡片、觀念卡、快速目錄的編輯欄位（由 admin.js 的 articleEditor 呼叫） */
const TB_TYPES = { faq: "FAQ 手風琴", scenes: "插圖卡片", concept: "觀念卡", toc: "快速目錄" };
const TB_NEW = {
  faq: () => ({ type: "faq", title: "", items: [{ q: "", a: "" }] }),
  scenes: () => ({ type: "scenes", layout: "wide", items: [{ title: "", text: "", art: "", url: "" }] }),
  concept: () => ({ type: "concept", title: "", en: "", key: "", when: "", body: "", steps: "", flow: false, example: "", discLabel: "", disc: "", keywords: "", color: "" }),
  toc: () => ({ type: "toc", title: "快速目錄" })
};
/* 區塊標題列上顯示的摘要 */
const tbName = b => b.type === "faq" ? `${b.title || ""}（${(b.items || []).length} 題）` : b.type === "scenes" ? `（${(b.items || []).length} 張）` : b.type === "concept" ? b.title || "（未命名）" : "";
const TB_HINT = "支援 **粗體**、*斜體*、- 清單、[文字](網址)";

function tbFields(b, i) {
  const at = (f, k) => `data-bi="${i}" ${k === undefined ? "" : `data-it="${k}" `}data-f="${f}"`;
  const val = (o, f) => esc(o[f] || "");
  const line = (f, label, note, ph = "") => `<label class="tb-f">${label}${note ? ` <small>${note}</small>` : ""}</label><input type="text" ${at(f)} placeholder="${esc(ph)}" value="${val(b, f)}">`;
  const area = (f, label, note, ph = "", h = 74) => `<label class="tb-f">${label}${note ? ` <small>${note}</small>` : ""}</label><textarea ${at(f)} placeholder="${esc(ph)}" style="min-height:${h}px">${val(b, f)}</textarea>`;
  const itemBar = (k, n, name) => `<div class="row between"><b>${name} ${k + 1}</b><span><button class="ghost sm" data-itmv="${i}:${k}:-1" ${k === 0 ? "disabled" : ""}>↑</button> <button class="ghost sm" data-itmv="${i}:${k}:1" ${k === n - 1 ? "disabled" : ""}>↓</button> <button class="danger sm" data-itrm="${i}:${k}">✕</button></span></div>`;
  const items = b.items || (b.items = []);
  switch (b.type) {
    case "faq": return line("title", "小標題", "選填，顯示在題目上方") +
      items.map((x, k) => `<div class="tb-item">${itemBar(k, items.length, "Q&A")}
        <input type="text" ${at("q", k)} placeholder="問題" value="${val(x, "q")}"><textarea ${at("a", k)} placeholder="答案。${TB_HINT}">${val(x, "a")}</textarea></div>`).join("") +
      `<button class="soft sm" data-itadd="${i}" style="margin-top:10px">＋ 新增一題</button>`;
    case "scenes": return `<label class="tb-f">排版</label><select ${at("layout")} style="max-width:240px">${[["wide", "大圖在上、文字在下"], ["side", "圖文左右交錯"]].map(([v, t]) => `<option value="${v}" ${(b.layout || "wide") === v ? "selected" : ""}>${t}</option>`).join("")}</select>` +
      items.map((x, k) => `<div class="tb-item">${itemBar(k, items.length, "插圖")}
        <input type="text" ${at("title", k)} placeholder="標題" value="${val(x, "title")}"><textarea ${at("text", k)} placeholder="說明文字。${TB_HINT}">${val(x, "text")}</textarea>
        <label class="tb-f">內建插圖 <small>點選一張；或在下方改用自己的圖片（有自己的圖片時，以自己的圖片為準）</small></label>
        <div class="tb-arts"><button type="button" class="none ${!x.art ? "on" : ""}" data-art="${i}:${k}:">不使用</button>${Object.entries(TEACH_ART).map(([id, a]) => `<button type="button" class="${x.art === id ? "on" : ""}" data-art="${i}:${k}:${id}">${a.svg()}${esc(a.name)}</button>`).join("")}</div>
        <input type="text" ${at("url", k)} placeholder="自己的圖片網址（選填）" value="${val(x, "url")}">
        <div class="row" style="margin-top:6px"><input type="file" accept="image/*" data-up="${i}" data-upit="${k}" style="max-width:300px"><span class="small muted" data-st="${i}-${k}">或直接上傳；建議橫式 2:1、寬 1400px 以上，並使用有底色的圖</span></div></div>`).join("") +
      `<button class="soft sm" data-itadd="${i}" style="margin-top:10px">＋ 新增一張插圖卡</button>`;
    case "concept": return `<div class="grid c2" style="gap:0 14px"><div>${line("title", "名稱", "", "例如：積極傾聽")}</div><div>${line("en", "英文／副標", "選填", "Active Listening")}</div></div>` +
      line("key", "一句話重點", "放大顯示；學員最該記住的一句話") + line("when", "使用時機", "選填；也會顯示在快速目錄", "例如：對方話還沒說完，你已經想好怎麼回的時候") +
      area("body", "說明", "選填。" + TB_HINT) +
      area("steps", "步驟／要素", "選填；每行一項，格式「名稱：說明」", "情境：什麼時間、什麼場合\n行為：看得到的具體行為\n影響：造成什麼結果", 96) +
      `<label class="switch" style="margin-top:6px"><input type="checkbox" ${at("flow")} ${b.flow ? "checked" : ""}> 有先後順序（顯示編號與箭頭）</label>` +
      area("example", "例子", "選填；預設收合，學員點「看例子」才展開") +
      `<div class="grid c2" style="gap:0 14px"><div>${line("discLabel", "DiSC 區標題", "留空＝「搭配 DiSC」", "搭配 DiSC")}</div><div><label class="tb-f">顏色</label><select ${at("color")}><option value="">自動（依段落換色）</option>${Object.entries(TB_COLORS).map(([v, t]) => `<option value="${v}" ${b.color === v ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>` +
      area("disc", "搭配 DiSC 的內容", "選填") + line("keywords", "關鍵字", "用「、」分開；學員點了會開啟 Google 搜尋");
    case "toc": return line("title", "目錄標題", "選填") + `<p class="small muted" style="margin:8px 0 0">會自動列出本篇的「標題」與「觀念卡」，點了就跳過去；之後增減內容不用回來改。</p>`;
  }
  return "";
}

/* 這些區塊的按鈕；回傳 true 表示有處理、需要重畫 */
function tbAdminClick(t, blocks) {
  const d = t.dataset, mv = (a, i, j) => { if (a[j]) [a[i], a[j]] = [a[j], a[i]]; };
  if (d.itadd !== undefined) { const b = blocks[+d.itadd]; b.items.push(TB_NEW[b.type]().items[0]); return true; }
  if (d.itrm) { const [i, k] = d.itrm.split(":").map(Number), x = blocks[i].items[k]; if (!Object.values(x).some(v => String(v || "").trim()) || confirm("確定刪除這一項？")) blocks[i].items.splice(k, 1); return true; }
  if (d.itmv) { const [i, k, s] = d.itmv.split(":").map(Number); mv(blocks[i].items, k, k + s); return true; }
  if (d.art !== undefined) { const [i, k, id] = d.art.split(":"); blocks[+i].items[+k].art = id; return true; }
  return false;
}
