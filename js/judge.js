/* 評審版 Demo 影片（前台段）：開場 → 痛點 → 五個步驟（探索 → 知己 → 知彼 → 調適 → 演練）實際操作 → 自動接續後台（judge-admin.html）
   要改影片上的字，只要改下面 T 這一段；兩行字幕用 \n 分開（第二行自動縮小）。全片（前台＋後台）目標 5 分鐘以內。*/
(() => {
  /* ================= 字幕與字卡文字 ================= */
  const T = {
    open: { kick: "MOXA AI 創客獎 ・ Demo", title: "DiSC 人際風格實踐平台", sub: "看得懂、查得到、能演練", say: "DiSC 人際風格實踐平台" },
    pain: { kick: "", title: "溝通的隔閡，每天都在消耗團隊",
      points: ["風格不同，造成誤解、衝突、會議空轉", "上過課，幾週後只記得「我是 D 型」", "遇到溝通僵局，沒有工具能查詢和練習「該怎麼說」"],
      src: "全球職場平均每人每週花 2.1 小時處理衝突（CPP Global Human Capital Report）" },
    home: "四個步驟：探索 → 知己 → 知彼 → 調適\n手機、電腦都能立即上手",
    explore1: "① 探索：沒學過 DiSC 也沒關係\n點一下，大家就來自我介紹",
    explore2: "12 種細分風格\n看看各種子風格的目標與關注有何不同",
    explore3: "每個人都是四種風格的混合體\n點選圓上任一點，模擬風格比例與八大優先性",
    tools: "解密工具：圖文教材，幾分鐘看懂四種風格\n講師後台即時更新",
    self1: "② 知己：15 題自我測評\n每題選「最像我」與「最不像我」",
    self3: "立即計分，判讀 23 種結果類型\n一鍵下載專屬結果小卡",
    others1: "③ 知彼：識別他人\n心態準備：不貼標籤，大膽假設、小心求證",
    others2: "不必請對方做測評：2 題快速判斷\n節奏快或慢？重邏輯還是重關係？",
    others3: "10 秒推估對方「可能的風格」\n想更完整，也可以改用 10 題詳細識別",
    adapt1: "④ 調適：風格應對神器\n選好「自己」與「對方」的風格，144 種組合",
    adapt2: "再選關係方向：上對下、下對上、平行單位\n432 種情境，各有專屬說法",
    adapt3: "怎麼調整、避免踩雷、如何找到共識\n遇到卡關，1 分鐘就查得到",
    chCard: { kick: "NEW・新功能上線", title: "情境挑戰", sub: "對話模擬：在真實對話前，先在這裡試試水溫", say: "情境挑戰。在真實對話前，先在這裡試試水溫" },
    ch1: "12 個科技業職場情境\n四種風格 × 上對下、下對上、平行單位",
    ch2: "隨機挑戰：不告訴你對方是哪一型\n只給行為線索，先猜猜看",
    ch3: "對方開口後，你選一句最可能說的話\nAI即時回應，心情與成功機率同步變化",
    ch4: "糟糕!說法沒提到對方在意的點\n成功機率就往下掉",
    ch5: "換個對方在乎的說法\n對話重新燃起希望",
    ch6: "開頭、應對、深入、收尾\n4 個回合，走完一場真實對話",
    ch7: "結算：成功機率、結局與評等\n同時揭曉對方的風格",
    ch8: "評語直接點出你的「溝通慣性」\n習慣用哪一型的方式說話，一看就懂",
    ch9: "逐回合回顧：每一句的建議說法與原因\n可以無限次重玩，直到拿滿三顆星",
    toolsArticle: "四種風格速覽",   // 解密工具示範：點開這篇，滑過 D、i、S、C
    chScenario: "peer-C",          // 情境挑戰示範的情境：平行單位・C 型「品保不讓出貨」
    chNick: "Alex",
    toAdmin: { kick: "講師／HR 視角", title: "管理後台", sub: "一個後台，管理全部內容與學員成果" },
    demoName: "Alex"
  };
  /* 情境挑戰示範：猜對方是哪一型（D／I／S／C），以及 4 回合的選擇（依選項文字比對）
     前兩回合選「熱情、拉關係」的說法（偏 i 型慣性，對 C 型不管用），後兩回合選最佳說法 → 部分達成、並出現慣性診斷 */
  const CH_GUESS = "C";
  const CH_PICKS = ["可以幫個忙通融一下嗎", "上一代產品的電路板跟這次幾乎一樣", "下午三點前給你", "測試計畫的樣本數"];
  /* 「識別他人」快速判斷：第 1 題選 top（上）或 bottom（下），第 2 題選 left（左）或 right（右）→ 下＋左＝C 型 */
  const QJ_V = "bottom", QJ_H = "left";
  /* 「看懂自己」示範作答：每題「最像我」與「最不像我」要選的風格（結果會是 i 型帶 D 或 S 傾向）*/
  const SELF_MOST = ["I", "I", "D", "I", "S", "I", "D", "I", "I", "S", "I", "D", "I", "S", "I"];
  const SELF_LEAST = ["C", "C", "S", "C", "C", "C", "C", "S", "C", "C", "D", "C", "C", "C", "S"];
  /* 作答快轉段的加速倍率（1 ＝ 原本速度）*/
  const FF = 5;
  /* ================================================== */

  const { wait, realWait, spoke, cap, tag, card, cardOff, q, moveTo, moveXY, ripple, click, tap, type, scrollTo, scrollToEl, ff, cp, start, goPage } = DK;
  const home = async () => { const b = document.querySelector('.wrap a[href="#/"], a.imm-back'); if (b && b.offsetParent) await click(b, { dur: 0.5 }); else location.hash = "#/"; await q(".feature"); await wait(400); window.scrollTo({ top: 0, behavior: "instant" }); };
  const optIdx = (opts, t) => Math.max(0, opts.findIndex(o => o.type === t));
  // 自己控制的平滑捲動（圖片延遲載入時，瀏覽器內建的 smooth 捲動偶爾會被打斷）
  const glide = (y, ms) => new Promise(r => { const y0 = scrollY, max = document.documentElement.scrollHeight - innerHeight, y1 = Math.max(0, Math.min(y, max)), d = ms / DK.SPEED, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / d), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; window.scrollTo({ top: y0 + (y1 - y0) * e, behavior: "instant" }); k < 1 ? setTimeout(() => step(performance.now()), 16) : r(); }; step(t0); });
  const glideTo = (el, offset, ms) => glide(scrollY + el.getBoundingClientRect().top - offset, ms);
  // 把元素捲到畫面中央（太高時對齊上緣）
  const center = (el, ms) => { const r = el.getBoundingClientRect(); return glide(scrollY + r.top - Math.max(70, (innerHeight - r.height) / 2), ms); };
  const imgReady = fig => { const im = fig && fig.querySelector("img"); return !im || (im.complete && im.naturalHeight) ? Promise.resolve() : new Promise(r => { im.addEventListener("load", r, { once: true }); setTimeout(r, 4000); }); };
  /* 勾選「施測前請留意」「心態準備」的每一項：約原本的 2.5 倍速，需要時先平滑捲動，避免停頓（不顯示快轉標示）*/
  const CHECK_K = 2.5;
  const checkAll = async after => { const box = document.querySelector(".imm-checks"); if (box) { const b = box.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight - 190) await glide(scrollY + Math.min(b.top - 90, b.bottom - (innerHeight - 210)), 600); } /* 整個清單停在字幕上方，勾選途中就不用再捲動 */
    for (const l of document.querySelectorAll(".imm-check")) { const r = l.getBoundingClientRect(); if (r.bottom > innerHeight - 170 || r.top < 90) await glide(scrollY + r.top - innerHeight * 0.35, 320); await click(l, { dur: 0.3 / CHECK_K, rip: 140 / CHECK_K, after: after / CHECK_K, fx: 0.92, noReveal: true }); } };
  const gone = async (sel, ms = 8000) => { const t0 = Date.now(); while (document.querySelector(sel) && Date.now() - t0 < ms) await realWait(80); };

  async function run() {
    // 開場字卡（實際秒數）：開場停 2.6 秒；痛點最後一點出現後停 2.4 秒
    await card(T.open, 2600, { real: true }); await card(T.pain, 2400, { step: 1500, real: true }); await cardOff();

    // 首頁：五個步驟
    location.hash = "#/"; await q(".feature"); await cap(T.home); await wait(700);
    for (const id of ["tools", "self", "others", "adapt"]) { await moveTo(await q(`.feature[data-f="${id}"]`), { dur: 0.4 }); await wait(160); }

    // ① 探索：首頁 DiSC 探索三個互動區塊
    tag("① 探索");
    const blocks = [...document.querySelectorAll("#dxExplore .dx-block")];
    if (blocks.length === 3) {
      await center(blocks[0].querySelector(".dx-m1") || blocks[0], 1100); await cap(T.explore1);
      for (const t of ["I", "S", "C"]) { const seg = document.querySelector(`#dxExplore .dx-m1 .dx-seg[data-t="${t}"]`); if (seg) await tap(seg, { dur: 0.55, after: 1300 }); }
      await wait(900); await cp("explore1");
      await center(blocks[1], 1000); await cap(T.explore2);
      const hub = document.querySelector("#dxExplore .dx-hub"); if (hub) { await tap(hub, { dur: 0.55, after: 200 }); await realWait(3000); }
      await wait(1300); await cp("explore2");
      await center(blocks[2], 1000); await cap(T.explore3);
      // 在圓上「拖曳」：沿著一條弧線連續點選，亮色區域與比例、八大優先性跟著變
      const svg3 = document.querySelector("#dxExplore .dx-dot-svg");
      if (svg3) {
        const toScreen = (x, y) => { const pt = svg3.createSVGPoint(); pt.x = x; pt.y = y; const p = pt.matrixTransform(svg3.getScreenCTM()); return [p.x, p.y]; };
        const press = (x, y) => { const [cx, cy] = toScreen(x, y); svg3.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: cx, clientY: cy, pointerType: "touch", pointerId: 7 })); return [cx, cy]; };
        const path = [];
        for (let i = 0; i <= 26; i++) { const a = (-135 + i * 6.5) * Math.PI / 180, r = 175 - i * 2.2; path.push([400 + r * Math.cos(a), 400 + r * Math.sin(a)]); }
        let [sx, sy] = toScreen(...path[0]); await moveXY(sx, sy, 0.6); ripple();
        for (const [x, y] of path) { const [cx, cy] = press(x, y); await moveXY(cx, cy, 0.09); }
        await wait(1800); await cp("explore3");
      }
      await glide(0, 900);
    }

    // 解密工具：圖文教材（點開「四種風格速覽」快速滑過 D、i、S、C）
    await cap(T.tools); await click(await q('.feature[data-f="tools"]'), { after: 500 });
    await q(".article-item"); await wait(500);
    const art = [...document.querySelectorAll(".article-item")].find(b => b.textContent.includes(T.toolsArticle)) || document.querySelector(".article-item");
    await click(art, { after: 700 }); await q("#app .blk"); await cp("tools");
    for (const h of document.querySelectorAll("#app h2.blk")) { const f = h.nextElementSibling; await glideTo(h, 90, 800); await imgReady(f && f.matches("figure") ? f : null); await wait(650); }
    await glide(0, 900);
    await home();

    // ② 知己：看懂自己 15 題（第 2 題起快轉）
    tag("② 知己"); await cap(T.self1); await click(await q('.feature[data-f="self"]'), { after: 700 });
    await cp("self-intro");
    await checkAll(160);
    await wait(300);
    await type(await q("#nm"), T.demoName, { per: 80, after: 250 });
    await click(await q("#go:not([disabled])"), { after: 700 });
    await q(".imm-qcard");
    const n = selfRun.qs.length;
    for (let i = 0; i < n; i++) {
      const fast = i >= 1; if (i === 1) ff(true);
      const opts = selfRun.qs[selfRun.cur].options, sp = fast ? { dur: 0.2 / FF, after: 90 / FF, snap: true } : { dur: 0.55, after: 360 };
      await click(await q(`.mark.most[data-i="${optIdx(opts, SELF_MOST[i % SELF_MOST.length])}"]`), sp);
      let li = optIdx(opts, SELF_LEAST[i % SELF_LEAST.length]); if (li === optIdx(opts, SELF_MOST[i % SELF_MOST.length])) li = (li + 1) % opts.length;
      await click(await q(`.mark.least[data-i="${li}"]`), sp);
      await click(await q("#next:not([disabled])"), fast ? { dur: 0.2 / FF, after: 160 / FF, snap: true } : { dur: 0.5, after: 500 });
    }
    ff(false);
    await q(".res-split, .tips", 15000); await cap(T.self3); await cp("self-result"); await wait(1800);
    await scrollTo(480, 1000); await wait(700); await scrollTo(0, 700);
    const dl = document.querySelector("#dlCard");
    if (dl) { await click(dl, { after: 600 }); await q(".cardpv"); await wait(2000); await click(await q("#cardClose"), { dur: 0.5 }); }
    await home();

    // ③ 知彼：識別他人（心態準備 → 快速判斷）
    tag("③ 知彼"); await cap(T.others1); await click(await q('.feature[data-f="others"]'), { after: 700 });
    if (await q("#mindGo", 4000).catch(() => null)) {
      await checkAll(220);
      await wait(400); await click(await q("#mindGo:not([disabled])"), { after: 600 });
      await cap(T.others2); await moveTo(await q("#goDetail"), { dur: 0.5 }); await wait(500);
      await click(await q("#goQuick"), { dur: 0.5, after: 700 });
      await click(await q(`[data-pick="${QJ_V}"]`), { dur: 0.6, after: 1300 });
      await click(await q(`[data-pick="${QJ_H}"]`), { dur: 0.6, after: 1300 });
      await q(".qr-card"); await cap(T.others3); await cp("others-result"); await wait(1200); await spoke(); await realWait(2000);   /* 旁白唸完後，C 謹慎型的結果畫面至少再停 2 秒 */
    }
    await home();

    // ④ 調適：風格應對神器
    tag("④ 調適"); await cap(T.adapt1); await click(await q('.feature[data-f="adapt"]'), { after: 700 });
    await click(await q('[data-tab="tool"]'), { after: 600 });
    await click(await q('.chip[data-w="me"][data-p="D"]'), { dur: 0.5, after: 200 });
    await click(await q('.chip[data-w="me"][data-s="I"]'), { dur: 0.45, after: 200 });
    await click(await q('.chip[data-w="other"][data-p="S"]'), { dur: 0.5, after: 200 });
    await click(await q('.chip[data-w="other"][data-s="C"]'), { dur: 0.45, after: 300 });
    await cap(T.adapt2);
    const up = document.querySelector('.chip[data-dir="up"]'); if (up) await click(up, { dur: 0.5, after: 400 });
    await click(await q("#queryBtn"), { after: 1000 });
    const duo = await q(".mk-duo, #adaptBody .card:last-child"); await scrollToEl(duo, 120); await cp("adapt-tool"); await wait(1500);
    await cap(T.adapt3); await scrollTo(scrollY + 420, 1100); await wait(1500); await scrollTo(scrollY + 380, 1000); await wait(900);
    await scrollTo(0, 700);

    // 情境挑戰（NEW）
    tag(""); await card(T.chCard, 2000); await cardOff();
    tag("NEW・情境挑戰");
    await click(await q('[data-tab="challenge"]'), { after: 700 });
    await q(".ch-hero"); await cap(T.ch1);
    const dots = [...document.querySelectorAll(".ch-prog-dot")];
    for (const d of [dots[0], dots[5], dots[10]].filter(Boolean)) { await moveTo(d, { dur: 0.45 }); await wait(250); }
    await cp("ch-menu");
    await click(await q("#chRandom"), { after: 700 });
    // 隨機挑戰：固定抽到示範用的情境（其他時候維持真正隨機）
    const pool = CH_SCENARIOS.filter(s => !(chLoad().items[s.id])), list = pool.length ? pool : CH_SCENARIOS, want = list.findIndex(s => s.id === T.chScenario);
    const rnd = Math.random; if (want >= 0) Math.random = () => (want + 0.5) / list.length;
    try { await click(await q("#chRandGo"), { after: 300 }); } finally { Math.random = rnd; }
    await q(".ch-brief"); await cap(T.ch2); await wait(1200);
    const ident = await q("#chIdent"); await scrollToEl(ident, 160, 900);
    await click(await q(`#chIdent [data-id="${CH_GUESS}"]`), { dur: 0.5, after: 500 });
    await type(await q("#chNick"), T.chNick, { per: 110, after: 300 });
    await click(await q("#chGo:not([disabled])"), { after: 200 });
    await gone("#chCurtain", 9000);
    for (let i = 0; i < CH_PICKS.length; i++) {
      await q("#chAsk .ch-opt", 20000);
      if (i === 0) await cap(T.ch3); else if (i === 2) await cap(T.ch5); else if (i === 3) await cap(T.ch6);
      await wait(700); if (i === 0) await cp("ch-round1");
      const btn = [...document.querySelectorAll("#chAsk .ch-opt")].find(b => b.textContent.includes(CH_PICKS[i])) || document.querySelector("#chAsk .ch-opt");
      await click(btn, { dur: 0.6, after: 200 });
      if (i === 0) { await q("#chLog .ch-msg.npc:not(.typing):last-child", 8000).catch(() => {}); await realWait(2200); await cap(T.ch4); }
    }
    await click(await q("#chResult", 20000), { dur: 0.6, after: 200 });
    await q(".ch-ring", 15000); await gone("#chCurtain", 6000);
    await cap(T.ch7); await cp("ch-result"); await wait(2400);
    const habit = document.querySelector(".ch-habit") || document.querySelector(".ch-tier");
    if (habit) { await glideTo(habit, innerHeight * 0.45, 1100); await cap(T.ch8); await wait(2400); }
    const rev = document.querySelector("details.ch-rev summary");
    if (rev) { await glideTo(rev, 140, 900); await cap(T.ch9); await click(rev, { dur: 0.5, after: 600 }); await glide(scrollY + 220, 900); await wait(1800); }

    // 接續後台
    tag(""); await cap(""); await card(T.toAdmin, 1400); await cp("to-admin");
    goPage("judge-admin.html");
  }
  start(run, { intro: `<p style="color:#ffd27a">全長約 4 分 30 秒（開啟 AI 旁白約 4 分 40 秒），全程自動，不會寫入正式資料</p>` });
})();
