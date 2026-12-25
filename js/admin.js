/* 管理後台 */
const root = $("#root");
let PW = null, CFG = null, view = "settings", sub = {};
const A = (name, args = {}) => rpc(name, { pw: PW, ...args });
const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
const busy = async (btn, fn) => { const t = btn.textContent; btn.disabled = true; try { await fn(); } catch (e) { toast("失敗：" + (e.message || e)); console.error(e); } btn.disabled = false; btn.textContent = t; };
const lines = s => s.split("\n").map(x => x.trim()).filter(Boolean);

/* ---------- 登入 ---------- */
function loginView(err = "") {
  $("#logout").classList.add("hidden");
  root.innerHTML = `<div class="card narrow" style="margin:40px auto"><h1>🔐 管理員登入</h1>
    <label class="f" for="pw">管理員密碼</label><input type="password" id="pw" autofocus>
    <p class="small" style="color:var(--danger);min-height:1.4em">${esc(err)}</p>
    <button id="login">登入</button></div>`;
  const go = () => busy($("#login"), async () => {
    const pw = $("#pw").value;
    if (await rpc("admin_login", { pw })) { PW = pw; store.set("admin_pw", pw); await boot(); } else loginView("密碼不正確");
  });
  $("#login").onclick = go; $("#pw").onkeydown = e => { if (e.key === "Enter") go(); };
}
$("#logout").onclick = () => { store.del("admin_pw"); PW = null; loginView(); };

/* ---------- 版型 ---------- */
const NAV = [
  ["settings", "基本設定"], ["home", "首頁內容"], ["_", "解密工具"], ["tools", "教材管理"],
  ["_", "看懂自己"], ["introSelf", "測評開頭文字"], ["self", "題目與設定"], ["selfTypes", "結果類型內容"], ["results", "填答者結果"], ["report", "彙總報表"], ["logicSelf", "計分邏輯"],
  ["_", "識別他人"], ["introQuick", "快速判斷：文字"], ["introOthers", "詳細識別：開頭文字"], ["others", "題目管理"], ["othersTypes", "結果類型內容"], ["logicOthers", "計分邏輯"],
  ["_", "彈性調適"], ["types", "四型基本應對"], ["combos", "應對神器建議"], ["chSet", "情境挑戰設定"], ["chStats", "情境挑戰紀錄"]
];
function shell() {
  $("#logout").classList.remove("hidden");
  root.innerHTML = `<div class="admin-layout"><nav class="sidenav">${NAV.map(([id, t]) => id === "_" ? `<div class="grp">${t}</div>` : `<button data-v="${id}" class="${view === id ? "on" : ""}">${t}</button>`).join("")}</nav><section id="view"></section></div>`;
  $$(".sidenav button").forEach(b => b.onclick = () => { view = b.dataset.v; shell(); render(); });
}
async function boot() { CFG = await A("admin_get_config"); shell(); render(); }
async function render() {
  const v = $("#view"); v.innerHTML = `<p class="muted">載入中…</p>`;
  try { await ({ settings: vSettings, home: vHome, introSelf: () => vIntro("self"), introOthers: () => vIntro("others"), introQuick: vIntroQuick, tools: vTools, self: () => vQuestions("self"), others: () => vQuestions("others"), selfTypes: () => vResultTypes("self"), othersTypes: () => vResultTypes("others"), results: vResults, report: vReport, logicSelf: () => vLogic("self"), logicOthers: () => vLogic("others"), types: vTypes, combos: vCombos, chSet: vChSet, chStats: vChStats }[view])(); }
  catch (e) { if (/unauthorized|28000/.test(e.message)) { store.del("admin_pw"); loginView("登入已失效，請重新登入"); } else v.innerHTML = `<div class="card"><h2>載入失敗</h2><p class="muted">${esc(e.message)}</p></div>`; }
}

/* ---------- 基本設定 ---------- */
const FNAME = { tools: "01 解密工具", self: "02 看懂自己", others: "03 識別他人", adapt: "04 彈性調適" };
async function vSettings() {
  CFG = await A("admin_get_config");
  const [arts, qs, res, mkRows] = await Promise.all([A("admin_list_articles"), select("questions", "select=kind"), A("admin_list_results"), select("site_content", "key=eq.mascot&select=key,data")]);
  const mascotOn = !(mkRows[0] && mkRows[0].data && mkRows[0].data.enabled === false);
  $("#view").innerHTML = `
  <div class="grid c4"><div class="card stat">教材<b>${arts.length}</b></div><div class="card stat">自測題目<b>${qs.filter(q => q.kind === "self").length}</b></div>
    <div class="card stat">識別題目<b>${qs.filter(q => q.kind === "others").length}</b></div><div class="card stat">填答人數<b>${res.length}</b></div></div>
  <div class="card" style="margin-top:16px"><h2>🔒 功能解鎖密碼</h2><p class="muted">勾選「需要密碼」後，學員進入該功能需輸入密碼（可依課程進度逐步開放）。密碼欄留空＝不變更。</p>
    ${Object.keys(FNAME).map(k => { const l = CFG.locks[k] || {}; return `
    <div class="row" style="padding:10px 0;border-top:1px solid var(--line)"><b style="width:130px">${FNAME[k]}</b>
      <label class="switch"><input type="checkbox" data-lock="${k}" ${l.on ? "checked" : ""}> 需要密碼</label>
      <input type="text" data-pw="${k}" placeholder="新密碼（留空不變更）" style="max-width:220px">
      <button class="ghost sm" data-blank="${k}">設為空白密碼</button>
      <span class="small muted">${l.blank ? "目前：空白密碼（直接按解鎖即可）" : "目前：已設定密碼"}</span></div>`; }).join("")}
    <p><button id="saveLocks">儲存解鎖設定</button></p></div>
  <div class="card"><h2>🐦 吉祥物</h2><p class="muted">前台使用老鷹（D）、鸚鵡（i）、鴿子（S）、貓頭鷹（C）四隻吉祥物。關閉後，前台立即回復成沒有任何吉祥物的版面（學員重新整理頁面後生效）。</p>
    <label class="switch"><input type="checkbox" id="mkOn" ${mascotOn ? "checked" : ""}> 在前台顯示吉祥物</label>
    <p><button id="saveMk">儲存吉祥物設定</button></p></div>
  <div class="card"><h2>🛡️ 管理員密碼</h2><p class="muted">目前${CFG.admin_pw_blank ? "為<b>空白密碼</b>（任何人知道網址都能登入後台，建議設定密碼）" : "已設定密碼"}。</p>
    <div class="row"><input type="text" id="newAdminPw" placeholder="新的管理員密碼" style="max-width:260px"><button id="saveAdminPw">更新密碼</button><button class="ghost" id="blankAdminPw">設為空白</button></div></div>`;
  $("#saveLocks").onclick = e => busy(e.target, async () => {
    const locks_on = {}, lock_pw = {};
    $$("[data-lock]").forEach(c => locks_on[c.dataset.lock] = c.checked);
    $$("[data-pw]").forEach(i => { if (i.value) lock_pw[i.dataset.pw] = i.value; });
    await A("admin_update_config", { patch: { locks_on, lock_pw } }); toast("已儲存"); vSettings();
  });
  $("#saveMk").onclick = e => busy(e.target, async () => { await A("admin_upsert_site", { p_key: "mascot", p_data: { enabled: $("#mkOn").checked } }); toast("已儲存"); vSettings(); });
  $$("[data-blank]").forEach(b => b.onclick = () => busy(b, async () => { await A("admin_update_config", { patch: { lock_pw: { [b.dataset.blank]: "" } } }); toast("已設為空白密碼"); vSettings(); }));
  const setAdmin = pw => async () => { await A("admin_update_config", { patch: { new_admin_pw: pw() } }); PW = pw(); store.set("admin_pw", PW); toast("管理員密碼已更新"); vSettings(); };
  $("#saveAdminPw").onclick = e => { if (!$("#newAdminPw").value) return toast("請輸入新密碼"); busy(e.target, setAdmin(() => $("#newAdminPw").value)); };
  $("#blankAdminPw").onclick = e => { if (confirm("確定將管理員密碼設為空白？")) busy(e.target, setAdmin(() => "")); };
}

/* ---------- 首頁內容 ---------- */
async function vHome() {
  const rows = await select("site_content", "key=eq.home&select=key,data");
  const custom = rows.length > 0, H = getHome(Object.fromEntries(rows.map(r => [r.key, r.data]))), c = H.copyright, h = H.copyrightHome;
  const F = { tools: ["01", "t-D"], self: ["02", "t-I"], others: ["03", "t-S"], adapt: ["04", "t-C"] };
  const sizeCtl = (k, label, def = 100, min = HOME_SIZE_RANGE[0], max = HOME_SIZE_RANGE[1], step = 5) => `<div class="sizectl"><span class="small">${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${H.sizes[k]}" data-sz="${k}" data-szdef="${def}" aria-label="${label}"><b data-szv="${k}">${H.sizes[k]}%</b><button type="button" class="ghost sm" data-szreset="${k}">預設</button></div>`;
  $("#view").innerHTML = `<div class="card"><div class="row between"><h2>預覽</h2><span class="small muted">即時顯示你目前輸入的文字與大小（尚未儲存）</span></div>
    <div class="home-preview" id="homePreview" aria-label="首頁預覽"></div></div>
  <div class="card" style="margin-top:16px"><div class="row between"><h2>🏠 前台首頁內容 ${custom ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : `<span class="small muted">（預設）</span>`}</h2>
    <a class="btn ghost sm" href="index.html" target="_blank" rel="noopener">開啟前台預覽 ↗</a></div>
    <p class="muted">編輯學員首頁看到的所有文字。儲存後重新整理前台即可生效。</p>
    <h3>網站與主視覺</h3>
    <label class="f">網站名稱（左上角與瀏覽器分頁標題）</label><input type="text" data-k="siteName" value="${esc(H.siteName)}">
    <label class="f">主視覺標題</label><input type="text" data-k="heroTitle" value="${esc(H.heroTitle)}">${sizeCtl("heroTitle", "標題大小")}
    <label class="f">主視覺說明文字</label><textarea data-k="heroText">${esc(H.heroText)}</textarea>${sizeCtl("heroText", "說明文字大小")}
    <h3 style="margin-top:20px">四大功能卡片</h3>
    <label class="f">卡片小標前綴（例如 STEP）</label><input type="text" data-k="stepLabel" value="${esc(H.stepLabel)}" style="max-width:200px">
    <div class="grid c2">${Object.keys(F).map(k => `<div class="box ${F[k][1]}"><b>${F[k][0]}</b>
      <label class="f">名稱</label><input type="text" data-fk="${k}" data-f="name" value="${esc(H.features[k].name)}">
      <label class="f">說明</label><textarea data-fk="${k}" data-f="desc" style="min-height:64px">${esc(H.features[k].desc)}</textarea></div>`).join("")}</div>
    ${sizeCtl("featName", "卡片名稱大小（四張卡片一起）")}${sizeCtl("featDesc", "卡片說明大小（四張卡片一起）")}
    ${sizeCtl("blockT", "卡片色塊透明度（數字越大越透明，0% ＝ 完全塗滿）", 78, 0, 95, 1)}
    <h3 style="margin-top:20px">其他文字</h3>
    <label class="f">解鎖視窗提示文字</label><input type="text" data-k="lockTitleHint" value="${esc(H.lockTitleHint)}">
    <label class="f">頁尾「管理後台」連結文字</label><input type="text" data-k="adminLinkText" value="${esc(H.adminLinkText)}" style="max-width:260px">
    <h3 style="margin-top:20px">©️ 頁尾版權文字</h3>
    <p class="muted small" style="margin:0">頁面最下方的版權文字分兩種：首頁（主頁面）一種，其他功能頁面（解密工具、看懂自己、識別他人、彈性調適）共用另一種。</p>
    <div class="box" style="margin-top:10px"><b>首頁（主頁面）</b>
      <label class="switch" style="margin-top:6px"><input type="checkbox" id="cpHomeOn" ${h.enabled ? "checked" : ""}> 顯示版權文字</label>
      <label class="f">標題（可留空）</label><input type="text" id="cpHomeTitle" value="${esc(h.title)}">
      <label class="f">內容（支援 **粗體**、- 清單、[文字](網址)）</label><textarea id="cpHomeText" style="min-height:90px">${esc(h.text)}</textarea></div>
    <div class="box" style="margin-top:10px"><b>其他功能頁面</b>
      <label class="switch" style="margin-top:6px"><input type="checkbox" id="cpOn" ${c.enabled ? "checked" : ""}> 顯示版權文字</label>
      <label class="f">標題（可留空）</label><input type="text" id="cpTitle" value="${esc(c.title)}">
      <label class="f">內容（支援 **粗體**、- 清單、[文字](網址)）</label><textarea id="cpText" style="min-height:90px">${esc(c.text)}</textarea></div>
    <div class="row" style="margin-top:16px"><button id="save">💾 儲存首頁內容</button><button class="ghost" id="reset" ${custom ? "" : "disabled"}>還原預設</button></div></div>`;
  // 即時預覽：把目前表單內容（文字＋大小）用前台同一個版面畫出來
  const sizesNow = () => { const s = {}; $$("[data-sz]").forEach(i => s[i.dataset.sz] = +i.value); return s; };
  const draftH = () => { const features = {}; Object.keys(F).forEach(k => features[k] = { name: $(`[data-fk="${k}"][data-f="name"]`).value, desc: $(`[data-fk="${k}"][data-f="desc"]`).value });
    return { ...H, heroTitle: $(`[data-k="heroTitle"]`).value, heroText: $(`[data-k="heroText"]`).value, stepLabel: $(`[data-k="stepLabel"]`).value, features, sizes: sizesNow() }; };
  const drawPreview = () => { $("#homePreview").innerHTML = homeHtml(draftH()); };
  $$("[data-k], [data-fk]").forEach(el => el.oninput = drawPreview);
  $$("[data-sz]").forEach(el => el.oninput = () => { $(`[data-szv="${el.dataset.sz}"]`).textContent = el.value + "%"; drawPreview(); });
  $$("[data-szreset]").forEach(b => b.onclick = () => { const r = $(`[data-sz="${b.dataset.szreset}"]`); r.value = r.dataset.szdef; r.oninput(); });
  drawPreview();
  $("#save").onclick = e => busy(e.target, async () => {
    const g = k => $(`[data-k="${k}"]`).value.trim(), features = {};
    Object.keys(F).forEach(k => features[k] = { name: $(`[data-fk="${k}"][data-f="name"]`).value.trim(), desc: $(`[data-fk="${k}"][data-f="desc"]`).value.trim() });
    const data = { siteName: g("siteName"), heroTitle: g("heroTitle"), heroText: g("heroText"), stepLabel: g("stepLabel"), lockTitleHint: g("lockTitleHint"), adminLinkText: g("adminLinkText"), features, sizes: sizesNow(),
      copyright: { enabled: $("#cpOn").checked, title: $("#cpTitle").value.trim(), text: $("#cpText").value.trim() },
      copyrightHome: { enabled: $("#cpHomeOn").checked, title: $("#cpHomeTitle").value.trim(), text: $("#cpHomeText").value.trim() } };
    if (!data.siteName || !data.heroTitle) return toast("網站名稱與主視覺標題不可空白");
    await A("admin_upsert_site", { p_key: "home", p_data: data }); toast("已儲存"); vHome();
  });
  $("#reset").onclick = e => { if (confirm("還原為預設的首頁內容？")) busy(e.target, async () => { await A("admin_delete_site", { p_key: "home" }); toast("已還原"); vHome(); }); };
}

/* ---------- 測評開頭文字（看懂自己 / 識別他人，各自獨立頁面）---------- */
async function vIntro(kind) {
  const rows = await select("site_content", `key=eq.intro_${kind}&select=key,data`);
  const map = Object.fromEntries(rows.map(r => [r.key, r.data]));
  const KINDS = { self: "🪞 看懂自己（學員按下功能後的第一個畫面）", others: "🔍 識別他人：詳細識別的開頭畫面" };
  const card = kind => {
    const I = getIntro(map, kind), custom = !!map["intro_" + kind];
    return `<div class="card" data-kind="${kind}"><h2>${KINDS[kind]} ${custom ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : `<span class="small muted">（預設）</span>`}</h2>
      <label class="f">頁面標題</label><input type="text" data-f="title" value="${esc(I.title)}">
      <label class="f">說明文字</label><textarea data-f="subtitle" style="min-height:64px">${esc(I.subtitle)}</textarea>
      <label class="f">提醒區塊標題（留空＝不顯示標題）</label><input type="text" data-f="noticeTitle" value="${esc(I.noticeTitle)}">
      <label class="f">提醒事項（每行一條，支援 **粗體**；全部清空＝不顯示提醒區塊）</label><textarea data-f="notices">${esc(I.notices.join("\n"))}</textarea>
      <label class="f">作答方式標題（留空＝不顯示）</label><input type="text" data-f="howTitle" value="${esc(I.howTitle)}">
      <label class="f">作答方式說明（留空＝不顯示）</label><textarea data-f="howText" style="min-height:64px">${esc(I.howText)}</textarea>
      ${kind === "self" ? `<div class="grid c2"><div><label class="f">姓名欄位標籤</label><input type="text" data-f="nameLabel" value="${esc(I.nameLabel)}"></div>
        <div><label class="f">姓名欄位提示文字</label><input type="text" data-f="namePlaceholder" value="${esc(I.namePlaceholder)}"></div></div>` : ""}
      <label class="f">開始按鈕文字</label><input type="text" data-f="startBtn" value="${esc(I.startBtn)}" style="max-width:240px">
      ${kind === "others" ? `<label class="f">結果頁最下方的提示框文字（學員看完識別結果後出現；支援 **粗體**；留空＝不顯示）</label><textarea data-f="resultNote" style="min-height:84px">${esc(I.resultNote || "")}</textarea>` : ""}
      <div class="row" style="margin-top:14px"><button data-save="${kind}">💾 儲存</button><button class="ghost" data-reset="${kind}" ${custom ? "" : "disabled"}>還原預設</button></div></div>`;
  };
  $("#view").innerHTML = `<p class="muted">${kind === "self" ? "編輯學員進入「看懂自己」後，開始作答前看到的所有文字。" : "編輯學員選擇「詳細識別」（逐題作答）後，開始作答前看到的文字。「心態準備」、選擇方式與「快速判斷」的文字，請到左側選單的「快速判斷：文字」編輯。"}儲存後重新整理前台即可生效。</p>${card(kind)}`;
  $$("[data-save]").forEach(b => b.onclick = () => busy(b, async () => {
    const c = $(`[data-kind="${kind}"]`), g = f => { const e = $(`[data-f="${f}"]`, c); return e ? e.value.trim() : DEFAULT_INTRO[kind][f]; };
    const data = { title: g("title"), subtitle: g("subtitle"), noticeTitle: g("noticeTitle"), notices: lines(g("notices")), howTitle: g("howTitle"), howText: g("howText"), nameLabel: g("nameLabel"), namePlaceholder: g("namePlaceholder"), startBtn: g("startBtn") };
    if (kind === "others") {
      data.resultNote = g("resultNote"); // 空字串＝不顯示提示框
      const old = map["intro_others"] || {}; // 保留先前存在這裡的快速判斷文字（心態準備、提示框），避免被覆蓋掉
      ["mindsetTitle", "mindset", "quickNote"].forEach(k => { if (old[k] !== undefined) data[k] = old[k]; });
    }
    if (!data.title || !data.startBtn) return toast("頁面標題與開始按鈕文字不可空白");
    await A("admin_upsert_site", { p_key: "intro_" + kind, p_data: data }); toast("已儲存"); vIntro(kind);
  }));
  $$("[data-reset]").forEach(b => b.onclick = () => { if (confirm("還原為預設文字？")) busy(b, async () => { await A("admin_delete_site", { p_key: "intro_" + kind }); toast("已還原"); vIntro(kind); }); });
}

/* ---------- 解密工具：教材 ---------- */
let editing = null;
async function vTools() {
  const [arts, cats] = await Promise.all([A("admin_list_articles"), select("article_categories", "order=sort.asc,created_at.asc")]);
  if (editing) return articleEditor(cats);
  // 依分類分組（分類順序 → 教材順序），沒有分類的教材放最後
  const groups = cats.map(c => ({ cat: c, items: arts.filter(a => a.category_id === c.id) }));
  const rest = arts.filter(a => !cats.some(c => c.id === a.category_id));
  if (rest.length) groups.push({ cat: null, items: rest });
  const catOptions = sel => `<option value="">未分類</option>${cats.map(c => `<option value="${c.id}" ${sel === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}`;
  const artRow = (a, i, n) => `<tr><td><button class="ghost sm" data-up="${a.id}" ${i === 0 ? "disabled" : ""}>↑</button> <button class="ghost sm" data-down="${a.id}" ${i === n - 1 ? "disabled" : ""}>↓</button></td>
      <td><b>${esc(a.title)}</b><div class="small muted">${esc(a.summary)}</div></td>
      <td><select data-setcat="${a.id}" style="min-width:110px">${catOptions(a.category_id)}</select></td>
      <td>${a.published ? "公開" : "隱藏"}</td>
      <td class="small">${new Date(a.updated_at).toLocaleDateString("zh-TW")}</td>
      <td><button class="soft sm" data-edit="${a.id}">編輯</button> <button class="danger sm" data-del="${a.id}">刪除</button></td></tr>`;
  $("#view").innerHTML = `<div class="card"><h2>教材分類</h2>
    ${cats.map((c, i) => `<div class="row" style="gap:8px;margin-top:8px">
      <button class="ghost sm" data-catup="${c.id}" ${i === 0 ? "disabled" : ""}>↑</button><button class="ghost sm" data-catdown="${c.id}" ${i === cats.length - 1 ? "disabled" : ""}>↓</button>
      <input type="text" data-catname="${c.id}" value="${esc(c.name)}" maxlength="40" style="max-width:240px">
      <button class="soft sm" data-catsave="${c.id}">儲存名稱</button><button class="danger sm" data-catdel="${c.id}">刪除分類</button>
      <span class="small muted">${groups.find(g => g.cat && g.cat.id === c.id).items.length} 篇教材</span></div>`).join("") || `<p class="muted">目前沒有分類。</p>`}
    <div class="row" style="gap:8px;margin-top:14px"><input type="text" id="newCat" placeholder="新分類名稱，例如：實務應用" maxlength="40" style="max-width:280px"><button id="addCat" class="soft">＋ 新增分類</button></div></div>
  <div class="card" style="margin-top:16px"><div class="row between"><h2>教材列表</h2><button id="newArt">＋ 新增教材</button></div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th>順序</th><th>標題</th><th>分類</th><th>狀態</th><th>更新</th><th></th></tr></thead><tbody>
    ${groups.map(g => `<tr class="cathead"><td colspan="6">${g.cat ? esc(g.cat.name) : "未分類"}（${g.items.length}）</td></tr>${g.items.map((a, i) => artRow(a, i, g.items.length)).join("") || `<tr><td colspan="6" class="muted small">這個分類目前沒有教材</td></tr>`}`).join("")}
    </tbody></table></div></div>`;
  const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok); vTools(); } catch (e) { toast("失敗：" + (e.message || e)); console.error(e); } };
  // --- 分類管理 ---
  $("#addCat").onclick = () => { const name = $("#newCat").value.trim(); if (!name) return toast("請輸入分類名稱");
    run(() => A("admin_upsert_category", { r: { name, sort: (cats.at(-1)?.sort ?? 0) + 10 } }), "已新增分類"); };
  $$("[data-catsave]").forEach(b => b.onclick = () => { const c = cats.find(x => x.id === b.dataset.catsave), name = $(`[data-catname="${c.id}"]`).value.trim(); if (!name) return toast("分類名稱不可空白");
    run(() => A("admin_upsert_category", { r: { id: c.id, name, sort: c.sort } }), "已儲存"); });
  $$("[data-catdel]").forEach(b => b.onclick = () => { const c = cats.find(x => x.id === b.dataset.catdel);
    if (confirm(`確定刪除分類「${c.name}」？此分類下的教材會變成「未分類」，教材本身不會被刪除。`)) run(() => A("admin_delete_category", { p_id: c.id }), "已刪除分類"); });
  const moveCat = (id, d) => () => { const i = cats.findIndex(c => c.id === id), arr = cats.slice(); [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
    run(async () => { for (let k = 0; k < arr.length; k++) if (arr[k].sort !== (k + 1) * 10) await A("admin_upsert_category", { r: { id: arr[k].id, name: arr[k].name, sort: (k + 1) * 10 } }); }); };
  $$("[data-catup]").forEach(b => b.onclick = moveCat(b.dataset.catup, -1));
  $$("[data-catdown]").forEach(b => b.onclick = moveCat(b.dataset.catdown, 1));
  // --- 教材 ---
  $("#newArt").onclick = () => { editing = { title: "", summary: "", sort: (arts.at(-1)?.sort ?? 0) + 10, published: true, blocks: [], category_id: cats[0]?.id ?? null }; vTools(); };
  $$("[data-edit]").forEach(b => b.onclick = () => { editing = JSON.parse(JSON.stringify(arts.find(a => a.id === b.dataset.edit))); vTools(); });
  $$("[data-del]").forEach(b => b.onclick = () => { if (confirm("確定刪除這篇教材？")) busy(b, async () => { await A("admin_delete_article", { p_id: b.dataset.del }); toast("已刪除"); vTools(); }); });
  $$("[data-setcat]").forEach(s => s.onchange = () => { const a = arts.find(x => x.id === s.dataset.setcat), maxSort = Math.max(0, ...arts.map(x => x.sort));
    // 換分類後排在新分類的最後面
    run(() => A("admin_upsert_article", { r: { ...a, category_id: s.value || null, sort: maxSort + 10 } }), "已更新分類"); });
  const move = (id, d) => () => {
    const g = groups.find(x => x.items.some(a => a.id === id)), i = g.items.findIndex(a => a.id === id); if (!g.items[i + d]) return;
    [g.items[i], g.items[i + d]] = [g.items[i + d], g.items[i]];
    const order = groups.flatMap(x => x.items); // 全部重新編號，避免相同 sort
    run(async () => { for (let k = 0; k < order.length; k++) if (order[k].sort !== k * 10) await A("admin_upsert_article", { r: { ...order[k], sort: k * 10 } }); });
  };
  $$("[data-up]").forEach(b => b.onclick = move(b.dataset.up, -1));
  $$("[data-down]").forEach(b => b.onclick = move(b.dataset.down, 1));
}
const BTYPES = { heading: "標題", text: "文字", image: "圖片", video: "影片", pdf: "PDF", callout: "提示框", link: "連結", ...TB_TYPES };
function articleEditor(cats = []) {
  const e = editing, opened = new WeakSet(); // 進階區塊（FAQ／插圖卡片／觀念卡）預設收合，新增的自動展開
  $("#view").innerHTML = `<div class="card"><div class="row between"><h2>${e.id ? "編輯教材" : "新增教材"}</h2><button class="ghost" id="cancel">← 返回列表</button></div>
    <label class="f">標題</label><input type="text" id="aTitle" value="${esc(e.title)}">
    <label class="f">簡介（顯示於列表）</label><input type="text" id="aSum" value="${esc(e.summary)}">
    <label class="f">分類</label><select id="aCat" style="max-width:260px"><option value="">未分類</option>${cats.map(c => `<option value="${c.id}" ${e.category_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
    <label class="switch" style="margin-top:12px"><input type="checkbox" id="aPub" ${e.published ? "checked" : ""}> 公開給學員</label>
    <h3 style="margin-top:20px">內容區塊</h3><div id="blocks"></div>
    <div class="tb-adds">${[["基本", k => !TB_TYPES[k]], ["進階版面", k => TB_TYPES[k]]].map(([n, f]) => `<div><span>${n}</span>${Object.entries(BTYPES).filter(([k]) => f(k)).map(([k, t]) => `<button class="soft sm" data-add="${k}">＋ ${t}</button>`).join("")}</div>`).join("")}</div>
    <div class="row between" style="margin-top:20px"><button class="ghost" id="preview">👁 預覽</button><button id="save">💾 儲存教材</button></div>
    <div id="pv" class="hidden" style="margin-top:16px;border-top:2px solid var(--line);padding-top:8px"></div></div>`;
  const drawBlocks = () => {
    $("#blocks").innerHTML = e.blocks.map((b, i) => `<div class="blockedit"><div class="row between"><b>${i + 1}. ${BTYPES[b.type] || esc(b.type)}${TB_TYPES[b.type] ? ` <span class="muted">${esc(tbName(b))}</span>` : ""}</b>
      <span>${TB_TYPES[b.type] ? `<button class="soft sm" data-fold="${i}">${opened.has(b) ? "收合" : "✏️ 編輯"}</button> ` : ""}<select data-ins="${i}" class="sm" style="width:auto;display:inline-block" title="在這個區塊下面插入新的區塊"><option value="">＋ 在下面插入…</option>${Object.entries(BTYPES).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select>
      <button class="ghost sm" data-mv="${i}:-1">↑</button> <button class="ghost sm" data-mv="${i}:1">↓</button> <button class="danger sm" data-rm="${i}">✕</button></span></div>${TB_TYPES[b.type] && !opened.has(b) ? "" : blockFields(b, i)}</div>`).join("") || `<p class="muted">尚無內容，請使用下方按鈕新增區塊。</p>`;
  };
  const blockFields = (b, i) => {
    const inp = (f, ph = "", ta = false) => ta ? `<textarea data-bi="${i}" data-f="${f}" placeholder="${ph}">${esc(b[f] || "")}</textarea>` : `<input type="text" data-bi="${i}" data-f="${f}" placeholder="${ph}" value="${esc(b[f] || "")}">`;
    const up = (accept) => `<div class="row" style="margin-top:6px"><input type="file" accept="${accept}" data-up="${i}" style="max-width:300px"><span class="small muted" data-st="${i}">或貼上網址；檔案上限 50MB</span></div>`;
    switch (b.type) {
      case "heading": return inp("text", "標題文字");
      case "text": return inp("text", "支援 **粗體**、*斜體*、- 清單、[文字](網址)", true);
      case "callout": return `<select data-bi="${i}" data-f="tone" style="max-width:160px;margin-bottom:6px">${[["info", "ℹ️ 資訊"], ["tip", "💡 提示"], ["warn", "⚠️ 注意"]].map(([v, t]) => `<option value="${v}" ${b.tone === v ? "selected" : ""}>${t}</option>`).join("")}</select>${inp("text", "提示內容", true)}`;
      case "image": {
        const w = Math.min(100, Math.max(10, Math.round(+b.width) || 100));
        return inp("url", "圖片網址") + inp("caption", "圖說（選填）") + up("image/*") +
          `<div class="row" style="margin-top:10px;gap:10px"><b class="small">顯示大小</b>
            <input type="range" min="10" max="100" step="5" value="${w}" data-bi="${i}" data-f="width" style="max-width:240px">
            <span class="small" data-wv="${i}" style="min-width:42px"><b>${w}%</b></span>
            <b class="small" style="margin-left:8px">對齊</b>
            <select data-bi="${i}" data-f="align" style="max-width:110px">${[["left", "靠左"], ["center", "置中"], ["right", "靠右"]].map(([v, t]) => `<option value="${v}" ${(b.align || "left") === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <label class="switch" style="margin-top:10px"><input type="checkbox" data-bi="${i}" data-f="plate" ${b.plate ? "checked" : ""}> 深色模式加淺色底板<span class="small muted">（透明背景、深色文字的圖請勾選，深色模式才看得清楚）</span></label>`;
      }
      case "video": return inp("url", "影片網址（YouTube / Vimeo / mp4 檔案）") + inp("caption", "說明（選填）") + up("video/*");
      case "pdf": return inp("url", "PDF 網址") + inp("caption", "顯示名稱（選填）") + up("application/pdf");
      case "link": return inp("text", "按鈕文字") + inp("url", "連結網址");
      default: return tbFields(b, i); // FAQ、插圖卡片、觀念卡、快速目錄（js/teach-blocks-admin.js）
    }
  };
  drawBlocks();
  $("#cancel").onclick = () => { editing = null; vTools(); };
  const newBlock = type => { const b = TB_NEW[type] ? TB_NEW[type]() : { type, ...(type === "callout" ? { tone: "info" } : {}) }; opened.add(b); return b; };
  $$("[data-add]").forEach(b => b.onclick = () => { e.blocks.push(newBlock(b.dataset.add)); drawBlocks(); });
  const bl = $("#blocks");
  bl.addEventListener("input", ev => {
    const t = ev.target; if (t.dataset.bi === undefined) return;
    if (t.dataset.f === "width") { e.blocks[+t.dataset.bi].width = +t.value; $(`[data-wv="${t.dataset.bi}"]`, bl).innerHTML = `<b>${t.value}%</b>`; return; }
    const b = e.blocks[+t.dataset.bi], o = t.dataset.it === undefined ? b : b.items[+t.dataset.it];
    o[t.dataset.f] = t.type === "checkbox" ? t.checked : t.value;
  });
  bl.addEventListener("click", ev => {
    const t = ev.target.closest("button"); if (!t) return;
    if (t.dataset.fold !== undefined) { const b = e.blocks[+t.dataset.fold]; opened.has(b) ? opened.delete(b) : opened.add(b); return drawBlocks(); }
    if (tbAdminClick(t, e.blocks)) return drawBlocks();
    if (t.dataset.rm !== undefined) { const b = e.blocks[+t.dataset.rm]; if (TB_TYPES[b.type] && b.type !== "toc" && !confirm(`確定刪除整個「${TB_TYPES[b.type]} ${tbName(b)}」區塊？`)) return; e.blocks.splice(+t.dataset.rm, 1); drawBlocks(); }
    if (t.dataset.mv) { const [i, d] = t.dataset.mv.split(":").map(Number), j = i + d; if (e.blocks[j]) { [e.blocks[i], e.blocks[j]] = [e.blocks[j], e.blocks[i]]; drawBlocks(); } }
  });
  bl.addEventListener("change", async ev => {
    const t = ev.target;
    if (t.dataset.ins !== undefined) { if (t.value) { e.blocks.splice(+t.dataset.ins + 1, 0, newBlock(t.value)); drawBlocks(); } return; }
    if (t.dataset.up === undefined || !t.files[0]) return;
    const i = +t.dataset.up, it = t.dataset.upit, st = $(`[data-st="${it === undefined ? i : i + "-" + it}"]`, bl); st.textContent = "上傳中…"; t.disabled = true;
    try {
      const fd = new FormData(); fd.append("password", PW); fd.append("file", t.files[0]);
      const r = await fetch(MEDIA_FN, { method: "POST", headers: { apikey: SUPABASE_KEY }, body: fd }), j = await r.json();
      if (!r.ok) throw new Error(j.error || "上傳失敗");
      (it === undefined ? e.blocks[i] : e.blocks[i].items[+it]).url = j.url; if (!e.blocks[i].caption && e.blocks[i].type === "pdf") e.blocks[i].caption = j.name; drawBlocks(); toast("上傳完成");
    } catch (err) { st.textContent = "上傳失敗：" + err.message; t.disabled = false; }
  });
  const sync = () => { e.title = $("#aTitle").value.trim(); e.summary = $("#aSum").value.trim(); e.published = $("#aPub").checked; e.category_id = $("#aCat").value || null; };
  $("#preview").onclick = () => { sync(); const p = $("#pv"); p.classList.toggle("hidden"); p.innerHTML = `<h1>${esc(e.title)}</h1><p class="muted">${esc(e.summary)}</p>${renderBlocks(e.blocks)}`; };
  $("#save").onclick = ev => busy(ev.target, async () => {
    sync(); if (!e.title) return toast("請輸入標題");
    e.id = await A("admin_upsert_article", { r: e }); toast("已儲存"); editing = null; vTools();
  });
}

/* ---------- 識別他人「快速判斷」的所有文字（心態準備、選擇方式、兩個問題、結果頁；key: others_quick）---------- */
const QUICK_FORM = [
  ["① 心態準備（學員按下「識別他人」後的第一個畫面）", [
    ["heroTitle", "頁面大標題", "t"], ["mindsetTitle", "區塊標題", "t"],
    ["mindset", "心態準備要點（每行一條，支援 **粗體**（只加粗、不加螢光筆）；學員須逐項勾選才能進入下一頁；不可清空）", "l", 6],
    ["mindsetNext", "「下一步」按鈕文字", "t"], ["mindsetHint", "尚未全部勾選時的提示文字", "t"]]],
  ["② 選擇識別方式", [
    ["chooseTitle", "頁面標題", "t"], ["backMindset", "左上角返回按鈕文字", "t"],
    ["quickName", "「快速判斷」卡片標題", "t"], ["quickSub", "「快速判斷」卡片說明", "t"],
    ["detailName", "「詳細識別」卡片標題", "t"], ["detailSub", "「詳細識別」卡片說明", "t"]]],
  ["③ 快速判斷 第 1 步：上面或下面", [
    ["backLabel", "左上角「上一步」按鈕文字（第 1、2 步與結果頁共用）", "t"],
    ["q1Title", "問題標題", "t"], ["q1Hub", "中間圓球的字（每行一行）", "l", 3],
    ["q1Top", "上方選項的描述（每行一條）", "l", 3], ["q1Bottom", "下方選項的描述（每行一條）", "l", 3]]],
  ["④ 快速判斷 第 2 步：左側或右側", [
    ["q2Title", "問題標題", "t"], ["q2Hub", "中間圓球的字（每行一行）", "l", 3],
    ["q2Left", "左側選項的描述（每行一條）", "l", 3], ["q2LeftNote", "左側選項最下方的補充小字（留空＝不顯示）", "t", 0, true],
    ["q2Right", "右側選項的描述（每行一條）", "l", 3], ["q2RightNote", "右側選項最下方的補充小字（留空＝不顯示）", "t", 0, true]]],
  ["⑤ 快速判斷 結果頁", [
    ["resultKicker", "結果卡片上方的小標題", "t"],
    ["note", "結果下方的提示框文字（支援 **粗體**；留空＝不顯示）", "l", 3, true],
    ["againBtn", "「重新判斷」按鈕文字", "t"], ["detailBtn", "「改用詳細識別」按鈕文字", "t"], ["adaptBtn", "「前往彈性調適」按鈕文字", "t"]]]
];
async function vIntroQuick() {
  const rows = await select("site_content", "key=in.(others_quick,intro_others)&select=key,data");
  const map = Object.fromEntries(rows.map(r => [r.key, r.data]));
  const Q = getQuick(map), custom = !!map["others_quick"];
  const field = ([k, label, type, rows_]) => type === "l"
    ? `<label class="f">${label}</label><textarea data-q="${k}" data-list="1" style="min-height:${(rows_ || 3) * 26 + 20}px">${esc((Array.isArray(Q[k]) ? Q[k] : String(Q[k] || "").split("\n")).join("\n"))}</textarea>`
    : `<label class="f">${label}</label><input type="text" data-q="${k}" value="${esc(Q[k])}">`;
  $("#view").innerHTML = `<p class="muted">編輯「識別他人」入口與「快速判斷」畫面的所有文字（與「詳細識別」的文字分開，詳細識別請到「詳細識別：開頭文字」）。結果頁的風格名稱與一句話說明，請到「結果類型內容」修改。儲存後重新整理前台即可生效。</p>
    <div id="qForm">${QUICK_FORM.map(([title, fs]) => `<div class="card" style="margin-top:16px"><h2>${title}</h2>${fs.map(field).join("")}</div>`).join("")}</div>
    <div class="row" style="margin-top:16px"><button id="qSave">💾 儲存</button><button class="ghost" id="qReset" ${custom ? "" : "disabled"}>還原預設</button>${custom ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : `<span class="small muted">（目前為預設）</span>`}</div>`;
  $("#qSave").onclick = e => busy(e.target, async () => {
    const data = {};
    for (const el of $$("#qForm [data-q]")) {
      const k = el.dataset.q, optional = QUICK_FORM.some(([, fs]) => fs.some(f => f[0] === k && f[4]));
      let v = el.dataset.list ? lines(el.value) : el.value.trim();
      if (el.dataset.list && k === "note") v = el.value.trim(); // 提示框是一段文字，不拆成行
      if (!optional && (Array.isArray(v) ? !v.length : !v)) return toast("有欄位是空白的，請填寫（只有「補充小字」和「結果下方的提示框文字」可以留空）");
      data[k] = v;
    }
    await A("admin_upsert_site", { p_key: "others_quick", p_data: data }); toast("已儲存"); vIntroQuick();
  });
  $("#qReset").onclick = e => { if (confirm("還原為預設文字？")) busy(e.target, async () => {
    await A("admin_delete_site", { p_key: "others_quick" });
    const old = map["intro_others"]; // 一併清掉先前存在「開頭文字」裡的快速判斷文字，才會真的回到預設
    if (old && ["mindsetTitle", "mindset", "quickNote"].some(k => old[k] !== undefined)) { const c = { ...old }; ["mindsetTitle", "mindset", "quickNote"].forEach(k => delete c[k]); await A("admin_upsert_site", { p_key: "intro_others", p_data: c }); }
    toast("已還原"); vIntroQuick();
  }); };
}

/* ---------- 題目管理（self / others）---------- */
async function vQuestions(kind) {
  const qs = await select("questions", `kind=eq.${kind}&order=sort.asc,updated_at.asc`);
  CFG = await A("admin_get_config");
  const isSelf = kind === "self";
  const siteQ = isSelf ? Object.fromEntries((await select("site_content", "key=in.(self_result,self_extra)&select=key,data")).map(r => [r.key, r.data])) : {};
  const sr = isSelf ? getSelfResult(siteQ) : null;
  $("#view").innerHTML = `
  ${isSelf ? `<div class="card"><h2>⚙️ 測評設定</h2>
    <label class="switch"><input type="checkbox" id="cRand" ${CFG.randomize ? "checked" : ""}> 題目順序隨機打亂（每位填答者不同；四個選項一律隨機排列）</label>
    <label class="switch" style="margin-top:8px"><input type="checkbox" id="cShow" ${CFG.show_results ? "checked" : ""}> 公開測評結果給填答者（勾選＝填答完即可看結果，且下次進入仍可看到上次結果；未勾選＝僅告知已完成）</label>
    <label class="f">輔型判定門檻（分數差 ≤ 此值才顯示「主型＋輔型」；0＝只顯示主型）</label><input type="number" id="cGap" min="0" max="50" value="${CFG.secondary_gap}" style="max-width:120px">
    <p><button id="saveCfg">儲存設定</button></p></div>
  <div class="card" style="margin-top:16px"><h2>結果頁設定</h2>
    <label class="switch"><input type="checkbox" id="srFeedback" ${sr.feedbackEnabled ? "checked" : ""}> 顯示「評估結果的準確度回饋」（1–5 分滑桿；取消勾選＝學員結果頁不出現這個功能）</label>
    <label class="switch" style="margin-top:10px"><input type="checkbox" id="srHlOn" ${sr.highlightEnabled !== false ? "checked" : ""}> 顯示回饋下方的提示文字（取消勾選＝整段文字不出現）</label>
    <label class="f">提示文字（支援 **粗體**；留空＝不顯示）</label>
    <textarea id="srHighlight" style="min-height:76px">${esc(sr.highlight)}</textarea>
    <div class="sizectl"><span class="small">文字大小</span><input type="range" min="50" max="250" step="5" id="srHlSize" value="${Math.min(250, Math.max(50, +sr.highlightSize || 100))}" aria-label="提示文字大小"><b id="srHlSizeV">${Math.min(250, Math.max(50, +sr.highlightSize || 100))}%</b><button type="button" class="ghost sm" id="srHlSizeReset">預設</button></div>
    <p class="small muted" style="margin:10px 0 4px">預覽（學員結果頁看到的樣子）：</p>
    <div class="home-preview"><div class="hl-note" id="srHlPrev"></div></div>
    <p><button id="saveSr">儲存結果頁設定</button></p></div>${selfExtraHtml(getSelfExtra(siteQ))}` : ""}
  <div class="card" style="margin-top:16px"><div class="row between"><h2>${isSelf ? "🪞 看懂自己：題目" : "🔍 識別他人：題目"}（共 ${qs.length} 題）</h2><button id="addQ">＋ 新增題目</button></div>
    <p class="muted">${isSelf ? "每題四個行為描述，各自對應一種風格；填答者選出「最像」與「最不像」。" : "每題四個行為線索，各自對應一種風格；填答者選出最符合該人的一項。"}修改後請按該題的「儲存」。</p>
    <div id="qlist">${qs.map((q, i) => qCard(q, i, qs.length)).join("")}</div></div>`;
  if (isSelf) selfExtraBind(() => vQuestions(kind));
  if (isSelf) $("#saveCfg").onclick = e => busy(e.target, async () => {
    await A("admin_update_config", { patch: { randomize: $("#cRand").checked, show_results: $("#cShow").checked, secondary_gap: +$("#cGap").value || 0 } }); toast("已儲存設定");
  });
  if (isSelf) {
    // 提示文字的即時預覽（文字、大小、是否顯示）
    const drawHl = () => { const p = $("#srHlPrev"), size = +$("#srHlSize").value, t = $("#srHighlight").value.trim(), on = $("#srHlOn").checked;
      $("#srHlSizeV").textContent = size + "%"; p.style.setProperty("--hl-size", size / 100);
      p.innerHTML = !on ? `<span class="muted small">（已設定為不顯示）</span>` : t ? md(t) : `<span class="muted small">（沒有文字，不會顯示）</span>`; };
    $("#srHighlight").oninput = $("#srHlSize").oninput = $("#srHlOn").onchange = drawHl;
    $("#srHlSizeReset").onclick = () => { $("#srHlSize").value = 100; drawHl(); };
    drawHl();
  }
  if (isSelf) $("#saveSr").onclick = e => busy(e.target, async () => {
    await A("admin_upsert_site", { p_key: "self_result", p_data: { feedbackEnabled: $("#srFeedback").checked, highlightEnabled: $("#srHlOn").checked, highlightSize: +$("#srHlSize").value, highlight: $("#srHighlight").value.trim() } });
    toast("已儲存結果頁設定");
  });
  $("#addQ").onclick = () => { $("#qlist").insertAdjacentHTML("beforeend", qCard({ id: "", prompt: "", options: TYPES.map(t => ({ text: "", type: t })), sort: (qs.at(-1)?.sort ?? 0) + 10 }, qs.length, qs.length + 1)); $("#qlist").lastElementChild.scrollIntoView({ behavior: "smooth" }); };
  const list = $("#qlist");
  list.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return; const card = b.closest(".qcard");
    if (b.dataset.act === "save") busy(b, async () => {
      const prompt = $(".qp", card).value.trim(), options = $$(".optedit", card).map(r => ({ type: $("select", r).value, text: $("input", r).value.trim() }));
      if (!prompt || options.some(o => !o.text)) return toast("題目與四個選項都需要填寫");
      const id = await A("admin_upsert_question", { r: { id: card.dataset.id || undefined, kind, sort: +card.dataset.sort, prompt, options } });
      card.dataset.id = id; toast("已儲存"); vQuestions(kind);
    });
    if (b.dataset.act === "del") { if (!card.dataset.id) return card.remove(); if (confirm("確定刪除此題？")) busy(b, async () => { await A("admin_delete_question", { p_id: card.dataset.id }); toast("已刪除"); vQuestions(kind); }); }
    if (b.dataset.act === "up" || b.dataset.act === "down") busy(b, async () => {
      const d = b.dataset.act === "up" ? -1 : 1, i = qs.findIndex(q => q.id === card.dataset.id), j = i + d; if (i < 0 || !qs[j]) return;
      const arr = qs.slice(); [arr[i], arr[j]] = [arr[j], arr[i]];
      for (let k = 0; k < arr.length; k++) if (arr[k].sort !== k * 10) await A("admin_upsert_question", { r: { ...arr[k], sort: k * 10 } });
      vQuestions(kind);
    });
  });
}
function qCard(q, i, n) {
  return `<div class="qcard" data-id="${q.id}" data-sort="${q.sort}"><div class="row between"><b>第 ${i + 1} 題</b>
    <span><button class="ghost sm" data-act="up" ${i === 0 ? "disabled" : ""}>↑</button> <button class="ghost sm" data-act="down" ${i >= n - 1 ? "disabled" : ""}>↓</button> <button class="danger sm" data-act="del">刪除</button></span></div>
    <label class="f">題目描述</label><input type="text" class="qp" value="${esc(q.prompt)}">
    <div class="opts">${q.options.map(o => `<div class="optedit"><select>${TYPES.map(t => `<option value="${t}" ${o.type === t ? "selected" : ""}>${TLABEL[t]} ${TNAME[t]}</option>`).join("")}</select><input type="text" value="${esc(o.text)}" placeholder="選項描述"></div>`).join("")}</div>
    <p style="margin:10px 0 0"><button data-act="save" class="sm">💾 儲存此題</button></p></div>`;
}

/* ---------- 填答者結果 ---------- */
let resGroup = "all"; // 填答者篩選範圍："all"＝全部、"none"＝未分組、其餘為群組 id（填答者結果與彙總報表共用）
async function loadResults() {
  const [all, groups] = await Promise.all([A("admin_list_results"), A("admin_list_groups")]);
  if (resGroup !== "all" && resGroup !== "none" && !groups.some(g => g.id === resGroup)) resGroup = "all"; // 群組已被刪除
  const inGroup = (r, id) => id === "all" ? true : id === "none" ? !r.group_id : r.group_id === id;
  return { all, groups, rows: all.filter(r => inGroup(r, resGroup)), count: id => all.filter(r => inGroup(r, id)).length,
    gname: id => (groups.find(g => g.id === id) || {}).name || "" };
}
/* 填答者的「顯示風格」：分數接近時（雙型並重／三型並重／四型均衡）顯示判讀結果，與學員結果頁一致。
   資料庫裡儲存的風格代碼（主型＋輔型）不變，只是顯示時依分數重新判讀。 */
function resultStyle(r) {
  const sc = { D: r.score_d, I: r.score_i, S: r.score_s, C: r.score_c }, pat = analyzeScores(sc), kind = pat.kind;
  const dots = ts => CIRCLE.filter(t => ts.includes(t)).map(t => TLABEL[t]).join("・");
  if (!r.style) return { kind: "old", label: "舊版", cls: "", st: `style="background:var(--muted)"`, t: (r.primary_types && r.primary_types[0]) || "D" };
  if (kind === "single") { const p = styleParts(r.style).p; return { kind, label: styleLabel(r.style), cls: `t-${p}`, st: "", t: p }; }
  const t0 = pat.high[0], cls = `t-${t0}`;
  if (kind === "dual") return { kind, label: `${dots(pat.high)} 並重`, cls, st: "", t: t0 };
  if (kind === "triple") return { kind, label: `${dots(pat.high)} 偏高`, cls, st: "", t: t0 };
  return { kind, label: "四型均衡", cls: "", st: `style="background:var(--brand)"`, t: "brand" };
}
/* 彙總報表「風格分布」的特殊類型項目（依圓形模型順序）*/
const SPECIAL_STYLES = [
  ...[["D", "I"], ["I", "S"], ["S", "C"], ["D", "C"], ["D", "S"], ["I", "C"]].map(([a, b]) => `${TLABEL[a]}・${TLABEL[b]} 並重`),
  ...CIRCLE.map(low => `${CIRCLE.filter(t => t !== low).map(t => TLABEL[t]).join("・")} 偏高`), "四型均衡"
];
async function vResults() {
  const { groups, rows, count, gname } = await loadResults();
  const cur = groups.find(g => g.id === resGroup);
  const filters = [["all", "全部"], ["none", "未分組"], ...groups.map(g => [g.id, g.name])];
  const rateText = r => r.accuracy_feedback || `<span class="muted">-</span>`;
  $("#view").innerHTML = `<div class="card"><h2>填答者群組</h2>
    <div class="row" style="gap:8px">${filters.map(([id, name]) => `<button class="${resGroup === id ? "" : "ghost"} sm" data-filter="${esc(id)}">${esc(name)}（${count(id)}）</button>`).join("")}</div>
    <div class="row" style="gap:8px;margin-top:14px"><input type="text" id="gNew" placeholder="新群組名稱，例如：11/16 課程群組" maxlength="40" style="max-width:280px"><button id="gAdd" class="soft">＋ 新增群組</button></div>
    ${cur ? `<div class="row" style="gap:8px;margin-top:10px"><input type="text" id="gRename" value="${esc(cur.name)}" maxlength="40" style="max-width:280px"><button id="gSave" class="soft">儲存名稱</button><button id="gDel" class="danger">刪除此群組</button></div>` : ""}</div>
  <div class="card" style="margin-top:16px"><div class="row between"><h2>填答者結果（${rows.length}）</h2><button class="soft" id="csv" ${rows.length ? "" : "disabled"}>⬇ 匯出 CSV</button></div>
    <div class="row" style="gap:8px;margin:8px 0"><span class="small muted" id="selCount">已勾選 0 位</span>
      <select id="bulkGroup" style="max-width:240px"><option value="__" selected disabled>選擇要移入的群組…</option><option value="">未分組（移出群組）</option>${groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}</select>
      <button class="soft sm" id="bulkMove" disabled>移入群組</button></div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th><input type="checkbox" id="selAll" aria-label="全選"></th><th>姓名</th><th>群組</th><th>風格</th><th>D</th><th>i</th><th>S</th><th>C</th><th>準確度回饋</th><th>填答時間</th><th></th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><input type="checkbox" data-sel="${r.id}"></td><td><b>${esc(r.user_name)}</b></td>
      <td>${r.group_id ? `<span class="pill" style="background:var(--brand)">${esc(gname(r.group_id))}</span>` : `<span class="muted small">未分組</span>`}</td>
      <td>${(() => { const x = resultStyle(r); return x.kind === "old" ? `<span class="muted small">舊版</span>` : `<span class="pill ${x.cls}" ${x.st}>${esc(x.label)}</span>`; })()}</td>
      <td>${r.score_d}</td><td>${r.score_i}</td><td>${r.score_s}</td><td>${r.score_c}</td><td class="small">${rateText(r)}</td><td class="small">${new Date(r.created_at).toLocaleString("zh-TW")}</td>
      <td><button class="danger sm" data-del="${r.id}">刪除</button></td></tr>`).join("") || `<tr><td colspan="11" class="muted">這個範圍目前沒有填答者</td></tr>`}</tbody></table></div></div>`;
  // --- 群組管理 ---
  $$("[data-filter]").forEach(b => b.onclick = () => { resGroup = b.dataset.filter; vResults(); });
  $("#gAdd").onclick = e => busy(e.target, async () => {
    const name = $("#gNew").value.trim(); if (!name) return toast("請輸入群組名稱");
    resGroup = await A("admin_upsert_group", { r: { name } }); toast("已新增群組"); vResults();
  });
  if (cur) {
    $("#gSave").onclick = e => busy(e.target, async () => {
      const name = $("#gRename").value.trim(); if (!name) return toast("群組名稱不可空白");
      await A("admin_upsert_group", { r: { id: cur.id, name } }); toast("已儲存"); vResults();
    });
    $("#gDel").onclick = e => { if (confirm(`確定刪除群組「${cur.name}」？群組內的填答者不會被刪除，會回到「未分組」。`)) busy(e.target, async () => {
      await A("admin_delete_group", { p_id: cur.id }); resGroup = "all"; toast("已刪除群組"); vResults(); }); };
  }
  // --- 勾選並移入群組 ---
  const selected = () => $$("[data-sel]:checked").map(c => c.dataset.sel);
  const refreshSel = () => { const n = selected().length; $("#selCount").textContent = `已勾選 ${n} 位`; $("#bulkMove").disabled = !n || $("#bulkGroup").value === "__"; $("#selAll").checked = rows.length > 0 && n === rows.length; };
  $$("[data-sel]").forEach(c => c.onchange = refreshSel);
  $("#selAll").onchange = e => { $$("[data-sel]").forEach(c => c.checked = e.target.checked); refreshSel(); };
  $("#bulkGroup").onchange = refreshSel;
  $("#bulkMove").onclick = e => busy(e.target, async () => {
    const v = $("#bulkGroup").value, ids = selected(); if (!ids.length || v === "__") return;
    await A("admin_set_results_group", { p_ids: ids, p_group: v || null });
    toast(v ? `已將 ${ids.length} 位移入「${gname(v)}」` : `已將 ${ids.length} 位移出群組`); vResults();
  });
  // --- 刪除單筆／匯出 ---
  $$("[data-del]").forEach(b => b.onclick = () => { const r = rows.find(x => x.id === b.dataset.del); if (confirm(`確定刪除「${r.user_name}」的測評結果？此動作無法復原。`)) busy(b, async () => { await A("admin_delete_result", { p_id: b.dataset.del }); toast("已刪除"); vResults(); }); });
  $("#csv").onclick = () => {
    const head = ["姓名", "群組", "風格", "主型", "輔型", "D", "i", "S", "C", "準確度回饋(1-5)", "填答時間"];
    const body = rows.map(r => { const x = resultStyle(r); return [r.user_name, gname(r.group_id), x.kind === "old" ? "" : x.label, r.primary_types[0], r.primary_types[1] || "", r.score_d, r.score_i, r.score_s, r.score_c, r.accuracy_feedback || "", new Date(r.created_at).toLocaleString("zh-TW")]; });
    const csv = [head, ...body].map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const scope = resGroup === "all" ? "" : "_" + (resGroup === "none" ? "未分組" : gname(resGroup)).replace(/[\\/:*?"<>|]/g, "-");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = `disc_results${scope}.csv`; a.click();
  };
}

/* ---------- 彙總報表 ---------- */
async function vReport() {
  const { groups, rows, count } = await loadResults();
  const n = rows.length;
  const scopeCard = `<div class="card"><div class="row" style="gap:10px"><b>統計範圍</b><select id="repGroup" style="max-width:280px">${[["all", "全部填答者"], ["none", "未分組"], ...groups.map(g => [g.id, g.name])]
    .map(([id, name]) => `<option value="${esc(id)}" ${resGroup === id ? "selected" : ""}>${esc(name)}（${count(id)}）</option>`).join("")}</select></div></div>`;
  const bindScope = () => { $("#repGroup").onchange = e => { resGroup = e.target.value; vReport(); }; };
  if (!n) { $("#view").innerHTML = scopeCard + `<div class="card" style="margin-top:16px"><h2>彙總報表</h2><p class="muted">這個範圍目前沒有填答資料。</p></div>`; bindScope(); return; }
  const avg = { D: 0, I: 0, S: 0, C: 0 }; rows.forEach(r => { avg.D += r.score_d; avg.I += r.score_i; avg.S += r.score_s; avg.C += r.score_c; }); TYPES.forEach(t => avg[t] = Math.round(avg[t] / n));
  const prim = { D: 0, I: 0, S: 0, C: 0 }; rows.forEach(r => prim[r.primary_types[0]]++);
  // 風格分布：12 種風格只統計「單一主型」者；分數接近的特殊類型（雙型並重／三型並重／四型均衡，判讀與學員結果頁一致）列在同一區塊下方
  const dist = Object.fromEntries([...STYLES.map(s => [styleLabel(s), 0]), ...SPECIAL_STYLES.map(s => [s, 0])]);
  const distNames = {}; // 每個風格的填答者姓名（滑鼠移到長條圖上時顯示）
  rows.forEach(r => { const x = resultStyle(r); if (x.kind !== "old" && dist[x.label] !== undefined) { dist[x.label]++; (distNames[x.label] = distNames[x.label] || []).push(r.user_name); } });
  const distTotal = rows.filter(r => r.style).length, maxS = Math.max(1, ...Object.values(dist));
  const distTip = label => dist[label] ? `${label}（${dist[label]} 人）\n${distNames[label].join("、")}` : "";
  const distRow = (label, cls, st) => `<div class="bar-row ${cls}" data-tip="${esc(distTip(label))}" style="grid-template-columns:110px 1fr 44px"><b>${esc(label)}</b><div class="track"><div class="fill" style="width:${dist[label] / maxS * 100}%;${st}"></div></div><span>${dist[label]}人</span></div>`;
  const shownSpecial = SPECIAL_STYLES.filter(s => dist[s] > 0); // 只列出實際有人的特殊類型
  const specialCls = s => s === "四型均衡" ? "" : `t-${CIRCLE.find(t => s.startsWith(TLABEL[t]))}`;
  const rated = rows.filter(r => r.accuracy_feedback);
  const rateCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; rated.forEach(r => rateCount[r.accuracy_feedback]++);
  const avgRate = rated.length ? (rated.reduce((s, r) => s + r.accuracy_feedback, 0) / rated.length).toFixed(1) : null;
  const maxRate = Math.max(1, ...Object.values(rateCount));
  $("#view").innerHTML = scopeCard + `<div class="grid c2" style="margin-top:16px">
    <div class="card"><h2>主型人數分布（共 ${n} 人）</h2><p class="muted small" style="margin-top:0">分數接近者以最高分的類型計。</p>${TYPES.map(t => `<div class="bar-row t-${t}"><b>${TLABEL[t]} ${TNAME[t]}</b><div class="track"><div class="fill" style="width:${prim[t] / n * 100}%"></div></div><span>${prim[t]}人</span></div>`).join("")}</div>
    <div class="card"><h2>全體平均分數</h2>${barsHtml(avg)}</div></div>
  <div class="card" style="margin-top:16px"><div class="row between"><h2>DiSC 分布圖</h2><button class="soft sm" id="scDl">⬇ 下載圖片</button></div>
    <div class="scatter-ctl"><label class="switch"><input type="checkbox" id="scName" ${scOpt.name ? "checked" : ""}> 顯示姓名</label>
      <label class="switch"><input type="checkbox" id="scStyle" ${scOpt.style ? "checked" : ""}> 同時顯示風格類型</label>
      <span class="sizectl" style="margin:0"><span class="small">圖的大小</span><input type="range" id="scZoom" min="100" max="400" step="25" value="${scOpt.zoom * 100}" aria-label="分布圖大小"><b id="scZoomV">${scOpt.zoom * 100}%</b></span></div>
    <p class="muted small" style="margin:4px 0 8px">放大圖的大小時，只有圓形圖與點的間距會變大，圓球和文字大小不變；人數很多、點靠得很近時可以放大來拉開距離。滑鼠移到圓圈上會立即顯示姓名與風格。</p>
    <div class="scatter-scroll" id="scatterWrap"></div></div>
  <div class="card" style="margin-top:16px"><h2>評估結果準確度回饋</h2>
    ${rated.length ? `<p class="muted">已有 ${rated.length} / ${n} 人回饋，平均 <b>${avgRate}</b> 分（滿分 5）。</p>
      ${[5, 4, 3, 2, 1].map(k => `<div class="bar-row" style="grid-template-columns:90px 1fr 44px"><b>${k}・${RATE_LABELS[k]}</b><div class="track"><div class="fill" style="width:${rateCount[k] / maxRate * 100}%;background:var(--brand)"></div></div><span>${rateCount[k]}人</span></div>`).join("")}`
      : `<p class="muted">目前還沒有人回饋。</p>`}</div>
  <div class="card" style="margin-top:16px"><h2>風格分布（共 ${distTotal} 人）</h2>
    ${STYLES.map(s => distRow(styleLabel(s), `t-${styleParts(s).p}`, "")).join("")}
    ${shownSpecial.length ? `<div class="muted small" style="margin:12px 0 2px;font-weight:700">分數接近的特殊類型</div>${shownSpecial.map(s => distRow(s, specialCls(s), s === "四型均衡" ? "background:var(--brand)" : "")).join("")}` : ""}
    <p class="muted small">僅統計使用新版測評（含風格代碼）的紀錄。12 種為「單一主型」（可帶輔型）；分數接近的雙型並重、三型並重、四型均衡（判讀與學員結果頁一致）只在有人出現時才列出。</p></div>`;
  bindScope();
  // DiSC 分布圖：姓名／風格是否顯示、圖的大小（切換統計範圍重新繪圖後，維持上次的設定）
  const drawScatter = () => {
    $("#scatterWrap").innerHTML = discScatterSvg(rows, r => { const x = resultStyle(r); return { label: x.kind === "old" ? "" : x.label, t: x.t }; }, scOpt);
    $("#scZoomV").textContent = scOpt.zoom * 100 + "%";
  };
  drawScatter(); bindScatter($("#scatterWrap")); // 圓圈：滑鼠移上去立即顯示姓名與風格（容器不會被重畫，只綁一次）
  $("#scName").onchange = e => { scOpt.name = e.target.checked; drawScatter(); };
  $("#scStyle").onchange = e => { scOpt.style = e.target.checked; drawScatter(); };
  $("#scZoom").oninput = e => { scOpt.zoom = +e.target.value / 100; drawScatter(); };
  $("#scDl").onclick = e => busy(e.target, async () => {
    const scope = resGroup === "all" ? "" : "_" + (resGroup === "none" ? "未分組" : (groups.find(g => g.id === resGroup) || {}).name || "").replace(/[\\/:*?"<>|]/g, "-");
    await scatterToPng($("#scatterWrap svg"), `DiSC分布圖${scope}.png`); toast("已下載圖片");
  });
  bindTips($("#view"), ".bar-row[data-tip]"); // 風格分布：滑鼠移到長條上顯示姓名列表
}
const scOpt = { name: false, style: false, zoom: 1 };

/* ---------- 結果類型內容（看懂自己／識別他人）：預覽每一種結果類型，並可修改文字 ---------- */
const rtSel = { self: "style:D", others: "o1:D" };
async function vResultTypes(kind) {
  const isSelf = kind === "self", siteKey = isSelf ? "self_results" : "others_results", keys = isSelf ? SELF_TYPE_KEYS : OTHERS_TYPE_KEYS;
  const siteRows = await select("site_content", "select=key,data"), siteMap = Object.fromEntries(siteRows.map(r => [r.key, r.data]));
  const amap = Object.fromEntries((await select("adapt_content", "select=key,data")).map(r => [r.key, r.data]));
  MASCOT_ON = !(siteMap["mascot"] && siteMap["mascot"].enabled === false); // 預覽與前台一致：吉祥物關閉時預覽也不顯示
  const note = getIntro(siteMap, "others").resultNote;
  let ovrMap = siteMap[siteKey] || {};
  if (!keys.includes(rtSel[kind])) rtSel[kind] = keys[0];
  const groups = isSelf
    ? [["單一主型（可帶輔型）", keys.filter(k => k.startsWith("style:"))], ["雙型並重", keys.filter(k => k.startsWith("dual:"))], ["三型並重", keys.filter(k => k.startsWith("triple:"))], ["四型均衡", ["quad"]]]
    : [["單一最可能的類型", keys.filter(k => k.startsWith("o1:"))], ["兩個類型接近（在圓形上相鄰）", keys.filter(k => /^o2:(DI|IS|SC|DC)$/.test(k))], ["還不能判斷", keys.filter(k => /^(o2:(DS|IC)|o0)$/.test(k))]];
  const sampleR = key => { const scores = SELF_SAMPLE[key]; return { scores, style: key.startsWith("style:") ? key.slice(6) : judgeStyle(scores, 10).style }; };
  const baseOf = key => isSelf ? selfModel(sampleR(key), analyzeScores(SELF_SAMPLE[key]), amap) : othersModel(othersCalc(OTHERS_SAMPLE[key]));
  const sameJson = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});

  const draw = () => {
    const sel = rtSel[kind], base = baseOf(sel), cur = ovrMap[sel] || {}, cb = cur.boxes || {};
    const val = (o, k, d) => o && o[k] != null ? o[k] : d;
    $("#view").innerHTML = `<div class="card"><h2>${isSelf ? "「看懂自己」" : "「識別他人」"}結果類型內容</h2>
      <p class="muted">預覽每一種測評結果類型的畫面（用範例資料呈現），並可修改文字。沒改過的欄位沿用預設內容；其中風格說明的預設內容來自「彈性調適 → 四型基本應對」，修改那裡會連動沒改過的欄位。<span class="small">「●」＝這個類型有自訂內容。</span></p>
      ${groups.map(([name, ks]) => `<h3 style="margin-top:14px">${name}</h3><div class="row" style="gap:8px">${ks.map(k => `<button class="${k === sel ? "" : "ghost"} sm" data-rt="${k}">${esc(resultTypeLabel(k))}${ovrMap[k] ? " ●" : ""}</button>`).join("")}</div>`).join("")}</div>
    <div class="card" id="rtEditor" style="margin-top:16px"><div class="row between"><h2>${esc(resultTypeLabel(sel))} ${ovrMap[sel] ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : `<span class="small muted">（預設）</span>`}</h2></div>
      <label class="f">標題</label><input type="text" id="rtTitle" value="${esc(val(cur, "title", base.title))}">
      <label class="f">說明文字（標題下方）</label><textarea id="rtTagline" style="min-height:64px">${esc(val(cur, "tagline", base.tagline))}</textarea>
      <p class="small muted" style="margin:4px 0 0">可用代號：<code>{gap}</code>＝${isSelf ? "分數差距（例如「相差 3 分」「分數相同」）" : "比重差距（例如「最高與最低相差 10%」「比重相同」）"}${isSelf ? "；<code>{spread}</code>＝四型分數最高與最低的差距（只用在四型均衡）" : ""}。</p>
      ${base.boxes.length ? base.boxes.map((b, i) => `<div class="blockedit"><b>區塊 ${i + 1}</b>
        <label class="f">區塊標題</label><input type="text" data-bt="${b.id}" value="${esc(val(cb[b.id], "title", b.title))}">
        <label class="f">內容</label><textarea data-bb="${b.id}" style="min-height:${b.body.split("\n").length > 4 ? 150 : 96}px">${esc(val(cb[b.id], "body", b.body))}</textarea></div>`).join("")
        : `<p class="muted" style="margin-top:12px">這個類型只有標題與說明文字，沒有額外的說明區塊。</p>`}
      <p class="small muted" style="margin:10px 0 0">內容格式：空一行＝新的一段；以「- 」開頭的行＝清單；<code>**粗體**</code>。</p>
      <div class="row" style="margin-top:14px"><button id="rtSave">💾 儲存此類型</button><button class="ghost" id="rtReset" ${ovrMap[sel] ? "" : "disabled"}>還原此類型預設</button></div></div>
    <div class="card" style="margin-top:16px"><div class="row between"><h2>預覽</h2><span class="small muted">${isSelf ? `範例分數：${CIRCLE.map(t => `${TLABEL[t]} ${SELF_SAMPLE[sel][t]}`).join("、")}` : `範例：作答 10 題，${CIRCLE.map(t => `${TLABEL[t]} ${OTHERS_SAMPLE[sel][t]} 題`).join("、")}`}</span></div>
      <div class="narrow" style="margin-top:8px"><div class="card" id="rtPreview"></div></div></div>`;

    // 目前表單內容 → 只保留與預設不同的欄位
    const draft = () => {
      const o = {}, t = $("#rtTitle").value, g = $("#rtTagline").value; if (t !== base.title) o.title = t; if (g !== base.tagline) o.tagline = g;
      const boxes = {}; base.boxes.forEach(b => { const x = {}, bt = $(`[data-bt="${b.id}"]`).value, bb = $(`[data-bb="${b.id}"]`).value.replace(/\r\n/g, "\n"); if (bt !== b.title) x.title = bt; if (bb !== b.body) x.body = bb; if (Object.keys(x).length) boxes[b.id] = x; });
      if (Object.keys(boxes).length) o.boxes = boxes; return o;
    };
    const preview = () => {
      const o = { [sel]: draft() };
      $("#rtPreview").innerHTML = isSelf
        ? `<p class="muted">範例同學 的 DiSC 風格</p>${selfResultHtml(sampleR(sel), amap, o, siteMap["self_extra"]).html}`
        : othersResultHtml(OTHERS_SAMPLE[sel], o, note).html;
    };
    preview();
    $$("#rtEditor input, #rtEditor textarea").forEach(el => el.oninput = preview);
    $$("[data-rt]").forEach(b => b.onclick = () => {
      if (!sameJson(draft(), ovrMap[sel]) && !confirm("目前的修改尚未儲存，要放棄並切換類型嗎？")) return;
      rtSel[kind] = b.dataset.rt; draw();
    });
    const persist = async o => {
      const fresh = (await select("site_content", `key=eq.${siteKey}&select=key,data`))[0], map = { ...((fresh && fresh.data) || {}) };
      if (o && Object.keys(o).length) map[sel] = o; else delete map[sel];
      if (Object.keys(map).length) await A("admin_upsert_site", { p_key: siteKey, p_data: map }); else await A("admin_delete_site", { p_key: siteKey });
      ovrMap = map; toast("已儲存"); draw();
    };
    $("#rtSave").onclick = e => busy(e.target, () => persist(draft()));
    $("#rtReset").onclick = e => { if (confirm("還原這個類型的預設內容？你修改過的文字會被清除。")) busy(e.target, () => persist(null)); };
  };
  draw();
}

/* ---------- 計分邏輯 ---------- */
async function vLogic(kind) {
  const [qs, cfg] = await Promise.all([select("questions", `kind=eq.${kind}&select=options`), A("admin_get_config")]);
  const n = qs.length;
  if (kind === "self") {
    $("#view").innerHTML = `<div class="card"><h2>🧮 「看懂自己」計分邏輯</h2><div class="logic">
      <p><b>1. 作答</b>：每題四個描述各對應一種風格（D / i / S / C）；填答者選出 1 個「最像我」與 1 個「最不像我」。目前共 <b>${n}</b> 題。</p>
      <p><b>2. 原始分</b>：對每個風格 T，<code>原始分(T) = 「最像」選到 T 的次數 − 「最不像」選到 T 的次數</code>，範圍 <code>−${n} ~ +${n}</code>。四型原始分總和恆為 0。</p>
      <p><b>3. 標準化</b>：<code>分數(T) = round( (原始分(T) + ${n}) ÷ ${2 * n} × 100 )</code>，換算成 0–100（50 為中性）。</p>
      <p><b>4. 主型</b>：分數最高者；同分時依 D → i → S → C 順序。</p>
      <p><b>5. 輔型</b>：在圓形模型中，取主型<b>相鄰兩型</b>（D 相鄰 i、C；i 相鄰 D、S；S 相鄰 i、C；C 相鄰 S、D）中分數較高者；當「主型分數 − 該相鄰型分數 ≤ ${cfg.secondary_gap}」時，視為輔型成立，否則只顯示主型。此門檻可於「題目與設定」調整。</p>
      <p><b>5-1. 分數接近時（只影響學員看到的說明文字）</b>：每題約影響 3.3 分。依序判定——①<b>四型均衡</b>：四個分數最高與最低相差 ≤ ${CLOSE_GAP.quad} 分；②<b>三高一低</b>：最高與第三高相差 ≤ ${CLOSE_GAP.triple} 分（且不符合①），不分主型輔型，說明三個偏高、一個偏低；③<b>雙型並重</b>：最高與第二高相差 ≤ ${CLOSE_GAP.dual} 分（且不符合①②），同時呈現兩種組合（相鄰風格如 DC／CD、iS／Si，對角的 D／S、i／C 另有說明）；④其餘為單一主型，沿用上述主型＋輔型。後台儲存的風格代碼與統計仍依第 4～5 點計算，不受影響。</p>
      <p><b>5-2. 加問</b>：做完 ${n} 題後，如果最高與第二高相差 ${TB_NEAR.top} 題以內，或輔型的兩個候選相差 ${TB_NEAR.sec} 題以內，就針對這兩型加問 2–3 題（二選一）。同一型先拿到 2 題就結束，每題讓兩型的差距改變約 3.3 分。比主型時，兩題都選同一型＝以那一型為主型；2 比 1 且分數仍接近時，照樣顯示「並重」，選較多的一型排在前面。三型並重與四型均衡不加問。題目可在「題目與設定」修改或關閉。</p>
      <p><b>5-3. 傾向強度</b>：看圓形圖上的點離圓心多遠，分成溫和、明顯、很明顯三級，只影響說明文字。</p>
      <p><b>6. 12 種風格</b>：D、Di、DC、i（I）、iS（IS）、iD（ID）、C、CS、CD、S、Si、SC。</p>
      <p><b>7. 顯示</b>：結果頁以長條圖呈現四型分數，並在圓形圖上依「各型分數相對 50 分的偏離」向量加總標出位置。結果公開設定目前為「${cfg.show_results ? "公開給填答者，並保存最近一次結果" : "不公開（僅講師後台可見）"}」。重新測驗會覆蓋原紀錄。</p></div>
      <p class="muted small">⚠️ 本測評為自編精簡版，非官方 Everything DiSC® 量表，僅供工作坊學習使用。</p></div>`;
  } else {
    $("#view").innerHTML = `<div class="card"><h2>🧮 「識別他人」計分邏輯</h2><div class="logic">
      <p><b>1. 作答</b>：每題呈現一個生活化的觀察情境，四個選項各對應一種風格；填答者選出最符合對方的一項（可略過）。目前共 <b>${n}</b> 題。</p>
      <p><b>2. 計次</b>：<code>次數(T) = 選到風格 T 的題數</code>。</p>
      <p><b>3. 比重</b>：<code>比重(T) = round( 次數(T) ÷ 已作答題數 × 100 )</code>，以長條圖呈現四型可能比重。</p>
      <p><b>4. 兩條軸線</b>：<code>步調 = (D ＋ i − S − C) ÷ 題數</code>（正＝快、負＝慢）；<code>重點 = (i ＋ S − D − C) ÷ 題數</code>（正＝對人、負＝對事）。兩個數字合起來就是圓形圖上的一個點。</p>
      <p><b>5. 風格</b>：看點的方向。靠近某一型的正中央＝該型；偏向隔壁＝主型＋可能的輔型；剛好在兩型交界＝列出兩型，請學員再觀察。</p>
      <p><b>6. 把握程度</b>：看點離圓心多遠（0–1）。${OTHERS_CLEAR_R} 以上且至少 6 題＝高；${OTHERS_MIN_R} 以上＝中；低於 ${OTHERS_MIN_R}＝還需要觀察，不列出單一風格。只答 1–3 題時，一律是「還需要觀察」。</p>
      <p><b>7. 互相矛盾</b>：D 和 S、i 和 C 在對角，方向相反會抵銷。如果點靠近圓心，而且對角兩型各占三成以上，就提醒學員「線索互相矛盾」，並列出下次可以觀察什麼。</p>
      <p><b>8.</b> 作答題數少於 6 題時，會標註「僅供參考」。結果不儲存到資料庫。</p></div></div>`;
  }
}

/* ---------- 彈性調適 ---------- */
let adaptMap = {};
const loadAdapt = async () => { adaptMap = Object.fromEntries((await select("adapt_content", "select=key,data")).map(r => [r.key, r.data])); };
/* 教材圖片區：上傳圖片，顯示在前台「基本應對原則」頁（四型說明下方）；可設定圖說、顯示大小（占內容寬度 %）、對齊、顯示在哪一型 */
let aiState = { title: ADAPT_IMG_TITLE, items: [] };
function drawAdaptImages() {
  const s = aiState, root = $("#aiCard"), pct = x => Math.min(100, Math.max(10, Math.round(+x.width) || 100));
  const scopeOpts = x => [["all", "每一型都顯示"], ...TYPES.map(t => [t, `只在 ${TLABEL[t]} ${TNAME[t]} 顯示`])].map(([v, t]) => `<option value="${v}" ${(x.for || "all") === v ? "selected" : ""}>${t}</option>`).join("");
  root.innerHTML = `<h2>🖼 教材圖片（顯示在前台「基本應對原則」頁）</h2>
    <p class="muted">在四型說明的下方加一個教材圖片區，可上傳多張圖片，並調整每張圖的顯示大小。沒有圖片時，前台不會出現這個區塊。</p>
    <label class="f">區塊標題（留空＝不顯示標題）</label><input type="text" id="aiTitle" value="${esc(s.title)}" style="max-width:360px">
    <div id="aiItems" style="margin-top:12px">${s.items.map((x, i) => `<div class="blockedit"><div class="row between"><b>圖片 ${i + 1}</b>
      <span><button class="ghost sm" data-aimv="${i}:-1">↑</button> <button class="ghost sm" data-aimv="${i}:1">↓</button> <button class="danger sm" data-airm="${i}">✕</button></span></div>
      <input type="text" data-ai="${i}" data-f="url" placeholder="圖片網址（上傳後會自動填入）" value="${esc(x.url || "")}">
      <input type="text" data-ai="${i}" data-f="caption" placeholder="圖說（選填）" value="${esc(x.caption || "")}">
      <div class="row" style="margin-top:6px"><input type="file" accept="image/*" data-aiup="${i}" style="max-width:300px"><span class="small muted" data-aist="${i}">或貼上網址；檔案上限 50MB</span></div>
      <div class="row" style="margin-top:10px;gap:10px"><b class="small">顯示大小</b>
        <input type="range" min="10" max="100" step="5" value="${pct(x)}" data-ai="${i}" data-f="width" style="max-width:240px">
        <span class="small" data-aiw="${i}" style="min-width:42px"><b>${pct(x)}%</b></span>
        <b class="small" style="margin-left:8px">對齊</b>
        <select data-ai="${i}" data-f="align" style="max-width:110px">${[["left", "靠左"], ["center", "置中"], ["right", "靠右"]].map(([v, t]) => `<option value="${v}" ${(x.align || "center") === v ? "selected" : ""}>${t}</option>`).join("")}</select>
        <b class="small" style="margin-left:8px">顯示於</b>
        <select data-ai="${i}" data-f="for" style="max-width:190px">${scopeOpts(x)}</select></div></div>`).join("") || `<p class="muted">尚未新增圖片。</p>`}</div>
    <div class="row" style="margin-top:12px"><button class="soft sm" id="aiAdd">＋ 新增圖片</button></div>
    <div class="row" style="margin-top:14px"><button id="aiSave">💾 儲存教材圖片</button></div>
    <h3 style="margin-top:18px">預覽</h3><p class="small muted" style="margin:0 0 6px">以下列出所有圖片；前台依「顯示於」只顯示符合所選風格的圖片。</p>
    <div class="narrow"><div class="card" id="aiPv"></div></div>`;
  const pv = () => {
    const box = $("#aiPv"), t = $("#aiTitle").value.trim(), items = s.items.filter(x => safeUrl(x.url));
    box.innerHTML = (t ? `<h2 style="margin-bottom:8px">${esc(t)}</h2>` : "") + (items.map(x => `<div style="margin-top:6px"><span class="pill" style="background:${x.for && x.for !== "all" ? `var(--${x.for})` : "var(--muted)"}">${x.for && x.for !== "all" ? TLABEL[x.for] + " 型" : "每一型"}</span></div>${renderBlock({ ...x, type: "image" })}`).join("") || `<p class="muted">（尚無圖片）</p>`);
  };
  pv();
  $("#aiTitle").oninput = () => { s.title = $("#aiTitle").value; pv(); };
  $("#aiAdd").onclick = () => { s.title = $("#aiTitle").value; s.items.push({ url: "", caption: "", width: 100, align: "center", for: "all" }); drawAdaptImages(); };
  const box = $("#aiItems");
  box.addEventListener("input", ev => {
    const t = ev.target; if (t.dataset.ai === undefined) return;
    const x = s.items[+t.dataset.ai];
    if (t.dataset.f === "width") { x.width = +t.value; $(`[data-aiw="${t.dataset.ai}"]`, box).innerHTML = `<b>${t.value}%</b>`; } else x[t.dataset.f] = t.value;
    pv();
  });
  box.addEventListener("click", ev => {
    const t = ev.target.closest("button"); if (!t) return;
    s.title = $("#aiTitle").value;
    if (t.dataset.airm !== undefined) { s.items.splice(+t.dataset.airm, 1); drawAdaptImages(); }
    if (t.dataset.aimv) { const [i, d] = t.dataset.aimv.split(":").map(Number), j = i + d; if (s.items[j]) { [s.items[i], s.items[j]] = [s.items[j], s.items[i]]; drawAdaptImages(); } }
  });
  box.addEventListener("change", async ev => {
    const t = ev.target; if (t.dataset.aiup === undefined || !t.files[0]) return;
    const i = +t.dataset.aiup, st = $(`[data-aist="${i}"]`, box); st.textContent = "上傳中…"; t.disabled = true;
    try {
      const fd = new FormData(); fd.append("password", PW); fd.append("file", t.files[0]);
      const r = await fetch(MEDIA_FN, { method: "POST", headers: { apikey: SUPABASE_KEY }, body: fd }), j = await r.json();
      if (!r.ok) throw new Error(j.error || "上傳失敗");
      s.title = $("#aiTitle").value; s.items[i].url = j.url; drawAdaptImages(); toast("上傳完成");
    } catch (err) { st.textContent = "上傳失敗：" + err.message; t.disabled = false; }
  });
  $("#aiSave").onclick = e => busy(e.target, async () => {
    s.title = $("#aiTitle").value.trim();
    const items = s.items.filter(x => safeUrl(x.url)).map(x => ({ url: x.url.trim(), caption: (x.caption || "").trim(), width: Math.min(100, Math.max(10, Math.round(+x.width) || 100)), align: x.align || "center", for: x.for || "all" }));
    if (items.length || s.title !== ADAPT_IMG_TITLE) await A("admin_upsert_site", { p_key: "adapt_images", p_data: { title: s.title, items } }); else await A("admin_delete_site", { p_key: "adapt_images" });
    s.items = items; toast("已儲存"); drawAdaptImages();
  });
}
async function vTypes() {
  await loadAdapt();
  const aiRow = (await select("site_content", "key=eq.adapt_images&select=key,data"))[0];
  aiState = { title: ADAPT_IMG_TITLE, items: [], ...((aiRow && aiRow.data) || {}) };
  if (!Array.isArray(aiState.items)) aiState.items = [];
  $("#view").innerHTML = `<p class="muted">調整 D、i、S、C 四種風格的基本對應之道。「已自訂」表示已覆寫預設內容；「還原預設」會刪除自訂。每行一條。想加上自己的教材圖片，請看最下方的「教材圖片」。</p>
  ${TYPES.map(t => { const d = getType(adaptMap, t), ed = isEdited(adaptMap, "type:" + t); return `
  <div class="card t-${t}" data-t="${t}" style="border-top:6px solid var(--c)"><div class="row between"><h2 style="color:var(--c)">${TLABEL[t]} ${TNAME[t]} ${ed ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : ""}</h2></div>
    <label class="f">簡介</label><textarea data-f="summary" style="min-height:60px">${esc(d.summary)}</textarea>
    <div class="grid c2"><div><label class="f">在乎什麼</label><input type="text" data-f="want" value="${esc(d.want)}"></div><div><label class="f">壓力來源</label><input type="text" data-f="stress" value="${esc(d.stress)}"></div></div>
    <label class="f">這樣溝通（每行一條）</label><textarea data-f="dos">${esc(d.dos.join("\n"))}</textarea>
    <label class="f">避免（每行一條）</label><textarea data-f="donts">${esc(d.donts.join("\n"))}</textarea>
    <label class="f">讓他買單的一句話</label><textarea data-f="tip" style="min-height:60px">${esc(d.tip)}</textarea>
    <div class="row" style="margin-top:12px"><button data-save="${t}">💾 儲存</button><button class="ghost" data-reset="${t}" ${ed ? "" : "disabled"}>還原預設</button></div></div>`; }).join("")}
  <div class="card" id="aiCard" style="margin-top:16px"></div>`;
  drawAdaptImages();
  $$("[data-save]").forEach(b => b.onclick = () => busy(b, async () => {
    const c = b.closest(".card"), g = f => $(`[data-f="${f}"]`, c).value;
    await A("admin_upsert_adapt", { p_key: "type:" + b.dataset.save, p_data: { summary: g("summary").trim(), want: g("want").trim(), stress: g("stress").trim(), dos: lines(g("dos")), donts: lines(g("donts")), tip: g("tip").trim() } });
    toast("已儲存"); vTypes();
  }));
  $$("[data-reset]").forEach(b => b.onclick = () => { if (confirm("還原為預設內容？")) busy(b, async () => { await A("admin_delete_adapt", { p_key: "type:" + b.dataset.reset }); toast("已還原"); vTypes(); }); });
}
let comboSel = { my: "D", other: "I" }, comboDir = "peer";
async function vCombos() {
  await loadAdapt();
  const key = comboKey(comboSel.my, comboSel.other, comboDir), c = getCombo(adaptMap, comboSel.my, comboSel.other, comboDir), ed = isEdited(adaptMap, key);
  // 判斷「已自訂」只看目前這個方向的 key，跟其他方向互不影響（平行＝沒有 :down / :up 後綴）
  const edited = Object.keys(adaptMap).filter(k => k.startsWith("combo:") && (comboDir === "peer" ? !/:(down|up)$/.test(k) : k.endsWith(":" + comboDir))).length;
  $("#view").innerHTML = `<div class="card"><h2>風格應對神器：144 種組合</h2>
    <p class="muted">除了我的風格／對方風格，還可以依關係方向分開管理建議內容。</p>
    <div class="row" style="gap:8px">${DIRECTIONS.map(d => `<button class="${comboDir === d.id ? "" : "ghost"}" data-dirtab="${d.id}">${d.label}</button>`).join("")}</div>
    <p class="muted small" style="margin-top:6px">${esc(DIRECTIONS.find(d => d.id === comboDir).hint)}</p></div>
  <div class="card" style="margin-top:16px"><p class="muted">列＝「我的風格」，欄＝「對方風格」。點選格子即可編輯；<span class="pill" style="background:var(--brand)">實心</span>＝這個方向下已自訂（目前 ${edited} / 144），其餘為系統預設建議。</p>
    <div class="scroll-x"><div class="matrix" style="min-width:640px"><div class="h"></div>${STYLES.map(s => `<div class="h">${esc(styleLabel(s))}</div>`).join("")}
      ${STYLES.map(m => `<div class="h" style="text-align:right;padding-right:6px">${esc(styleLabel(m))}</div>${STYLES.map(o => `<button data-m="${m}" data-o="${o}" class="${isEdited(adaptMap, comboKey(m, o, comboDir)) ? "edited" : ""} ${m === comboSel.my && o === comboSel.other ? "sel" : ""}">${isEdited(adaptMap, comboKey(m, o, comboDir)) ? "●" : "·"}</button>`).join("")}`).join("")}</div></div></div>
  <div class="card" id="cbEd" style="margin-top:16px"><h2>我：<span class="pill t-${styleParts(comboSel.my).p}">${esc(styleLabel(comboSel.my))}</span> → 對方：<span class="pill t-${styleParts(comboSel.other).p}">${esc(styleLabel(comboSel.other))}</span>
      <span class="pill" style="background:var(--muted)">${esc(DIRECTIONS.find(d => d.id === comboDir).label)}</span>
      ${ed ? `<span class="pill" style="background:var(--brand)">已自訂</span>` : `<span class="small muted">（預設）</span>`}</h2>
    <p class="small muted" style="margin:4px 0 0">每一欄都可以改；清空就不顯示。只會記住你改過的欄位，其他欄位繼續使用系統預設。</p>
    <label class="f">一句話重點（標題）</label><input type="text" data-f="summary" value="${esc(c.summary)}">
    <label class="f">關鍵一招</label><textarea data-f="move" style="min-height:60px">${esc(c.move)}</textarea>
    <div class="grid c2"><div><label class="f">你們之間會發生什麼（可分段）</label><textarea data-f="insight" style="min-height:130px">${esc(c.insight)}</textarea></div>
      <div><label class="f">對方是 ${esc(styleLabel(comboSel.other))}：和純型差在哪</label><textarea data-f="nuance" style="min-height:130px">${esc(c.nuance)}</textarea></div>
      <div><label class="f">換句話說：你直覺會說</label><textarea data-f="sayRaw" style="min-height:80px">${esc(c.sayRaw)}</textarea></div>
      <div><label class="f">換句話說：換成這樣說</label><textarea data-f="sayGood" style="min-height:80px">${esc(c.sayGood)}</textarea></div></div>
    <p class="small muted" style="margin:6px 0 0">「換句話說」的情境固定為：${esc(SAY_SCENE[comboDir])}。</p>
    <div class="grid c2"><div><label class="f">配合對方：這樣說、這樣做（每行一條）</label><textarea data-f="adapt">${esc(c.adapt.join("\n"))}</textarea></div>
      <div><label class="f">避免踩雷</label><textarea data-f="avoid">${esc(c.avoid.join("\n"))}</textarea></div>
      <div><label class="f">善用你的優勢</label><textarea data-f="leverage">${esc(c.leverage.join("\n"))}</textarea></div>
      <div><label class="f">雙方都能接受的共識</label><textarea data-f="ground">${esc(c.ground.join("\n"))}</textarea></div></div>
    <label class="f">需要對方買單時</label><textarea data-f="ask">${esc(c.ask.join("\n"))}</textarea>
    <div class="row" style="margin-top:12px"><button id="cbSave">💾 儲存此組合</button>
      <button class="ghost" id="cbReset" ${ed ? "" : "disabled"}>還原預設</button></div></div>`;
  $$("[data-dirtab]").forEach(b => b.onclick = () => { comboDir = b.dataset.dirtab; vCombos(); });
  $$(".matrix button").forEach(b => b.onclick = () => { comboSel = { my: b.dataset.m, other: b.dataset.o }; vCombos(); setTimeout(() => $("#cbEd").scrollIntoView({ behavior: "smooth" }), 50); });
  $("#cbSave").onclick = e => busy(e.target, async () => {
    const g = f => $(`#cbEd [data-f="${f}"]`).value, def = defaultCombo(comboSel.my, comboSel.other, comboDir), data = {};
    // 只存和預設不同的欄位；全部和預設一樣就等於還原
    ["summary", "move", "insight", "nuance", "sayRaw", "sayGood"].forEach(f => { const v = g(f).trim(); if (v !== def[f].trim()) data[f] = v; });
    ["adapt", "avoid", "leverage", "ground", "ask"].forEach(f => { const v = lines(g(f)); if (v.join("\n") !== def[f].join("\n")) data[f] = v; });
    if (Object.keys(data).length) await A("admin_upsert_adapt", { p_key: key, p_data: data });
    else if (ed) await A("admin_delete_adapt", { p_key: key });
    else return toast("內容和預設相同，不需要儲存");
    toast("已儲存"); vCombos();
  });
  $("#cbReset").onclick = e => { if (confirm("還原此組合為預設內容？")) busy(e.target, async () => { await A("admin_delete_adapt", { p_key: key }); toast("已還原"); vCombos(); }); };
}

/* ---------- 彈性調適 → 情境挑戰設定：選單文字＋對話背景音樂（site_content 的 challenge）---------- */
async function vChSet() {
  const row = (await select("site_content", "key=eq.challenge&select=key,data"))[0];
  const raw = (row && row.data) || {}, cfg = getChallengeCfg({ challenge: raw });
  const m = { ...cfg.music, url: (raw.music && raw.music.url) || "", name: (raw.music && raw.music.name) || "" };
  const edited = k => raw.text && typeof raw.text[k] === "string" && (raw.text[k].trim() || CH_TEXT_OPTIONAL.includes(k)) && raw.text[k] !== CH_TEXT_DEF[k];
  $("#view").innerHTML = `<div class="card"><div class="row between"><h2>🎮 情境挑戰：進入情境前的文字</h2><a class="btn ghost sm" href="index.html#/adapt" target="_blank" rel="noopener">開啟前台 ↗</a></div>
    <p class="muted">學員在「彈性調適 → 情境挑戰」選單頁看到的文字。標題與按鈕文字留空＝使用預設文字；說明類文字（標有「留空＝不顯示」）清空＝前台不顯示該段文字；「●」＝已自訂。儲存後重新整理前台即可生效。</p>
    ${CH_TEXT_FIELDS.map(([k, label, rows]) => `<label class="f">${esc(label)}${CH_TEXT_OPTIONAL.includes(k) ? "（留空＝不顯示）" : ""} ${edited(k) ? `<span style="color:var(--brand)">●</span>` : ""}</label>
      ${rows > 1 ? `<textarea data-ct="${k}" style="min-height:${rows * 26 + 20}px" placeholder="${esc(CH_TEXT_OPTIONAL.includes(k) ? "（留空＝不顯示）" : CH_TEXT_DEF[k])}">${esc(cfg.text[k])}</textarea>`
        : `<input type="text" data-ct="${k}" value="${esc(cfg.text[k])}" placeholder="${esc(CH_TEXT_DEF[k])}">`}`).join("")}
    <div class="row" style="margin-top:14px"><button id="ctSave">💾 儲存文字</button><button class="ghost" id="ctReset">全部還原預設文字</button></div></div>
  <div class="card" style="margin-top:16px"><h2>🎵 對話背景音樂</h2>
    <p class="muted">學員按下「開始對話」後播放，看結果前淡出。學員可以在對話畫面上方自行開／關音樂（選擇會記在學員的瀏覽器）。</p>
    <div class="ch-mset">${[["builtin", "內建配樂", "網站內建的輕快、帶點緊張感的配樂（不需要上傳檔案）"], ["custom", "使用我上傳的音樂", "上傳 MP3／M4A 等音樂檔，對話期間循環播放"], ["off", "不播放音樂", "對話畫面也不會出現音樂開關"]]
      .map(([v, t, d]) => `<label class="ch-mopt"><input type="radio" name="chm" value="${v}" ${m.mode === v ? "checked" : ""}><span><b>${t}</b><small class="muted">${d}</small></span></label>`).join("")}</div>
    <div id="chmCustom" style="margin-top:10px" ${m.mode === "custom" ? "" : "hidden"}>
      <label class="f">音樂檔網址（上傳後會自動填入）</label><input type="text" id="chmUrl" value="${esc(m.url)}" placeholder="https://…">
      <div class="row" style="margin-top:6px"><input type="file" id="chmFile" accept="audio/*" style="max-width:300px"><span class="small muted" id="chmSt">${m.name ? "目前：" + esc(m.name) : "檔案上限 50MB；建議 3 MB 以內、可無縫循環的曲子"}</span></div>
    </div>
    <div class="row" style="margin-top:14px;gap:10px" id="chmVolRow" ${m.mode === "off" ? "hidden" : ""}><b class="small">音量</b><input type="range" id="chmVol" min="5" max="100" step="5" value="${m.volume}" style="max-width:240px"><b class="small" id="chmVolV">${m.volume}%</b>
      <button class="soft sm" id="chmTry" type="button">▶ 試聽</button></div>
    <div class="row" style="margin-top:14px"><button id="chmSave">💾 儲存音樂設定</button></div></div>`;
  const mode = () => ($("[name=chm]:checked") || {}).value || "builtin";
  const music = () => ({ mode: mode(), url: $("#chmUrl").value.trim(), name: m.name, volume: +$("#chmVol").value });
  const save = async patch => { const cur = (await select("site_content", "key=eq.challenge&select=key,data"))[0]; await A("admin_upsert_site", { p_key: "challenge", p_data: { ...((cur && cur.data) || {}), ...patch } }); };
  // 試聽
  let trying = false;
  const stopTry = () => { if (trying) { ChMusic.stop(200); trying = false; $("#chmTry").textContent = "▶ 試聽"; } };
  $("#chmTry").onclick = () => {
    if (trying) return stopTry();
    const mu = music(); if (mu.mode === "custom" && !safeUrl(mu.url)) return toast("請先上傳音樂檔或貼上網址");
    try { localStorage.setItem("disc_ch_music", "1"); } catch {}
    ChMusic.start({ ...mu, mode: mu.mode === "custom" ? "custom" : "builtin" }); trying = true; $("#chmTry").textContent = "■ 停止試聽";
  };
  $$(".sidenav button").forEach(b => b.addEventListener("click", stopTry));
  $$("[name=chm]").forEach(r => r.onchange = () => { stopTry(); $("#chmCustom").hidden = mode() !== "custom"; $("#chmVolRow").hidden = mode() === "off"; });
  $("#chmVol").oninput = e => { $("#chmVolV").textContent = e.target.value + "%"; };
  $("#chmVol").onchange = () => { if (trying) { stopTry(); $("#chmTry").click(); } };
  $("#chmUrl").oninput = () => { m.name = ""; };
  $("#chmFile").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const st = $("#chmSt"); st.textContent = "上傳中…"; e.target.disabled = true;
    try {
      const fd = new FormData(); fd.append("password", PW); fd.append("file", f);
      const r = await fetch(MEDIA_FN, { method: "POST", headers: { apikey: SUPABASE_KEY }, body: fd }), j = await r.json();
      if (!r.ok) throw new Error(j.error || "上傳失敗");
      stopTry(); $("#chmUrl").value = j.url; m.name = f.name; st.textContent = `已上傳：${f.name}（記得按「儲存音樂設定」）`; toast("上傳完成");
    } catch (err) { st.textContent = "上傳失敗：" + err.message; }
    e.target.disabled = false;
  };
  $("#chmSave").onclick = e => busy(e.target, async () => {
    const mu = music(); if (mu.mode === "custom" && !safeUrl(mu.url)) return toast("請先上傳音樂檔或貼上網址");
    stopTry(); await save({ music: mu }); toast("已儲存"); vChSet();
  });
  $("#ctSave").onclick = e => busy(e.target, async () => {
    const text = {}; $$("[data-ct]").forEach(i => { const k = i.dataset.ct, v = i.value.trim(); if ((v || CH_TEXT_OPTIONAL.includes(k)) && v !== CH_TEXT_DEF[k]) text[k] = v; }); // 說明類文字清空時存成空字串（＝不顯示）
    stopTry(); await save({ text }); toast("已儲存"); vChSet();
  });
  $("#ctReset").onclick = e => { if (confirm("把情境挑戰的文字全部還原為預設？（音樂設定不受影響）")) busy(e.target, async () => { stopTry(); await save({ text: {} }); toast("已還原"); vChSet(); }); };
}

/* ---------- 彈性調適 → 情境挑戰紀錄：每位有玩挑戰的學員一列 ---------- */
let chGroup = "all";
async function vChStats() {
  const [all, groups] = await Promise.all([A("admin_list_challenges"), A("admin_list_groups")]);
  if (chGroup !== "all" && chGroup !== "none" && chGroup !== "anon" && !groups.some(g => g.id === chGroup)) chGroup = "all";
  const inGroup = (r, id) => id === "all" ? true : id === "anon" ? !r.user_name : id === "none" ? (r.user_name && !r.group_id) : r.group_id === id;
  const rows = all.filter(r => inGroup(r, chGroup)), count = id => all.filter(r => inGroup(r, id)).length;
  const gname = id => (groups.find(g => g.id === id) || {}).name || "";
  const total = CH_TOTAL, n = rows.length;
  const avgDone = n ? (rows.reduce((a, r) => a + r.done, 0) / n).toFixed(1) : "—";
  const avgPct = n ? Math.round(rows.reduce((a, r) => a + r.avg, 0) / n) + "%" : "—";
  const full = rows.filter(r => r.done >= total).length;
  // 有做測評＝測評姓名；沒做測評但有挑戰暱稱＝暱稱（標示未做測評）；都沒有（暱稱功能上線前的舊紀錄）＝未做測評＋裝置代碼
  const nameOf = r => r.user_name ? `<b>${esc(r.user_name)}</b>`
    : r.nickname ? `<b>${esc(r.nickname)}</b> <span class="small muted" title="挑戰時輸入的暱稱；這位學員尚未在同一個瀏覽器做測評">（暱稱・未做測評）</span>`
    : `<span class="muted">未做測評</span> <span class="small muted" title="${esc(r.client_id)}">#${esc(r.client_id.slice(0, 6))}</span>`;
  const plainName = r => r.user_name || (r.nickname ? `${r.nickname}（暱稱・未做測評）` : "未做測評#" + r.client_id.slice(0, 6));
  const filters = [["all", "全部"], ...groups.map(g => [g.id, g.name]), ["none", "未分組"], ["anon", "未做測評"]];
  $("#view").innerHTML = `<div class="card"><h2>🎮 情境挑戰紀錄</h2>
    <p class="muted">列出有玩過情境挑戰的學員（每個情境只記最佳成功率與挑戰次數）。有在同一個瀏覽器做過「看懂自己」測評的學員會顯示姓名與群組；只玩挑戰、沒做測評的學員顯示挑戰時輸入的暱稱，並標示「未做測評」（之後做了測評就改顯示測評姓名）。</p>
    <div class="row" style="gap:8px">${filters.map(([id, name]) => `<button class="${chGroup === id ? "" : "ghost"} sm" data-cg="${esc(id)}">${esc(name)}（${count(id)}）</button>`).join("")}</div></div>
  <div class="grid c4" style="margin-top:16px"><div class="card stat">參與人數<b>${n}</b></div><div class="card stat">平均完成情境<b>${avgDone}<small style="font-size:14px"> / ${total}</small></b></div>
    <div class="card stat">平均成功率<b>${avgPct}</b></div><div class="card stat">全部完成<b>${full}<small style="font-size:14px"> 人</small></b></div></div>
  <div class="card" style="margin-top:16px"><div class="row between"><h2>學員明細（${n}）</h2><button class="soft" id="chCsv" ${n ? "" : "disabled"}>⬇ 匯出 CSV</button></div>
    <div class="scroll-x"><table class="tbl"><thead><tr><th>姓名</th><th>群組</th><th title="完成的情境數（共 ${total} 個）">完成情境</th><th title="各情境最佳成功率的平均">平均成功率</th><th title="80% 以上 3 顆、55% 以上 2 顆、其餘 1 顆">星星</th><th>挑戰次數</th><th>最近更新</th><th></th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${nameOf(r)}</td>
      <td>${r.group_id ? `<span class="pill" style="background:var(--brand)">${esc(gname(r.group_id))}</span>` : `<span class="muted small">${r.user_name ? "未分組" : "-"}</span>`}</td>
      <td><b>${r.done}</b> / ${total}</td><td><b>${r.avg}%</b></td><td class="small">${r.stars} / ${total * 3} ★</td><td>${r.tries}</td>
      <td class="small">${new Date(r.updated_at).toLocaleString("zh-TW")}</td>
      <td><button class="danger sm" data-chdel="${esc(r.client_id)}">刪除</button></td></tr>`).join("") || `<tr><td colspan="8" class="muted">這個範圍目前沒有挑戰紀錄</td></tr>`}</tbody></table></div></div>`;
  $$("[data-cg]").forEach(b => b.onclick = () => { chGroup = b.dataset.cg; vChStats(); });
  $$("[data-chdel]").forEach(b => b.onclick = () => { const r = rows.find(x => x.client_id === b.dataset.chdel);
    if (confirm(`確定刪除「${plainName(r)}」的全部情境挑戰紀錄？（測評結果不受影響）此動作無法復原。`)) busy(b, async () => { await A("admin_delete_challenge", { p_client: r.client_id }); toast("已刪除"); vChStats(); }); });
  $("#chCsv").onclick = () => {
    const head = ["姓名", "群組", `完成情境數(/${total})`, "平均成功率(%)", `星星(/${total * 3})`, "挑戰次數", "最近更新"];
    const body = rows.map(r => [plainName(r), gname(r.group_id), r.done, r.avg, r.stars, r.tries, new Date(r.updated_at).toLocaleString("zh-TW")]);
    const csv = [head, ...body].map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = "disc_challenges.csv"; a.click();
  };
}
const CH_TOTAL = 12; // 情境總數（前台 challenge-data.js 的 CH_SCENARIOS）

/* ---------- 啟動 ---------- */
(async () => {
  const saved = store.get("admin_pw");
  if (saved !== null) { try { if (await rpc("admin_login", { pw: saved })) { PW = saved; return boot(); } } catch {} }
  loginView();
})();
