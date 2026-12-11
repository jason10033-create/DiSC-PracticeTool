/* 後台「使用者回饋 → 網站回饋」：列出前台「💬 給回饋」的四題回答、統計與 CSV，並可編輯回饋彈窗與入口的所有文字。
   做法：在 admin.js 的 NAV 加一項，並包住 render()，不需要修改原本的檔案。文字欄位定義在 common.js 的 SFB_DEF／SFB_FIELDS。 */
(() => {
  let fbGroup = "all";
  NAV.push(["_", "使用者回饋"], ["siteFb", "網站回饋"]);

  async function vSiteFb() {
    const [all, groups, txtRows] = await Promise.all([A("admin_list_site_feedback"), A("admin_list_groups"), select("site_content", "key=eq.site_feedback&select=key,data")]);
    const X = getSiteFb(Object.fromEntries(txtRows.map(r => [r.key, r.data]))), custom = txtRows.length > 0;
    const helpTxt = v => X.help[5 - v];
    const qShort = q => q.replace(/^\s*\d+\s*[.、．]\s*/, "");
    if (!["all", "none", "anon"].includes(fbGroup) && !groups.some(g => g.id === fbGroup)) fbGroup = "all";
    const inGroup = (r, id) => id === "all" ? true : id === "anon" ? !r.user_name : id === "none" ? (r.user_name && !r.group_id) : r.group_id === id;
    const rows = all.filter(r => inGroup(r, fbGroup)), count = id => all.filter(r => inGroup(r, id)).length;
    const gname = id => (groups.find(g => g.id === id) || {}).name || "";
    const n = rows.length;
    const answered = k => rows.filter(r => r[k]).length;
    const goodPct = k => { const a = answered(k); return a ? Math.round(rows.filter(r => r[k] >= 4).length / a * 100) + "%" : "—"; };
    const avgStars = answered("stars") ? (rows.reduce((a, r) => a + (r.stars || 0), 0) / answered("stars")).toFixed(1) : "—";
    const nCom = rows.filter(r => r.comment).length;
    const dist = (k, lab) => { const tot = answered(k); return [5, 4, 3, 2, 1].map(v => { const c = rows.filter(r => r[k] === v).length, p = tot ? Math.round(c / tot * 100) : 0;
      return `<div class="row" style="gap:8px;align-items:center;margin:4px 0;flex-wrap:nowrap"><span class="small" style="width:84px;flex:none">${esc(lab(v))}</span>
        <span style="flex:1;height:10px;background:var(--surface2);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${p}%;background:var(--brand)"></i></span>
        <span class="small muted" style="width:72px;text-align:right;flex:none">${c} 人・${p}%</span></div>`; }).join("") + `<p class="small muted" style="margin:6px 0 0">${tot} 人作答</p>`; };
    const nameOf = r => r.user_name ? `<b>${esc(r.user_name)}</b>`
      : r.nickname ? `<b>${esc(r.nickname)}</b> <span class="small muted" title="情境挑戰暱稱；這位學員尚未在同一個瀏覽器做測評">（暱稱・未做測評）</span>`
      : `<span class="muted">匿名</span> <span class="small muted" title="${esc(r.client_id)}">#${esc(r.client_id.slice(0, 6))}</span>`;
    const plainName = r => r.user_name || (r.nickname ? `${r.nickname}（暱稱・未做測評）` : "匿名#" + r.client_id.slice(0, 6));
    const none = `<span class="muted small">未填</span>`;
    const stars = v => v ? "★".repeat(v) + `<span class="muted">${"★".repeat(5 - v)}</span>` : none;
    const filters = [["all", "全部"], ...groups.map(g => [g.id, g.name]), ["none", "未分組"], ["anon", "未做測評"]];
    const field = ([k, label, rows]) => `<label class="f">${esc(label)}</label>${rows ? `<textarea data-fx="${k}" style="min-height:${rows * 30}px">${esc(X[k])}</textarea>` : `<input type="text" data-fx="${k}" value="${esc(X[k])}">`}`;
    $("#view").innerHTML = `<div class="card"><h2>💬 網站回饋</h2>
      <p class="muted">前台右上角「${esc(X.btn)}」與情境挑戰結算頁的回饋。四題皆非必填；同一個瀏覽器再次送出會覆蓋上一次的回饋。姓名以測評姓名為主，沒做測評時顯示情境挑戰暱稱，兩者都沒有則顯示「匿名」。</p>
      <div class="row" style="gap:8px">${filters.map(([id, name]) => `<button class="${fbGroup === id ? "" : "ghost"} sm" data-fg="${esc(id)}">${esc(name)}（${count(id)}）</button>`).join("")}</div></div>
    <div class="grid c4" style="margin-top:16px"><div class="card stat">回饋人數<b>${n}</b><small class="muted" style="font-size:12px">文字回饋 ${nCom} 則</small></div>
      <div class="card stat">看懂自己與識別他人<b>${goodPct("understand")}</b><small class="muted" style="font-size:12px">覺得有幫助（前兩項）</small></div>
      <div class="card stat">彈性調適溝通<b>${goodPct("helpful")}</b><small class="muted" style="font-size:12px">覺得有幫助（前兩項）</small></div>
      <div class="card stat">平均星等<b>${avgStars}<small style="font-size:14px"> / 5</small></b><small class="muted" style="font-size:12px">${answered("stars")} 人作答</small></div></div>
    <div class="grid c3" style="margin-top:16px">
      <div class="card"><h3 style="margin-top:0">${esc(X.q1)}</h3>${dist("understand", helpTxt)}</div>
      <div class="card"><h3 style="margin-top:0">${esc(X.q2)}</h3>${dist("helpful", helpTxt)}</div>
      <div class="card"><h3 style="margin-top:0">${esc(X.q3)}</h3>${dist("stars", v => v + " 顆星")}</div></div>
    <div class="card" style="margin-top:16px"><div class="row between"><h2>回饋明細（${n}）</h2><button class="soft" id="fbCsv" ${n ? "" : "disabled"}>⬇ 匯出 CSV</button></div>
      <div class="scroll-x"><table class="tbl"><thead><tr><th>姓名</th><th>群組</th><th title="${esc(X.q1)}">看懂自己與識別他人</th><th title="${esc(X.q2)}">彈性調適溝通</th><th>評價</th><th>建議或回饋</th><th>送出時間</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${nameOf(r)}</td>
        <td style="white-space:nowrap">${r.group_id ? `<span class="pill" style="background:var(--brand)">${esc(gname(r.group_id))}</span>` : `<span class="muted small">${r.user_name ? "未分組" : "-"}</span>`}</td>
        <td style="white-space:nowrap">${r.understand ? esc(helpTxt(r.understand)) : none}</td>
        <td style="white-space:nowrap">${r.helpful ? esc(helpTxt(r.helpful)) : none}</td>
        <td style="white-space:nowrap;color:#f5b301">${stars(r.stars)}</td>
        <td style="min-width:200px">${r.comment ? esc(r.comment) : none}</td>
        <td class="small">${new Date(r.updated_at).toLocaleString("zh-TW")}</td>
        <td><button class="danger sm" data-fbdel="${esc(r.client_id)}">刪除</button></td></tr>`).join("") || `<tr><td colspan="8" class="muted">這個範圍目前沒有回饋</td></tr>`}</tbody></table></div></div>
    <div class="card" style="margin-top:16px" id="fbText"><div class="row between"><h2>✏️ 回饋文字設定${custom ? ` <span class="pill" style="background:var(--brand)">已自訂</span>` : ` <span class="small muted">（預設）</span>`}</h2>
        <a class="btn ghost sm" href="index.html" target="_blank" rel="noopener">開啟前台預覽 ↗</a></div>
      <p class="muted">回饋彈窗與兩個入口的所有文字。標題、題目與按鈕清空＝使用預設文字。</p>
      ${SFB_FIELDS.map(([g, fs]) => `<h3 style="margin-top:18px">${esc(g)}</h3>${fs.map(field).join("")}`).join("")}
      <h3 style="margin-top:18px">選項文字</h3>
      <div class="grid c2"><div><label class="f">第 1、2 題的五個選項（由高到低）</label>${X.help.map((t, i) => `<input type="text" data-fh="${i}" value="${esc(t)}" style="margin-bottom:6px" aria-label="幫助程度選項 ${i + 1}">`).join("")}</div>
        <div><label class="f">第 3 題選星後顯示的文字（1～5 顆星）</label>${X.star.map((t, i) => `<input type="text" data-fs="${i}" value="${esc(t)}" style="margin-bottom:6px" aria-label="${i + 1} 顆星的文字">`).join("")}</div></div>
      <div class="row" style="margin-top:16px"><button id="fbSave">💾 儲存回饋文字</button><button class="ghost" id="fbReset" ${custom ? "" : "disabled"}>還原預設</button></div></div>`;
    $$("[data-fg]").forEach(b => b.onclick = () => { fbGroup = b.dataset.fg; vSiteFb(); });
    $$("[data-fbdel]").forEach(b => b.onclick = () => { const r = rows.find(x => x.client_id === b.dataset.fbdel);
      if (confirm(`確定刪除「${plainName(r)}」的網站回饋？此動作無法復原。`)) busy(b, async () => { await A("admin_delete_site_feedback", { p_client: r.client_id }); toast("已刪除"); vSiteFb(); }); });
    $("#fbCsv").onclick = () => {
      const head = ["姓名", "群組", qShort(X.q1), qShort(X.q2), qShort(X.q3) + "(星)", qShort(X.q4), "送出時間"];
      const body = rows.map(r => [plainName(r), gname(r.group_id), r.understand ? helpTxt(r.understand) : "", r.helpful ? helpTxt(r.helpful) : "", r.stars || "", r.comment || "", new Date(r.updated_at).toLocaleString("zh-TW")]);
      const csv = [head, ...body].map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = "disc_site_feedback.csv"; a.click();
    };
    $("#fbSave").onclick = e => busy(e.target, async () => {
      const data = { help: [], star: [] };
      $$("[data-fx]").forEach(i => data[i.dataset.fx] = i.value.trim());
      $$("[data-fh]").forEach(i => data.help[+i.dataset.fh] = i.value.trim());
      $$("[data-fs]").forEach(i => data.star[+i.dataset.fs] = i.value.trim());
      await A("admin_upsert_site", { p_key: "site_feedback", p_data: data }); toast("已儲存"); vSiteFb();
    });
    $("#fbReset").onclick = e => { if (confirm("還原為預設的回饋文字？")) busy(e.target, async () => { await A("admin_delete_site", { p_key: "site_feedback" }); toast("已還原"); vSiteFb(); }); };
  }

  const origRender = render;
  render = async function () {
    if (view !== "siteFb") return origRender();
    const v = $("#view"); v.innerHTML = `<p class="muted">載入中…</p>`;
    try { await vSiteFb(); }
    catch (e) { if (/unauthorized|28000/.test(e.message)) { store.del("admin_pw"); loginView("登入已失效，請重新登入"); } else v.innerHTML = `<div class="card"><h2>載入失敗</h2><p class="muted">${esc(e.message)}</p></div>`; }
  };
})();
