/* 評審版 Demo 影片（後台段）：彙總報表 → DiSC 分布圖 → 情境挑戰紀錄 → 網站回饋 → 144 種組合建議 → AI 開發方式 → 效益 → 導入計畫 → 結尾
   要改影片上的字，只要改下面 T 這一段；兩行字幕用 \n 分開。畫面上的學員與回饋都是虛構的示範資料。*/
(() => {
  /* ================= 字幕與字卡文字 ================= */
  const T = {
    toAdmin: { kick: "講師／HR 視角", title: "管理後台", sub: "一個後台，管理全部內容與學員成果" },
    settings: "免寫程式：教材、題目、情境劇本、文字，全部在後台修改\n（以下學員與回饋皆為虛構的示範資料）",
    report1: "彙總報表：學員作答後，全班結果即時彙整\n主型分布、平均分數、準確度回饋",
    report2: "DiSC 分布圖：一眼看出團隊的風格組成\n顯示姓名與風格、調整大小、下載 PNG 放進簡報",
    chStats: "情境挑戰紀錄：誰練了幾個情境、平均成功率、星星數\n依梯次篩選、一鍵匯出 CSV",
    siteFb: "網站回饋：學員為幫助程度評分、留下建議\n回饋直接變成下一版的改善清單",
    combos: "144 種組合 × 3 種關係方向的應對建議\n講師可逐格審定與修改",
    ai: { kick: "Built with Claude Code", title: "一位 HR 講師 × AI，從零做到上線", sub: "93 次版本迭代・9 項技術整合・AI 產生劇本初稿、講師審定與修改" },
    value: { kick: "效益", title: "把無形的溝通內耗，變成有價值的對話",
      stats: [["48 人", "已實際使用\n（2026/10–11）"], ["48 次", "情境挑戰對話演練\n（上線兩週・10 位同仁）"], ["121 工作天", "預估每年減少的溝通內耗\n（推廣至 200 人 ≒ 504 天）"]],
      src: "換算依據：CPP Global Human Capital Report 每人每週 2.1 小時處理衝突" },
    plan: { kick: "導入計畫", title: "從一個工具，到全公司的共通語言",
      points: ["2026：由 DiSC 人際風格工作坊正式推出，課後持續練習", "2027：延展至新進同仁共識營、新任主管學習旅程、各 BU 團隊活動", "情境劇本可持續擴充：跨部門、客戶、1-on-1 等更多真實場景"] },
    close: { title: "讓每一次溝通，都拉近與對方的距離", sub: "DiSC 人際風格實踐平台", say: "DiSC 人際風格實踐平台，讓每一次溝通，都拉近與對方的距離", url: "jason10033-create.github.io/DiSC-PracticeTool" }
  };
  /* ================================================== */

  const { wait, cap, tag, card, cardOff, q, moveTo, click, toggle, scrollTo, scrollToEl, cp, start } = DK;
  const nav = async v => { await click(await q(`.sidenav button[data-v="${v}"]`), { dur: 0.6, after: 300 }); await q("#view .card"); await wait(600); };
  const setRange = async (el, val) => { await moveTo(el, { fx: 0.3 }); const from = +el.value; for (let k = 1; k <= 6; k++) { el.value = Math.round(from + (val - from) * k / 6); el.dispatchEvent(new Event("input", { bubbles: true })); await wait(110); } await wait(500); };

  async function run() {
    await cardOff();
    tag("管理後台（示範資料）");
    await cap(T.settings); await wait(1800);

    // 彙總報表與 DiSC 分布圖
    await nav("report"); await cap(T.report1); await cp("report"); await wait(1800);
    const sc = await q("#scatterWrap"); await scrollToEl(sc.closest(".card"), 90); await cap(T.report2); await wait(700);
    await toggle(await q("#scName"), { after: 1100 });
    await toggle(await q("#scStyle"), { after: 1200 });
    await setRange(await q("#scZoom"), 150); await wait(700);
    await scrollTo(0, 600);

    // 情境挑戰紀錄
    await nav("chStats"); await cap(T.chStats); await cp("chStats");
    const g = document.querySelector('[data-cg="demo-g1"]'); if (g) await click(g, { after: 800 });
    const csv = document.querySelector("#chCsv"); if (csv) { await moveTo(csv, { dur: 0.6 }); await wait(900); }
    await scrollTo(330, 900); await wait(1300); await scrollTo(0, 600);

    // 網站回饋
    await nav("siteFb"); await cap(T.siteFb); await cp("siteFb"); await wait(1600);
    await scrollTo(360, 1000); await wait(1800); await scrollTo(0, 600);

    // 144 種組合
    await nav("combos"); await cap(T.combos);
    const tab = document.querySelector('[data-dirtab="up"]'); if (tab) await click(tab, { after: 600 });
    const cell = await q('.matrix button[data-m="Di"][data-o="SC"]', 4000).catch(() => document.querySelector(".matrix button"));
    if (cell) await click(cell, { after: 800 });
    await scrollToEl(await q("#cbEd"), 90); await wait(2000); await scrollTo(0, 600);

    // 字卡：AI 開發方式 → 效益 → 導入計畫 → 結尾
    tag(""); await cap("");
    await card(T.ai, 2600);
    await card(T.value, 2400, { step: 1500 });
    await card(T.plan, 3000, { step: 2400 }); await cp("close");
    await card(T.close, 4200);
  }
  start(run, { coverFirst: T.toAdmin, ready: () => document.querySelector(".sidenav") && document.querySelector("#view .card") });
})();
