/* 後台「看懂自己 → 題目與設定」：加問題目與傾向強度的設定（由 admin.js 的 vQuestions 呼叫；只存改過的欄位）*/
const TB_NAME = { DI: "D 和 i 接近", IS: "i 和 S 接近", SC: "S 和 C 接近", DC: "D 和 C 接近", DS: "D 和 S 接近（對角）", IC: "i 和 C 接近（對角）" };
const selfExtraHtml = X => `<div class="card" style="margin-top:16px" id="sxCard"><h2>🔎 加問與傾向強度</h2>
    <label class="switch"><input type="checkbox" id="sxTb" ${X.tbOn ? "checked" : ""}> 前兩名（或輔型的兩個候選）很接近時，自動加問 2–3 題</label>
    <p class="small muted" style="margin:6px 0 0">同一種風格先被選到 2 次就結束，所以最多 3 題。三型並重與四型均衡不加問。</p>
    <label class="f">加問時的說明文字</label><input type="text" data-sx="intro" value="${esc(X.tbIntro)}">
    ${Object.entries(X.bank).map(([k, qs]) => { const [A, B] = k.split(""); return `<details class="sx-g"><summary>${TB_NAME[k]}<span class="muted small">（3 題）</span></summary>${qs.map((q, i) => `<div class="blockedit"><b>第 ${i + 1} 題</b>
      <input type="text" data-sx="${q.id}:p" value="${esc(q.p)}" aria-label="題目" style="margin:6px 0">
      ${[[A, "a"], [B, "b"]].map(([t, f]) => `<div class="optedit"><span class="pill t-${t}" style="justify-self:start">${TLABEL[t]} ${TNAME[t]}</span><input type="text" data-sx="${q.id}:${f}" value="${esc(q[f])}" aria-label="${TLABEL[t]} 的說法"></div>`).join("")}</div>`).join("")}</details>`; }).join("")}
    <label class="switch" style="margin-top:16px"><input type="checkbox" id="sxSt" ${X.stOn ? "checked" : ""}> 結果頁顯示「傾向強度」（圓形圖下方）</label>
    ${ST_LABEL.map((n, i) => `<label class="f">${n}</label><textarea data-sx="st:${i}" style="min-height:56px">${esc(X.st[i])}</textarea>`).join("")}
    <div class="row" style="margin-top:12px"><button id="sxSave">💾 儲存加問與強度</button><button class="ghost" id="sxReset">全部還原預設</button></div></div>`;
function selfExtraBind(redraw) {
  const def = getSelfExtra({}), v = k => $(`#sxCard [data-sx="${k}"]`).value.trim();
  $("#sxSave").onclick = e => busy(e.target, async () => {
    const d = {}, q = {}, st = ST_TEXT.map((t, i) => { const x = v("st:" + i); return x && x !== t ? x : ""; });
    if (!$("#sxTb").checked) d.tbOn = false; if (!$("#sxSt").checked) d.stOn = false;
    if (v("intro") && v("intro") !== def.tbIntro) d.tbIntro = v("intro");
    Object.values(def.bank).flat().forEach(o => ["p", "a", "b"].forEach(f => { const x = v(`${o.id}:${f}`); if (x && x !== o[f]) (q[o.id] = q[o.id] || {})[f] = x; }));
    if (Object.keys(q).length) d.q = q; if (st.some(Boolean)) d.st = st;
    if (Object.keys(d).length) await A("admin_upsert_site", { p_key: "self_extra", p_data: d }); else await A("admin_delete_site", { p_key: "self_extra" });
    toast("已儲存"); redraw();
  });
  $("#sxReset").onclick = e => { if (confirm("還原加問題目與強度說明的預設內容？你改過的文字會被清除。")) busy(e.target, async () => { await A("admin_delete_site", { p_key: "self_extra" }); toast("已還原"); redraw(); }); };
}
