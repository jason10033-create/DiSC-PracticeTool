/* 網站回饋：頂部列「💬 給回饋」按鈕 → 彈窗四題（皆非必填，至少回答一題）；情境挑戰結算頁下方也有一行邀請。
   送出到 Supabase site_feedback（每個瀏覽器一筆，再送出會覆蓋），後台「使用者回饋 → 網站回饋」查看與編輯文字。
   所有文字來自 common.js 的 getSiteFb(SITE)（site_content 的 site_feedback）。
   做法：插入頂部列按鈕，並包住 app.js 的 applyHome()（載入文字後更新按鈕）與 challenge.js 的 chDebrief()，不需要修改原本的檔案。 */
(() => {
  const FB_KEY = "disc_site_fb", FB_MAX = 100;
  const T = () => getSiteFb(typeof SITE !== "undefined" ? SITE : {});
  const last = () => { try { return JSON.parse(localStorage.getItem(FB_KEY)) || {}; } catch { return {}; } };
  const keep = v => { try { localStorage.setItem(FB_KEY, JSON.stringify(v)); } catch {} };
  const nick = () => { try { return typeof chNickGet === "function" ? chNickGet() : ""; } catch { return ""; } };

  function openFeedback() {
    if (document.querySelector(".modal.sfb")) return;
    const X = T(), L = last();
    const ans = { understand: L.understand || null, helpful: L.helpful || null };
    let stars = L.stars || null;
    const scale = (k, q) => `<fieldset class="sfb-q"><legend>${esc(q)}</legend>
      <div class="sfb-opts" role="radiogroup">${[5, 4, 3, 2, 1].map((v, i) => `<button type="button" class="sfb-opt" role="radio" data-k="${k}" data-v="${v}">${esc(X.help[i])}</button>`).join("")}</div></fieldset>`;
    const m = document.createElement("div"); m.className = "modal sfb";
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "sfbTitle");
    const note = [X.intro, L.at ? X.again : ""].filter(s => s && s.trim()).map(esc).join("<br>");
    m.innerHTML = `<div class="card">
      <div class="row between" style="align-items:flex-start;flex-wrap:nowrap"><h2 id="sfbTitle" style="margin:0">${esc(X.title)}</h2><button class="ghost sm" id="sfbX" aria-label="關閉">✕</button></div>
      ${note ? `<p class="muted small" style="margin:6px 0 4px">${note}</p>` : ""}
      ${scale("understand", X.q1)}${scale("helpful", X.q2)}
      <fieldset class="sfb-q"><legend>${esc(X.q3)}</legend>
        <div class="sfb-stars" role="radiogroup">${[1, 2, 3, 4, 5].map(v => `<button type="button" role="radio" data-s="${v}" aria-label="${v} 顆星">★</button>`).join("")}<span class="small muted" id="sfbStarTxt"></span></div></fieldset>
      <fieldset class="sfb-q"><legend><label for="sfbText">${esc(X.q4)}</label></legend>
        <textarea id="sfbText" rows="3" maxlength="${FB_MAX}" placeholder="${esc(X.placeholder)}">${esc(L.comment || "")}</textarea>
        <div class="small muted" style="text-align:right"><span id="sfbCount">0</span> / ${FB_MAX}</div></fieldset>
      <p class="small" id="sfbErr" style="color:var(--danger);min-height:1.4em;margin:0"></p>
      <div class="row between"><button class="ghost" id="sfbCancel">${esc(X.cancel)}</button><button id="sfbOk">${esc(X.submit)}</button></div></div>`;
    document.body.appendChild(m);
    const ta = $("#sfbText", m), cnt = $("#sfbCount", m), ok = $("#sfbOk", m), err = $("#sfbErr", m);
    const paint = () => {
      m.querySelectorAll("[data-k]").forEach(b => { const on = +b.dataset.v === ans[b.dataset.k]; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      m.querySelectorAll("[data-s]").forEach(b => { const v = +b.dataset.s; b.classList.toggle("on", !!stars && v <= stars); b.setAttribute("aria-checked", v === stars); });
      $("#sfbStarTxt", m).textContent = stars ? X.star[stars - 1] : "";
      cnt.textContent = [...ta.value].length;
      ok.disabled = !ans.understand && !ans.helpful && !stars && !ta.value.trim();
      err.textContent = "";
    };
    m.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k, v = +b.dataset.v; ans[k] = ans[k] === v ? null : v; paint(); });
    m.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { stars = stars === +b.dataset.s ? null : +b.dataset.s; paint(); });
    ta.oninput = () => { const c = [...ta.value]; if (c.length > FB_MAX) ta.value = c.slice(0, FB_MAX).join(""); paint(); };
    const close = () => { m.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    m.onclick = e => { if (e.target === m) close(); };
    $("#sfbX", m).onclick = close; $("#sfbCancel", m).onclick = close;
    ok.onclick = async () => {
      const comment = [...ta.value.trim()].slice(0, FB_MAX).join("");
      if (!ans.understand && !ans.helpful && !stars && !comment) return;
      ok.disabled = true; ok.textContent = "…";
      try {
        await rpc("submit_site_feedback", { p_client: clientId, p_understand: ans.understand, p_helpful: ans.helpful, p_stars: stars, p_comment: comment || null, p_nick: nick() || null });
        keep({ ...ans, stars, comment, at: Date.now() });
        close(); toast(X.thanks);
      } catch (e) { err.textContent = "送出失敗，請稍後再試（" + (e.message || e) + "）"; ok.textContent = X.submit; ok.disabled = false; }
    };
    paint();
    setTimeout(() => (m.querySelector("[data-k]") || ok).focus(), 50);
  }
  window.openFeedback = openFeedback;

  /* 主要入口：頂部列（主題切換左邊）*/
  const tb = document.querySelector(".topbar-in .theme-switch");
  if (tb && !document.getElementById("sfbBtn")) {
    const b = document.createElement("button");
    b.type = "button"; b.id = "sfbBtn"; b.className = "sfb-btn";
    b.innerHTML = `<span aria-hidden="true">💬</span><span class="sfb-btn-t"></span>`;
    b.onclick = openFeedback;
    tb.parentNode.insertBefore(b, tb);
  }
  const paintBtn = () => { const b = document.getElementById("sfbBtn"); if (!b) return; const t = T().btn; b.querySelector(".sfb-btn-t").textContent = t; b.title = t; b.setAttribute("aria-label", t); };
  paintBtn();
  if (typeof applyHome === "function") { const _ah = applyHome; applyHome = function (...a) { const r = _ah.apply(this, a); paintBtn(); return r; }; }

  /* 次要入口：情境挑戰結算頁，在下方按鈕列之前加一行邀請 */
  if (typeof chDebrief === "function") {
    const orig = chDebrief;
    chDebrief = function (...a) {
      const r = orig.apply(this, a);
      const act = document.querySelector(".ch-wrap .ch-actions");
      if (act && !document.querySelector(".sfb-invite")) {
        const X = T();
        act.insertAdjacentHTML("beforebegin", `<div class="imm-card sfb-invite"><span>${esc(X.invite)}</span><button class="soft sm" type="button">${esc(X.inviteBtn)}</button></div>`);
        document.querySelector(".sfb-invite button").onclick = openFeedback;
      }
      return r;
    };
  }
})();
