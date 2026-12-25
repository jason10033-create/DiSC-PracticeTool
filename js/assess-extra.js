/* 看懂自己：前兩名很接近時的「加問」＋結果頁的「傾向強度」
   後台「看懂自己 → 題目與設定」可以開關與修改文字；只存改過的欄位（site_content 的 self_extra）：
   { tbOn, tbIntro, q:{ "DI:0":{ p, a, b } }, stOn, st:["","",""] }
   加問不會多存欄位：答案放在 answers 的 "tb:DI:0"＝[選的風格, 沒選的風格]，影響後的分數直接存成該次分數 */

/* 每一組 3 題：[題目, 第一型的說法, 第二型的說法]（組別代號依圓形順序） */
const TB_BANK = {
  DI: [["專案進度落後時，你第一個想做的是…", "重新分工，訂出新的完成時間", "找大家聊聊，把士氣拉回來"],
    ["開會時，你比較受不了…", "討論很久，還沒有結論", "氣氛很悶，沒有人想說話"],
    ["事情做成了，你最開心的是…", "達成目標，可以挑戰下一個", "大家一起完成，努力有被看見"]],
  IS: [["和新團隊合作時，你通常…", "很快就和大家聊開", "先觀察一陣子，再慢慢熟起來"],
    ["同事心情不好時，你比較會…", "說點有趣的事，幫對方打起精神", "安靜陪著，聽對方把話說完"],
    ["突然多了一個活動要辦，你會…", "覺得好玩，馬上想點子", "先確認原本的工作怎麼安排"]],
  SC: [["發現同事的資料有錯，你先想到的是…", "怎麼說，對方才不會難過", "錯在哪裡，會影響哪些地方"],
    ["工作交出去之前，你最在意…", "接手的人會不會不方便", "內容是不是完全正確"],
    ["你比較喜歡的工作環境是…", "互相支援，有事一起扛", "標準清楚，可以專心做事"]],
  DC: [["資料只有七成時，你會…", "先決定，邊做邊修正", "多花一點時間，把缺的補齊"],
    ["別人反駁你的想法時，你比較會…", "當場把立場說清楚", "回去查證，再拿出依據"],
    ["你比較擔心的是…", "動作太慢，錯過機會", "太早決定，後面出錯"]],
  DS: [["分配工作有爭議時，你比較會…", "直接說出我的決定和理由", "先問大家的想法，找出都能接受的方式"],
    ["主管臨時改變方向，你的第一個反應是…", "好，那現在先做什麼？", "原本做到一半的，要怎麼辦？"],
    ["同事通常因為什麼來找你？", "需要有人拍板、推一把", "需要有人幫忙、聽他說話"]],
  IC: [["要說服別人時，你習慣先…", "說一個讓人有感覺的例子", "拿出數據和比較表"],
    ["接到新主題時，你通常會…", "先找人聊，邊聊邊想", "先自己查資料，想清楚再說"],
    ["報告前一晚，你比較可能在…", "想怎麼開場才吸引人", "檢查每一個數字和來源"]]
};
const TB_INTRO = "有兩種風格的分數很接近。再回答 2–3 題，結果會更準確。";
const ST_LABEL = ["溫和", "明顯", "很明顯"];
const ST_TEXT = [
  "點靠近圓心，代表你的風格比較溫和。你容易理解不同的人，也比較會隨情境調整。",
  "點在圓心和外圈之間，代表你有清楚的傾向，但也能依情境調整。",
  "點靠近外圈，代表你的風格很鮮明。別人容易看出來，你也可能需要更刻意地調整。"
];
function getSelfExtra(site) {
  const c = (site && site.self_extra) || {}, q = c.q || {}, bank = {};
  const txt = (v, d) => typeof v === "string" && v.trim() ? v : d;
  Object.entries(TB_BANK).forEach(([k, rows]) => bank[k] = rows.map(([p, a, b], i) => { const o = q[`${k}:${i}`] || {}; return { id: `${k}:${i}`, p: txt(o.p, p), a: txt(o.a, a), b: txt(o.b, b) }; }));
  return { tbOn: c.tbOn !== false, tbIntro: txt(c.tbIntro, TB_INTRO), bank, stOn: c.stOn !== false, st: ST_TEXT.map((d, i) => txt((c.st || [])[i], d)) };
}

/* 要不要加問？回傳要分出高下的兩型（分數高的在前），不需要則回傳 null
   ① 最高與第二高相差 ≤ 2 題（三型並重、四型均衡不加問，因為兩兩比較分不出來）
   ② 主型明確，但左右兩個相鄰風格相差 ≤ 1 題，而且都可能成為輔型 */
const TB_NEAR = { top: 2, sec: 1 };
function tiebreakPair(raw, scores, gap) {
  const pat = analyzeScores(scores), [h, l] = pat.order;
  if (pat.kind === "triple" || pat.kind === "quad") return null;
  if (raw[h] - raw[l] <= TB_NEAR.top) return [h, l];
  const [x, y] = [...ADJ[h]].sort((a, b) => raw[b] - raw[a]);
  return raw[x] - raw[y] <= TB_NEAR.sec && scores[h] - scores[x] <= gap ? [x, y] : null;
}
/* 套用加問結果：每題讓兩型的差距改變 1 題的份量（約 3.3 分）；贏的一方若剛好追平，就排在前面。
   比主型時，兩題都選同一型＝分出高下：那一型就是主型，差距至少拉開到不再算「並重」；2 比 1 則保留接近的結果 */
function tiebreakScores(raw, n, pair, wins) {
  const [h, l] = pair, d = (wins[h] - wins[l]) / 2, r = { ...raw, [h]: raw[h] + d, [l]: raw[l] - d }, s = {};
  TYPES.forEach(t => s[t] = Math.min(100, Math.max(0, Math.round((r[t] + n) / (2 * n) * 100))));
  const [w, o] = wins[h] > wins[l] ? [h, l] : [l, h];
  if (r[w] === r[o]) s[w] = Math.min(100, s[o] + 1), s[o] = Math.min(s[o], s[w] - 1);
  if (!wins[o] && TYPES.every(t => raw[t] <= raw[h])) {
    s[w] = Math.max(s[w], Math.round((raw[h] + n) / (2 * n) * 100)); s[o] = Math.min(s[o], s[w] - CLOSE_GAP.dual - 1);
  }
  return s;
}

/* 傾向強度：0 溫和、1 明顯、2 很明顯（圓形圖上的點離圓心的距離） */
const styleStrength = s => { const d = Math.hypot(s.D - s.S, s.I - s.C); return d < 25 ? 0 : d < 50 ? 1 : 2; };
function strengthHtml(scores, X) {
  if (!X.stOn) return "";
  const k = styleStrength(scores);
  return `<div class="st-box"><div class="st-h"><b>傾向強度：${ST_LABEL[k]}</b><span class="st-m" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i <= k ? "on" : ""}"></i>`).join("")}</span></div><p>${esc(X.st[k])}</p></div>`;
}

/* 加問畫面：兩個說法選一個，選了就到下一題；同一邊先拿到 2 題就結束（2–3 題）。done(pair, wins, answers) */
function tiebreakRun(pair, X, n, done, back) {
  const key = dualKey(...pair), [A, B] = key.split(""), qs = X.bank[key].map(q => ({ ...q, opts: shuffle([[A, B, q.a], [B, A, q.b]]) })), got = [];
  const wins = () => ({ [A]: got.filter(g => g[0] === A).length, [B]: got.filter(g => g[0] === B).length });
  const draw = () => {
    const i = got.length, q = qs[i];
    app.innerHTML = `<div class="imm-q"><div class="imm-top"><a class="imm-exit" href="#/" id="exit">離開</a>
        <div class="imm-pips" role="img" aria-label="加問第 ${i + 1} 題">${Array.from({ length: n }, (_, k) => `<i class="pip pc${k % 4} done"></i>`).join("")}</div>
        <span class="imm-no">加問 ${i + 1}</span></div>
      <div class="imm-card imm-qcard fresh"><p class="tbq-note">${esc(X.tbIntro)}</p><h2>${esc(q.p)}</h2>
        <p class="imm-tip">選一個比較像你的說法。兩個都像時，選比較常發生的那一個。</p>
        <div class="tbq-opts">${q.opts.map((o, k) => `<button class="tbq-opt" data-k="${k}">${esc(o[2])}</button>`).join("")}</div>
        <div class="imm-nav"><button class="ghost" id="prev">上一題</button><span></span></div></div></div>`;
    window.scrollTo({ top: 0, behavior: "instant" });
    $("#exit").onclick = e => { if (!confirm("離開後，目前的作答不會保留，確定要離開嗎？")) e.preventDefault(); };
    $("#prev").onclick = () => { if (got.length) { got.pop(); draw(); } else back(); };
    $$(".tbq-opt").forEach(b => b.onclick = () => {
      const o = q.opts[+b.dataset.k]; $$(".tbq-opt").forEach(x => x.disabled = true); b.classList.add("on");
      setTimeout(() => {
        got.push([o[0], o[1]]); const w = wins();
        if (Math.max(w[A], w[B]) >= 2 || got.length >= qs.length) done(pair, w, Object.fromEntries(got.map((g, k) => ["tb:" + qs[k].id, g]))); else draw();
      }, reduceMotion() ? 0 : 260);
    });
  };
  draw();
}
