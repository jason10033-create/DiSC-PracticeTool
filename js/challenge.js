/* 彈性調適「情境挑戰」：沉浸式角色對話、選擇題作答、結算回顧、挑戰紀錄（存在學員瀏覽器，最佳成績同步到資料庫供後台查看）。
   需要在 common.js、app.js、challenge-data.js 之後載入。
   會覆寫 app.js 的 renderAdapt()，在「彈性調適」多加一個「情境挑戰」分頁；其他頁面完全不變。 */

const CH_REL = {
  down: { label: "上對下", hint: "你是主管，對方是部屬", who: "部屬" },
  up: { label: "下對上", hint: "你是部屬，對方是主管", who: "主管" },
  peer: { label: "平行單位", hint: "同儕或跨部門", who: "同事" }
};
const CH_REL_ORDER = ["down", "up", "peer"];
/* 對方的心情：表情符號＋吉祥物動作（動作由 CSS 的 .mood-xxx 控制）*/
const CH_MOOD = {
  happy: { emo: "✨", label: "開心" }, ok: { emo: "", label: "平穩" }, thinking: { emo: "💭", label: "思考中" },
  annoyed: { emo: "💢", label: "不耐煩" }, angry: { emo: "💢", label: "生氣了" }, worried: { emo: "💦", label: "不安" },
  hurt: { emo: "😞", label: "受傷" }, confused: { emo: "❓", label: "困惑" }
};
/* 非最佳選項背後的「溝通慣性」（用來給評語）*/
const CH_HABIT = {
  D: "急著要結果，直接施壓或下結論",
  I: "重視氣氛與熱情，卻少了具體約定或依據",
  S: "為了和諧而退讓、配合或模糊帶過",
  C: "先談細節、流程或規範，少了溫度或速度"
};
const CH_SCORE = { 3: { tag: "最佳", cls: "best", icon: "👍" }, 2: { tag: "不錯", cls: "good", icon: "🙂" }, 1: { tag: "可以更好", cls: "mid", icon: "🤔" }, 0: { tag: "踩雷", cls: "bad", icon: "⚠️" } };
/* 對話中的「成功機率」：用目前為止的作答推估，前幾回合往 50% 收斂，最後一回合剛好等於結算頁的成功機率 */
/* 對話節奏倍率：對方「輸入中」、旁白、出現選項、進下一回合的等待時間都乘上這個倍數 */
const CH_PACE = 2.5;
const chLivePct = (score, done, total) => done ? Math.round(50 + (chPct(score, done * 3) - 50) * done / total) : 50;
const chPct = (score, max) => Math.round(10 + 85 * score / max); // 全選最佳＝95%，全部踩雷＝10%
const chTier = p => p >= 80 ? "good" : p >= 55 ? "mid" : "bad";
const CH_TIER = {
  good: { label: "溝通成功", stars: 3, comment: "你大多選到了最對對方胃口的說法，對方願意跟你一起往目標前進。" },
  mid: { label: "部分達成", stars: 2, comment: "目標部分達成，但有幾個回合沒對到對方在乎的點，對話多繞了一些路。" },
  bad: { label: "未達成目標", stars: 1, comment: "這次沒有達成目標。看看對方在乎什麼、哪裡踩到了雷，再挑戰一次！" }
};

/* ---------- 挑戰紀錄（localStorage，只存在這台裝置的瀏覽器）---------- */
const CH_KEY = "disc_challenge_v1";
function chLoad() { try { const v = JSON.parse(localStorage.getItem(CH_KEY)); if (v && v.items) return v; } catch {} return { items: {}, log: [] }; }
function chSave(d) { try { localStorage.setItem(CH_KEY, JSON.stringify(d)); } catch {} }
/* 把每個情境的最佳成績送到資料庫（後台「填答者結果」顯示完成數量與平均成功率）；
   每次都送完整清單，萬一上次沒送成功也會補上。資料庫只會往上更新，失敗時不影響前台。 */
function chSync(d) {
  const items = {};
  Object.entries(d.items).forEach(([id, it]) => { if (chById(id)) items[id] = { best: it.best, tries: it.tries }; });
  if (Object.keys(items).length) rpc("submit_challenge", { p_client: clientId, p_items: items, p_nick: chNickGet() || null }).catch(() => {});
}
/* 挑戰暱稱：進入情境後、開始對話前必填；記在這個瀏覽器，下次進入情境會帶入上次輸入的暱稱（不帶入測評姓名）。
   後台在學員沒做測評時顯示暱稱；做了測評就以測評姓名為準。 */
const CH_NICK_KEY = "disc_challenge_nick", CH_NICK_MAX = 10;
const chNickGet = () => { try { return (localStorage.getItem(CH_NICK_KEY) || "").trim().slice(0, CH_NICK_MAX); } catch { return ""; } };
const chNickSet = v => { try { localStorage.setItem(CH_NICK_KEY, v); } catch {} };
/* 劇本中的 {me} 換成暱稱；萬一沒有暱稱，連同後面的逗號一起拿掉（「{me}，找我？」→「找我？」）*/
const chMe = (s, nick) => s == null ? s : nick ? String(s).split("{me}").join(nick) : String(s).replace(/\{me\}[，,、]?\s*/g, "");

let chRun = null, chPickOpen = "", /* 目前展開的模式：""／"random"／"pick" */ chPickSel = { rel: "", type: "" };
const chById = id => CH_SCENARIOS.find(s => s.id === id);
const chMax = sc => sc.rounds.length * 3;
const chAv = (t, size = "md", masked = false) => `<span class="ch-av-img${masked ? " masked" : ""}">${MASCOT_ON ? mk(t, { size, eager: true }) : `<span class="ch-letter t-${t}">${masked ? "?" : TLABEL[t]}</span>`}</span>`;
const chStars = n => `<span class="ch-stars" aria-label="${n} 顆星">${[1, 2, 3].map(i => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;
const chTypeName = t => `${TLABEL[t]} ${TNAME[t]}`;
const chWait = ms => new Promise(r => setTimeout(r, reduceMotion() ? Math.min(ms, 120) : ms));

/* ---------- 彈性調適：加上「情境挑戰」分頁（覆寫 app.js 的 renderAdapt）---------- */
function renderAdapt() {
  const tab = (id, t) => `<button class="${adaptTab === id ? "" : "ghost"}" data-tab="${id}">${t}</button>`;
  app.innerHTML = `${back()}<h1>🧭 彈性調適</h1><p class="muted">依據不同的風格調整溝通方式，讓對方更容易買單你的想法。</p>
    <div class="row" style="margin:12px 0">${tab("types", "基本應對原則")}${tab("tool", "風格應對神器")}${tab("challenge", "🎮 情境挑戰")}</div><div id="adaptBody"></div>`;
  $$("[data-tab]").forEach(b => b.onclick = () => { adaptTab = b.dataset.tab; renderAdapt(); });
  adaptTab === "types" ? renderTypes() : adaptTab === "tool" ? renderTool() : chMenu();
}

/* ---------- 挑戰選單 ---------- */
function chMenu() {
  setImm(false);
  const d = chLoad(), done = CH_SCENARIOS.filter(s => d.items[s.id]);
  const avg = done.length ? Math.round(done.reduce((a, s) => a + d.items[s.id].best, 0) / done.length) : 0;
  const starsOf = s => d.items[s.id] ? CH_TIER[chTier(d.items[s.id].best)].stars : 0;
  const stars = CH_SCENARIOS.reduce((a, s) => a + starsOf(s), 0);
  const allDone = done.length === CH_SCENARIOS.length, allGold = allDone && CH_SCENARIOS.every(s => starsOf(s) === 3);
  // 進度格：12 格（3 關係 × 4 風格），只顯示星星，不顯示情境標題
  const dots = CH_REL_ORDER.map(rel => `<div class="ch-prog-row"><span>${CH_REL[rel].label}</span>${TYPES.map(t => { const sc = CH_SCENARIOS.find(s => s.type === t && s.rel === rel), n = starsOf(sc);
    const tip = `${CH_REL[rel].label}・${TLABEL[t]} 型：${n ? n + " 顆星" : "尚未挑戰"}（點選後在下方選擇挑戰）`;
    return `<i class="ch-prog-dot t-${t}${n ? " on" : ""}" role="button" tabindex="0" data-sc="${sc.id}" title="${tip}" aria-label="${tip}">${n ? "★".repeat(n) : TLABEL[t]}</i>`; }).join("")}</div>`).join("");
  const T = getChallengeCfg(SITE).text; // 後台「彈性調適 → 情境挑戰設定」可調整的文字
  const opt = (v, label, sel) => `<option value="${v}"${sel === v ? " selected" : ""}>${label}</option>`;
  $("#adaptBody").innerHTML = `
    <div class="card ch-hero">
      <div class="ch-hero-txt"><h2>${esc(T.heroTitle)}</h2>
        ${T.heroDesc.trim() ? `<p class="muted ch-pre">${esc(T.heroDesc)}</p>` : ""}
        <div class="ch-stats"><span><b>${done.length}</b> / ${CH_SCENARIOS.length} 已挑戰</span><span><b>${stars}</b> / ${CH_SCENARIOS.length * 3} ★</span><span>平均最佳成功率 <b>${done.length ? avg + "%" : "—"}</b></span></div>
        <div class="ch-prog" aria-label="各情境的星等">${dots}</div></div>
    </div>
    <div class="grid c2" style="margin-top:16px">
      <button class="card ch-mode${chPickOpen === "random" ? " on" : ""}" id="chRandom" aria-expanded="${chPickOpen === "random"}" aria-controls="chRand"><span class="ch-mode-ic">🎲</span><b>${esc(T.randBtn)}</b></button>
      <button class="card ch-mode${chPickOpen === "pick" ? " on" : ""}" id="chPickBtn" aria-expanded="${chPickOpen === "pick"}" aria-controls="chPick"><span class="ch-mode-ic">🎯</span><b>${esc(T.pickBtn)}</b></button>
    </div>
    <div class="card ch-picker" id="chRand" ${chPickOpen === "random" ? "" : "hidden"}>
      <h2 style="margin-top:0">${esc(T.randTitle)}</h2>
      ${T.randDesc.trim() ? `<p class="muted ch-pre">${esc(T.randDesc)}</p>` : ""}
      ${T.randNote.trim() ? `<p class="muted small ch-pre">${esc(T.randNote)}</p>` : ""}
      <div class="imm-gorow" style="margin-top:8px"><button class="imm-go" id="chRandGo">進入情境</button></div>
    </div>
    <div class="card ch-picker" id="chPick" ${chPickOpen === "pick" ? "" : "hidden"}>
      <h2 style="margin-top:0">${esc(T.pickTitle)}</h2>
      ${T.pickDesc.trim() ? `<p class="muted ch-pre">${esc(T.pickDesc)}</p>` : ""}
      <div class="ch-selects">
        <label><select id="chSelRel" aria-label="你和對方的關係">${opt("", "請選擇關係", chPickSel.rel)}${CH_REL_ORDER.map(r => opt(r, `${CH_REL[r].label}（${CH_REL[r].hint}）`, chPickSel.rel)).join("")}</select></label>
        <label><select id="chSelType" aria-label="對方的風格">${opt("", "請選擇風格", chPickSel.type)}${TYPES.map(t => opt(t, chTypeName(t), chPickSel.type)).join("")}</select></label>
      </div>
      <div class="ch-pick-info" id="chPickInfo"></div>
      <div class="imm-gorow" style="margin-top:8px"><button class="imm-go" id="chPickGo" disabled>進入情境</button></div>
    </div>
    ${allGold ? chAchieve("gold") : allDone ? chAchieve("all", 36 - stars) : ""}`;
  // 兩個模式按鈕：點了才在下方展開說明與「進入情境」；再點一次收起，點另一個則切換
  const setOpen = mode => {
    chPickOpen = chPickOpen === mode ? "" : mode;
    [["random", "#chRandom", "#chRand"], ["pick", "#chPickBtn", "#chPick"]].forEach(([m, btn, panel]) => {
      const on = chPickOpen === m; $(panel).hidden = !on; $(btn).classList.toggle("on", on); $(btn).setAttribute("aria-expanded", on);
    });
    const panel = chPickOpen === "random" ? $("#chRand") : chPickOpen === "pick" ? $("#chPick") : null;
    if (panel) panel.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" });
  };
  $("#chRandom").onclick = () => setOpen("random");
  $("#chPickBtn").onclick = () => setOpen("pick");
  $("#chRandGo").onclick = () => {
    const pool = CH_SCENARIOS.filter(s => !d.items[s.id]);
    const list = pool.length ? pool : CH_SCENARIOS;
    chBrief(list[Math.floor(Math.random() * list.length)], "random");
  };
  const refresh = () => {
    chPickSel = { rel: $("#chSelRel").value, type: $("#chSelType").value };
    const sc = chPickSel.rel && chPickSel.type ? CH_SCENARIOS.find(s => s.type === chPickSel.type && s.rel === chPickSel.rel) : null, it = sc && d.items[sc.id];
    $("#chPickGo").disabled = !sc;
    $("#chPickInfo").innerHTML = sc ? `<div class="ch-pick-card t-${sc.type}">${chAv(sc.type, "sm")}<div><b>${CH_REL[sc.rel].label}・對方是 ${chTypeName(sc.type)}的${CH_REL[sc.rel].who}</b>
      <div class="small muted">${it ? `已挑戰 ${it.tries} 次・最佳 ${it.best}% ${chStars(CH_TIER[chTier(it.best)].stars)}` : "尚未挑戰"}</div></div></div>` : "";
  };
  $("#chSelRel").onchange = refresh; $("#chSelType").onchange = refresh; refresh();
  $("#chPickGo").onclick = () => { const sc = CH_SCENARIOS.find(s => s.type === chPickSel.type && s.rel === chPickSel.rel); if (sc) chBrief(sc, "pick"); };
  // 進度格：點任一格＝展開「選擇挑戰」並帶入該格的關係與風格（首次或再次挑戰都一樣），由使用者自己按「進入情境」
  $$(".ch-prog-dot[data-sc]").forEach(el => {
    const go = () => {
      const sc = CH_SCENARIOS.find(s => s.id === el.dataset.sc); if (!sc) return;
      $("#chSelRel").value = sc.rel; $("#chSelType").value = sc.type; refresh();
      if (chPickOpen !== "pick") setOpen("pick");
      else $("#chPick").scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" });
    };
    el.onclick = go;
    el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
  });
}
/* 成就：完成全部情境／全部三顆星 */
function chAchieve(kind, missing) {
  const gold = kind === "gold";
  return `<div class="ch-achieve ${gold ? "gold" : ""}" role="status">
    <div class="ch-achieve-mk">${TYPES.map(t => `<span class="ch-av mood-happy anim">${chAv(t, "sm")}</span>`).join("")}</div>
    <p class="ch-achieve-kicker">${gold ? "ACHIEVEMENT ・ PERFECT" : "ACHIEVEMENT UNLOCKED"}</p>
    <h2>${gold ? "👑 彈性調適大師" : "🏆 情境挑戰全制霸"}</h2>
    <p>${gold ? "12 個情境全部三顆星！無論對方是 D、i、S 還是 C，是主管、部屬還是同事，你都能找到最對味的說法。"
      : `你完成了全部 12 個情境，已經和四種風格的主管、部屬、同事都過過招了！${missing ? `再挑戰還沒拿滿三顆星的情境（還差 ${missing} 顆星），解鎖「彈性調適大師」。` : ""}`}</p>
  </div>`;
}

/* ---------- 情境簡介（前情提要、目標、對方角色）---------- */
function chBrief(sc, mode) {
  setImm(true);
  const mystery = mode === "random", rel = CH_REL[sc.rel], it = chLoad().items[sc.id];
  app.innerHTML = `<div class="ch-wrap">
    <a class="imm-back" href="#" id="chBack">← 回情境挑戰</a>
    <div class="imm-card ch-brief t-${mystery ? "X" : sc.type}">
      <div class="ch-brief-top">
        <div class="ch-av mood-ok">${chAv(sc.type, "lg", mystery)}</div>
        <div><p class="imm-kicker">${mystery ? "🎲 隨機挑戰" : "🎯 選擇挑戰"}・${rel.label}</p>
          <h1 class="ch-title">${esc(sc.title)}</h1>
          <p class="ch-who"><b>${esc(sc.npc.name)}</b>｜${esc(sc.npc.role)}　<span class="pill ${mystery ? "" : "t-" + sc.type}" style="${mystery ? "background:var(--muted)" : ""}">${mystery ? "？型" : chTypeName(sc.type)}</span></p>
          ${it && !mystery ? `<p class="small muted" style="margin:4px 0 0">已挑戰 ${it.tries} 次・最佳 ${it.best}% ${chStars(CH_TIER[chTier(it.best)].stars)}</p>` : ""}</div>
      </div>
      <div class="ch-sec"><h3>📋 前情提要</h3><p>${esc(sc.brief)}</p></div>
      <div class="ch-sec"><h3>🔎 對方給人的感覺</h3><p>${esc(sc.cues)}</p></div>
      <div class="ch-sec goal"><h3>🎯 你的目標</h3><p>${esc(sc.goal)}</p></div>
      ${mystery ? `<div class="ch-ident" id="chIdent"><h3>🕵️ 先猜猜看：${esc(sc.npc.name)} 最可能是哪一型？</h3>
        <div class="ch-ident-btns">${TYPES.map(t => `<button class="chip t-${t}" data-id="${t}" aria-pressed="false">${chTypeName(t)}</button>`).join("")}</div></div>` : ""}
      <div class="ch-nick">
        <label for="chNick"><b>👤 你的暱稱</b></label>
        <input id="chNick" type="text" maxlength="${CH_NICK_MAX}" placeholder="請輸入暱稱" autocomplete="nickname" value="${esc(chNickGet())}" aria-required="true">
      </div>
      <div class="imm-gorow"><button class="imm-go" id="chGo">開始對話</button></div>
    </div></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#chBack").onclick = e => { e.preventDefault(); chExitToMenu(); };
  let guess = null;
  if (mystery) $$("#chIdent [data-id]").forEach(b => b.onclick = () => {
    guess = guess === b.dataset.id ? null : b.dataset.id;
    $$("#chIdent [data-id]").forEach(x => { x.classList.toggle("on", x.dataset.id === guess); x.setAttribute("aria-pressed", x.dataset.id === guess); });
  });
  // 暱稱必填：沒填時「開始對話」不能按
  const nickIn = $("#chNick"), goBtn = $("#chGo");
  const nickVal = () => nickIn.value.trim().slice(0, CH_NICK_MAX);
  const syncGo = () => { goBtn.disabled = !nickVal(); };
  nickIn.oninput = syncGo;
  nickIn.onkeydown = e => { if (e.key === "Enter" && !e.isComposing && !goBtn.disabled) goBtn.click(); };
  syncGo();
  goBtn.onclick = async e => {
    const nick = nickVal(); if (!nick) { nickIn.focus(); return; }
    e.target.disabled = true; nickIn.disabled = true;
    chNickSet(nick);
    ChMusic.start(getChallengeCfg(SITE).music); // 在點擊當下啟動，瀏覽器才允許播放聲音
    // 過場幕還蓋著畫面時就先換成對話畫面，幕淡出後直接看到對話（不會再閃出一下前情提要頁）
    await chCurtain("start", sc, mystery, () => { if ($("#chGo")) chStart(sc, mode, guess, nick); }); // 過場期間已離開這個畫面就不開始
  };
}
function chExitToMenu() { ChMusic.stop(); chCurtainOff(); setImm(false); chRun = null; adaptTab = "challenge"; renderAdapt(); }

/* ---------- 對話 ---------- */
function chStart(sc, mode, guess, nick) {
  const mystery = mode === "random", t = sc.type, ct = mystery ? "X" : t; // 隨機挑戰：整場對話都維持問號黑影與中性顏色
  chRun = { sc, mode, guess, nick, mystery, ct, cur: 0, picks: [], busy: false };
  app.innerHTML = `<div class="ch-wrap ch-play">
    <div class="ch-top"><a class="imm-exit" href="#" id="chExit">離開</a>
      <div class="ch-steps" id="chSteps">${sc.rounds.map((r, i) => `<span class="ch-step${i === 0 ? " now" : ""}">${esc(r.stage)}</span>`).join("")}</div>
      <span class="pill" style="background:var(--muted)">${CH_REL[sc.rel].label}</span>${chMusicBtn()}</div>
    <div class="imm-card ch-card t-${ct}">
      <div class="ch-head">
        <div class="ch-avcol"><div class="ch-av mood-ok" id="chAv">${chAv(t, "md", mystery)}<span class="ch-emo" id="chEmo"></span></div><span class="ch-mood" title="對方此刻的心情"><b id="chMoodLbl">${CH_MOOD.ok.label}</b></span></div>
        <div class="ch-head-info"><b>${esc(sc.npc.name)}</b> <span class="pill ${mystery ? "" : "t-" + t}" style="${mystery ? "background:var(--muted)" : ""}">${mystery ? (guess ? `你猜：${TLABEL[guess]} 型` : "？型") : chTypeName(t)}</span><div class="muted small">${esc(sc.npc.role)}</div>
          <div class="ch-trust" title="依你目前的回應，推估這次溝通能達成目標的機率"><span>成功機率</span><div class="ch-trust-bar"><i id="chTrust" style="width:50%"></i></div><span id="chPctLbl" class="ch-pct">50%</span></div></div>
      </div>
      <details class="ch-mini"><summary>📋 情境與目標</summary><p>${esc(sc.brief)}</p><p><b>🎯 你的目標：</b>${esc(sc.goal)}</p></details>
      <div class="ch-log" id="chLog" aria-live="polite"></div>
      <div class="ch-ask" id="chAsk"></div>
    </div></div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  chBindMusicBtn();
  $("#chExit").onclick = e => { e.preventDefault(); if (confirm("離開後，這次的對話不會留下紀錄，確定要離開嗎？")) chExitToMenu(); };
  chRound();
}
const chPick = (v, prevBad) => v == null ? v : typeof v === "string" ? v : prevBad ? v.bad : v.ok;
const chLine = (sc, i, picks) => { // 第 i 回合對方開口說的話（依上一回合的選擇分支）
  const rd = sc.rounds[i]; if (i === 0) return rd.npc;
  const prev = sc.rounds[i - 1].o[picks[i - 1]];
  return "nx" in prev ? prev.nx : chPick(rd.npc, prev.s === 0);
};
function chAppend(html) { const log = $("#chLog"); if (!log) return null; log.insertAdjacentHTML("beforeend", html); return log.lastElementChild; }
function chScroll(el) { if (el) el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" }); }
async function chTyping() {
  const el = chAppend(`<div class="ch-msg npc typing"><span></span><span></span><span></span></div>`); chScroll(el);
  await chWait(650 * CH_PACE); if (el) el.remove();
}
async function chRound() {
  const r = chRun, sc = r.sc, rd = sc.rounds[r.cur], picks = r.picks.map(p => p.i);
  const prevBad = r.cur > 0 && r.picks[r.cur - 1].opt.s === 0;
  $$("#chSteps .ch-step").forEach((s, i) => { s.classList.toggle("done", i < r.cur); s.classList.toggle("now", i === r.cur); });
  $("#chAsk").innerHTML = "";
  const n = chMe(chPick(rd.n, prevBad), r.nick);
  if (n) { chScroll(chAppend(`<div class="ch-narr">${esc(n)}</div>`)); await chWait(500 * CH_PACE); }
  const line = chMe(chLine(sc, r.cur, picks), r.nick);
  if (line) { await chTyping(); if (!$("#chLog")) return; chScroll(chAppend(`<div class="ch-msg npc t-${r.ct}"><b>${esc(sc.npc.name)}</b>${esc(line)}</div>`)); }
  await chWait(1200 * CH_PACE); // 對方說完後，讓學員先讀一下（1.2 秒 × CH_PACE），再跳出「你怎麼開場？」與選項
  if (chRun !== r) return;
  const opts = shuffle(rd.o.map((o, i) => ({ ...o, i })));
  const ask = $("#chAsk"); if (!ask) return;
  ask.innerHTML = `<p class="ch-q"><span class="ch-stage-tag">${esc(rd.stage)}</span>${esc(rd.ask)}</p>
    <div class="ch-opts">${opts.map((o, k) => `<button class="ch-opt" data-k="${k}"><span class="ch-opt-k">${"ABCD"[k]}</span><span>${esc(o.t)}</span></button>`).join("")}</div>`;
  $$("#chAsk .ch-opt").forEach(b => b.onclick = () => chAnswer(opts[+b.dataset.k]));
  if (r.cur > 0) chScroll(ask);
}
async function chAnswer(o) {
  const r = chRun; if (!r || r.busy) return; r.busy = true;
  const sc = r.sc, last = r.cur === sc.rounds.length - 1;
  r.picks.push({ i: o.i, opt: o });
  $("#chAsk").innerHTML = "";
  chScroll(chAppend(`<div class="ch-msg me"><b>你</b>${esc(o.t)}</div>`));
  await chTyping(); if (!$("#chLog")) return;
  chSetMood(o.m, o.s);
  chScroll(chAppend(`<div class="ch-msg npc t-${r.ct}"><b>${esc(sc.npc.name)}</b>${esc(chMe(o.r, r.nick))}</div>`));
  r.busy = false;
  if (!last) { r.cur++; await chWait(700 * CH_PACE); if ($("#chLog")) chRound(); return; }
  $$("#chSteps .ch-step").forEach(s => { s.classList.add("done"); s.classList.remove("now"); });
  const ask = $("#chAsk");
  ask.innerHTML = `<div class="ch-end"><p class="muted">— 對話結束 —</p><button class="imm-go" id="chResult">查看結果</button></div>`;
  chScroll(ask);
  $("#chResult").onclick = async e => {
    e.target.disabled = true;
    ChMusic.stop(2200);
    await chCurtain("result", sc, r.mystery);
    if (chRun !== r) return; // 過場期間已離開
    chFinish();
  };
}
function chSetMood(m, s) {
  const r = chRun, av = $("#chAv"); if (!av) return;
  av.className = "ch-av mood-" + m; void av.offsetWidth; av.classList.add("anim");
  $("#chEmo").textContent = CH_MOOD[m].emo;
  $("#chMoodLbl").textContent = CH_MOOD[m].label;
  const p = chLivePct(r.picks.reduce((a, x) => a + x.opt.s, 0), r.picks.length, r.sc.rounds.length);
  const bar = $("#chTrust"); bar.style.width = p + "%"; bar.className = p >= 80 ? "hi" : p < 55 ? "lo" : ""; // 顏色門檻同結算頁：≥80 溝通成功、<55 未達成
  $("#chPctLbl").textContent = p + "%";
}

/* ---------- 音樂開關（對話畫面上方）---------- */
function chMusicBtn() {
  if (!ChMusic.available(getChallengeCfg(SITE).music)) return "";
  const on = ChMusic.userOn();
  return `<button class="ch-music${on ? " on" : ""}" id="chMusic" type="button" aria-pressed="${on}" title="${on ? "關閉背景音樂" : "開啟背景音樂"}"><span class="ic">${on ? "🔊" : "🔇"}</span><span>音樂</span></button>`;
}
function chBindMusicBtn() {
  const b = $("#chMusic"); if (!b) return;
  b.onclick = () => { const on = ChMusic.toggle(); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.title = on ? "關閉背景音樂" : "開啟背景音樂"; $(".ic", b).textContent = on ? "🔊" : "🔇"; };
}
// 用瀏覽器上一頁或站內連結離開時，也要停止音樂、收起過場
window.addEventListener("hashchange", () => { ChMusic.stop(300); chCurtainOff(); chRun = null; });

/* ---------- 過場動畫（約 2.5 秒）：按「開始對話」後、按「查看結果」後 ---------- */
function chCurtainOff() { const el = $("#chCurtain"); if (el) el.remove(); }
function chCurtain(kind, sc, mystery, beforeOut) {
  chCurtainOff();
  const t = mystery ? "X" : sc.type;
  const el = document.createElement("div");
  el.id = "chCurtain"; el.className = `ch-curtain ${kind} t-${t}`; el.setAttribute("role", "status");
  el.innerHTML = kind === "start"
    ? `<div class="ch-cur-in"><p class="ch-cur-kicker">${CH_REL[sc.rel].label}・${sc.rounds.length} 回合</p>
        <div class="ch-cur-av">${chAv(sc.type, "lg", mystery)}</div>
        <h2 class="ch-cur-title">${esc(sc.title)}</h2>
        <p class="ch-cur-sub">${esc(sc.npc.name)} 已經就位，對話即將開始…</p>
        <div class="ch-cur-bar"><i></i></div></div>`
    : `<div class="ch-cur-in"><p class="ch-cur-kicker">對話結束</p>
        <div class="ch-cur-dial"><span></span><span></span><span></span></div>
        <h2 class="ch-cur-title">結算中</h2>
        <p class="ch-cur-sub">正在總結這次對話的成功機率與溝通建議…</p>
        <div class="ch-cur-bar"><i></i></div></div>`;
  const ms = reduceMotion() ? 900 : 2500;
  el.style.setProperty("--dur", ms + "ms");
  document.body.appendChild(el);
  return new Promise(res => setTimeout(() => {
    if (!el.isConnected) return res();
    if (beforeOut) beforeOut(); // 幕開始淡出前，先把後面的畫面換好
    el.classList.add("out"); setTimeout(() => { el.remove(); res(); }, reduceMotion() ? 0 : 380);
  }, ms));
}

/* ---------- 結算 ---------- */
function chFinish() {
  const r = chRun, sc = r.sc;
  const score = r.picks.reduce((a, p) => a + p.opt.s, 0), pct = chPct(score, chMax(sc));
  const d = chLoad(), it = d.items[sc.id] || { tries: 0, best: 0 };
  const at = Date.now();
  d.items[sc.id] = { tries: it.tries + 1, best: Math.max(it.best, pct), last: pct, at };
  d.log.unshift({ id: sc.id, at, pct, mode: r.mode, guess: r.guess, picks: r.picks.map(p => p.i) }); // 明細只留在學員自己的瀏覽器
  d.log = d.log.slice(0, 60);
  chSave(d);
  chSync(d);
  chDebrief({ sc, nick: r.nick, picks: r.picks.map(p => p.i), pct, mode: r.mode, guess: r.guess, newBest: it.tries > 0 && pct > it.best, prevBest: it.best });
}
/* 結算頁：成功機率、結局、精簡評語、逐回合回顧（抽屜式）*/
function chDebrief(res) {
  setImm(true);
  const sc = res.sc, t = sc.type, rel = CH_REL[sc.rel], tier = chTier(res.pct), T = CH_TIER[tier], P = getType(adaptMap, t);
  const finalMood = tier === "good" ? "happy" : tier === "mid" ? "thinking" : (t === "D" || t === "C") ? "annoyed" : "hurt";
  const rows = sc.rounds.map((rd, i) => ({ rd, o: rd.o[res.picks[i]], best: rd.o.reduce((a, b) => b.s > a.s ? b : a), line: chMe(chLine(sc, i, res.picks), res.nick) }));
  // 評語：只列這場沒選到最佳答案的回合重點（分數低的優先，最多 3 項）＋明顯的溝通慣性＋一句關鍵提醒
  const missed = rows.filter(x => x.o.s < 3).sort((a, b) => a.o.s - b.o.s).slice(0, 3);
  const habits = {}; rows.forEach(x => { if (x.o.s < 3 && x.o.h) habits[x.o.h] = (habits[x.o.h] || 0) + 1; });
  const topHabit = Object.keys(habits).sort((a, b) => habits[b] - habits[a]).find(h => habits[h] >= 2);
  const dirTip = sc.rel === "down" ? ADAPT_DOWN[t] : sc.rel === "up" ? ADAPT_UP[t] : P.dos[0];
  const ring = `<div class="ch-ring t-${t}" style="--p:${res.pct}"><div><b>${res.pct}<small>%</small></b><span>成功機率</span></div></div>`;
  const reveal = res.mode === "random" ? `<p class="ch-badge ${res.guess === t ? "" : "miss"}">🕵️ ${esc(sc.npc.name)} 是 <b>${chTypeName(t)}</b>${res.guess ? (res.guess === t ? "，你猜對了！" : `，你猜的是 ${TLABEL[res.guess]} 型`) : ""}</p>` : "";
  app.innerHTML = `<div class="ch-wrap">
    <a class="imm-back" href="#" id="chBack">← 回情境挑戰</a>
    <div class="imm-card ch-result t-${t}">
      <p class="imm-kicker" style="text-align:center">挑戰結果・${rel.label}・${esc(sc.title)}</p>
      <div class="ch-res-top">
        <div class="ch-av mood-${finalMood} anim${res.mode === "random" ? " reveal" : ""}">${chAv(t, "lg")}<span class="ch-emo">${CH_MOOD[finalMood].emo}</span></div>
        ${ring}
      </div>
      <h2 class="ch-tier ${tier}">${chStars(T.stars)} ${T.label}</h2>
      ${reveal}${res.newBest ? `<p class="ch-badge">🎉 刷新個人最佳紀錄（原本 ${res.prevBest}%）</p>` : ""}
      <div class="ch-ending"><b>📖 結局</b><p>${esc(sc.end[tier])}</p></div>
    </div>
    <div class="imm-card">
      <h2 style="margin-top:0">💬 評語與建議</h2>
      <p>${esc(T.comment)}</p>
      ${missed.length ? `<ul class="ch-keys">${missed.map(x => `<li><span class="ch-stage-tag">${esc(x.rd.stage)}</span>${esc(x.rd.k)}</li>`).join("")}</ul>`
        : `<p>四個回合都選到最佳回應，${esc(sc.npc.name)} 感受到你的用心！</p>`}
      ${topHabit ? `<p class="ch-habit">🔁 你有 ${habits[topHabit]} 次選了「${esc(CH_HABIT[topHabit])}」的說法（偏 ${TLABEL[topHabit]} 型的慣性）。${topHabit === t ? `對方也是 ${TLABEL[t]} 型，同樣的方式容易正面碰撞。` : ""}</p>` : ""}
      <div class="box t-${t}" style="margin-top:12px"><b>💡 面對 ${TLABEL[t]} 型的${esc(rel.who)}：</b>${esc(dirTip)}</div>
    </div>
    <div class="imm-card">
      <h2 style="margin-top:0">🔍 逐回合回顧</h2>
      <p class="small muted" style="margin:-4px 0 8px">點選每個回合，查看評語與建議回答。</p>
      ${rows.map((x, i) => { const sv = CH_SCORE[x.o.s]; return `<details class="ch-rev">
        <summary><span class="ch-stage-tag">${i + 1}・${esc(x.rd.stage)}</span><span class="ch-rev-ask">${esc(x.rd.ask)}</span><span class="ch-fb ${sv.cls}">${sv.icon} ${sv.tag}</span></summary>
        <div class="ch-rev-body">
          <p class="ch-rev-w">${esc(x.o.w)}</p>
          ${x.o.s < 3 ? `<div class="ch-rev-best"><small>👍 建議回答</small><p>${esc(x.best.t)}</p><p class="ch-rev-why">${esc(x.best.w)}</p></div>` : ""}
          <div class="ch-rev-mine">${x.line ? `<p><b>${esc(sc.npc.name)}：</b>${esc(x.line)}</p>` : ""}<p><b>你：</b>${esc(x.o.t)}</p><p><b>${esc(sc.npc.name)}：</b>${esc(chMe(x.o.r, res.nick))}</p></div>
        </div></details>`; }).join("")}
    </div>
    <div class="ch-actions"><button class="ghost" id="chToMenu">回情境挑戰</button><button class="soft" id="chPrinciple">查看 ${TLABEL[t]} 型基本應對原則</button><button id="chAgain">🔁 再挑戰一次</button></div>
  </div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#chBack").onclick = e => { e.preventDefault(); chExitToMenu(); };
  $("#chToMenu").onclick = chExitToMenu;
  $("#chAgain").onclick = () => chBrief(sc, "pick"); // 已揭曉風格，再挑戰時用一般模式
  $("#chPrinciple").onclick = () => { setImm(false); chRun = null; adaptTab = "types"; typesSel = t; renderAdapt(); };
}

