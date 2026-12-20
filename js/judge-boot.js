/* 評審版 Demo（judge.html）前台專用：攔截網路請求
   - 不寫入資料庫：submit_result／submit_feedback／submit_challenge／submit_site_feedback 都不送出，只把這次作答的結果暫存在記憶體
   - 不需要輸入功能解鎖密碼（get_config 回傳時把 locks 清空）
   - 「看懂自己」一開始視為尚未作答（從頭示範 15 題），作答完成後顯示「剛剛作答」算出的真實結果
   - 瀏覽器儲存（情境挑戰進度、暱稱、心態準備勾選、測評姓名等）：示範開始前先備份並清空，離開這一頁時還原成原本的樣子
   其他資料（教材、題目、四型內容、144 種組合建議、情境劇本）都讀取正式網站的真實內容。
   註：window.DEMO 不設為 true，讓「識別他人」示範新的心態準備 → 快速判斷流程（課後邀請影片 demo.html 不受影響）。*/
window.DEMO = false;
(() => {
  /* ---------- 瀏覽器儲存：備份 → 清空示範會用到的項目 → 離開時還原 ---------- */
  const DEMO_KEYS = ["disc_challenge_v1", "disc_challenge_nick", "disc_mindset_ok", "disc_name"];
  let snap = null;
  try { snap = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); snap[k] = localStorage.getItem(k); } DEMO_KEYS.forEach(k => localStorage.removeItem(k)); } catch { snap = null; }
  const restore = () => { if (!snap) return; try { localStorage.clear(); Object.entries(snap).forEach(([k, v]) => localStorage.setItem(k, v)); } catch {} };
  addEventListener("pagehide", restore);

  const realFetch = window.fetch.bind(window);
  const json = v => new Response(JSON.stringify(v), { status: 200, headers: { "Content-Type": "application/json" } });
  let mine = null; // 本次示範的作答結果（只存在這個分頁的記憶體）
  window.fetch = async (url, opts) => {
    const u = String(url), body = () => { try { return JSON.parse(opts && opts.body || "{}"); } catch { return {}; } };
    if (/\/rpc\/get_config/.test(u)) { const j = await (await realFetch(url, opts)).json(); return json({ ...j, locks: {}, show_results: true }); }
    if (/\/rpc\/submit_result/.test(u)) { const b = body(); mine = { user_name: b.p_name, scores: b.p_scores, style: b.p_style, accuracy_feedback: null, hidden: false, updated_at: new Date().toISOString() }; return json(null); }
    if (/\/rpc\/submit_feedback/.test(u)) { if (mine) mine.accuracy_feedback = body().p_rating; return json(null); }
    if (/\/rpc\/(submit_challenge|submit_site_feedback)/.test(u)) return json(null);
    if (/\/rpc\/get_my_result/.test(u)) return json(mine);
    // 其他寫入（POST 到資料表或 RPC 以外的寫入）一律不送出
    if (opts && opts.method && opts.method !== "GET" && !/\/rpc\//.test(u)) return json(null);
    return realFetch(url, opts);
  };
})();
