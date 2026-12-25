/* 教材「插圖卡片」的內建插圖庫（SVG 場景＋四隻吉祥物）。
   自帶底色，深色／淺色模式都清楚；動態效果寫在 css/teach-blocks.css（系統設定「減少動態」時自動停用）。
   新增插圖：在 TEACH_ART 加一筆 { name, svg:()=>"<svg…>" }，後台「插圖卡片」的插圖清單就會自動出現。 */
const TA_INK = "#2a2347";
const TA_RATIO = { D: 388 / 522, I: 419 / 527, S: 372 / 483, C: 323 / 512 };
/* 吉祥物：x＝水平中心、y＝腳底、h＝高度；flip＝左右鏡射 */
function taBird(t, x, y, h, { flip = false, cls = "", shadow = true, op = 1 } = {}) {
  const w = h * TA_RATIO[t];
  return `${shadow ? `<ellipse cx="${x}" cy="${y}" rx="${w * .42}" ry="${h * .055}" fill="${TA_INK}" opacity=".16"/>` : ""}<g class="${cls}"${op < 1 ? ` opacity="${op}"` : ""}><image href="assets/mascot/${t}.webp" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" transform="translate(${x} ${y})${flip ? " scale(-1 1)" : ""}"/></g>`;
}
const taSvg = (label, inner) => `<svg class="ta" viewBox="0 0 720 340" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="'Noto Sans TC','Microsoft JhengHei',sans-serif">${inner}</svg>`;
const taStroke = (w = 4) => `stroke="${TA_INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

const TEACH_ART = {
  /* ① 不貼標籤：四隻吉祥物身上的刻板標籤被撕下，一張張飛進回收桶 */
  labels: {
    name: "撕掉標籤",
    svg() {
      const tag = (x, y, r, txt, c, cls) => {
        const w = 30 + [...txt].length * 23;
        return `<g transform="translate(${x} ${y}) rotate(${r})"><g class="ta-float ${cls}"><path d="M${-w / 2 + 12} -20H${w / 2 - 12}L${w / 2} -8V20H${-w / 2}V-8Z" fill="#fffdf5" ${taStroke(3.5)}/><path d="M${w / 2 - 12} -20L${w / 2 - 12} -8H${w / 2}Z" fill="${c}" ${taStroke(3)}/><text y="8" x="-3" text-anchor="middle" font-size="22" font-weight="800" fill="${TA_INK}">${txt}</text><path d="M${-w / 2 + 6} 3H${w / 2 - 10}" stroke="#e0463d" stroke-width="4.5" stroke-linecap="round" opacity=".85"/></g></g>`;
      };
      return taSvg("四隻吉祥物把身上的刻板標籤撕下來，丟進回收桶", `
        <rect width="720" height="340" fill="#ffe3c7"/>
        <circle cx="250" cy="176" r="190" fill="#fff1de"/><circle cx="250" cy="176" r="136" fill="#fff8ec"/>
        <path d="M0 292Q180 276 360 288T720 284V340H0Z" fill="#f5b987"/><path d="M0 306Q200 292 380 302T720 298V340H0Z" fill="#eda56c"/>
        <g fill="#fff" opacity=".9"><circle cx="40" cy="56" r="5"/><circle cx="478" cy="40" r="4"/><circle cx="690" cy="120" r="5"/><path d="M536 128l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M74 118l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>
        <g fill="none" stroke="#c77b3f" stroke-width="3.5" stroke-dasharray="3 11" stroke-linecap="round" opacity=".75">
          <path d="M92 108Q330 -52 622 168"/><path d="M344 96Q500 40 618 170"/></g>
        ${taBird("D", 92, 306, 168)}${taBird("I", 208, 312, 164, { cls: "ta-hop" })}${taBird("S", 318, 306, 148)}${taBird("C", 420, 312, 158)}
        <!-- 撕下標籤後留在胸口的四角星光 -->
        <g fill="#fff" ${taStroke(2.5)}><path class="ta-twinkle" d="M26 218l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path class="ta-twinkle d2" d="M500 236l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/></g>
        <!-- 回收桶 -->
        <ellipse cx="620" cy="306" rx="66" ry="11" fill="${TA_INK}" opacity=".18"/>
        <path d="M568 196H672L660 300Q659 308 650 308H590Q581 308 580 300Z" fill="#6f86c9" ${taStroke(4.5)}/>
        <path d="M596 220L602 288M620 220V288M644 220L638 288" fill="none" stroke="#4e63a3" stroke-width="5" stroke-linecap="round"/>
        <g transform="translate(588 178) rotate(-16)"><rect x="-26" y="-17" width="52" height="30" rx="3" fill="#fffdf5" ${taStroke(3)}/><path d="M-16 -3H14" stroke="${TA_INK}" stroke-width="3" opacity=".45"/></g>
        <g transform="translate(646 180) rotate(19)"><rect x="-26" y="-17" width="52" height="30" rx="3" fill="#ffe9ad" ${taStroke(3)}/><path d="M-16 -3H14" stroke="${TA_INK}" stroke-width="3" opacity=".45"/></g>
        <path d="M560 190H680V206H560Z" fill="#8ea3e0" ${taStroke(4.5)}/>
        ${tag(96, 92, -12, "強勢", "#ef6a61", "")}${tag(214, 52, 6, "愛現", "#f5bb5c", "d2")}${tag(344, 82, -7, "沒主見", "#5bc07b", "d3")}${tag(484, 84, 12, "龜毛", "#6a9fe6", "d4")}`);
    }
  },
  /* ② 是傾向，不是限制：地上的 DiSC 圓盤，鴿子的「家」在 S，但能走到其他三區 */
  stretch: {
    name: "走出舒適圈",
    svg() {
      const cx = 360, cy = 212, rx = 316, ry = 104;
      const sector = (x1, y1, x2, y2, f) => `<path d="M${cx} ${cy}L${x1} ${y1}A${rx} ${ry} 0 0 1 ${x2} ${y2}Z" fill="${f}"/>`;
      const step = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(1 .7)"><ellipse cx="-6" cy="0" rx="4.5" ry="8"/><ellipse cx="7" cy="-9" rx="4.5" ry="8"/></g>`;
      return taSvg("鴿子的家在 S 區，但牠也能走到 D、i、C 的區域，展現不同的做法", `
        <rect width="720" height="340" fill="#cfe9e4"/><path d="M0 0H720V150Q540 118 360 138T0 128Z" fill="#e4f5f0"/>
        <g fill="#fff"><path d="M70 66q8-20 28-14q10-18 30-6q20-2 18 18q0 8-10 8H78q-12 0-8-6z"/><path d="M566 48q8-18 26-12q10-16 28-6q18-2 16 16q0 8-10 8H574q-12 0-8-6z"/></g>
        <ellipse cx="${cx}" cy="${cy + 16}" rx="${rx}" ry="${ry}" fill="${TA_INK}" opacity=".55"/>
        ${sector(cx - rx, cy, cx, cy - ry, "#ee7a72")}${sector(cx, cy - ry, cx + rx, cy, "#f8c566")}${sector(cx + rx, cy, cx, cy + ry, "#66c487")}${sector(cx, cy + ry, cx - rx, cy, "#6f9fe8")}
        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" ${taStroke(5)}/><path d="M${cx - rx} ${cy}H${cx + rx}M${cx} ${cy - ry}V${cy + ry}" ${taStroke(3.5)}/>
        <g font-size="34" font-weight="900" fill="#fff" stroke="${TA_INK}" stroke-width="6" paint-order="stroke" stroke-linejoin="round" text-anchor="middle"><text x="98" y="202">D</text><text x="630" y="202">i</text><text x="624" y="252">S</text><text x="98" y="252">C</text></g>
        <!-- 家：S 區的亮圈 -->
        <ellipse cx="452" cy="272" rx="74" ry="24" fill="#fff" opacity=".55"/><ellipse class="ta-pulse" cx="452" cy="272" rx="74" ry="24" fill="none" stroke="#fff" stroke-width="4"/>
        <g fill="${TA_INK}" opacity=".55">${step(384, 236, -62)}${step(338, 212, -58)}${step(292, 194, -66)}${step(516, 232, 40)}${step(548, 214, 44)}${step(368, 284, -92)}${step(330, 288, -92)}</g>
        <!-- 走到其他區域的樣子（半透明） -->
        <g class="ta-ghost" transform="translate(-52 2)">${taBird("S", 246, 196, 112, { flip: true, op: .66 })}
          <path d="M288 196V104" ${taStroke(4.5)}/><path d="M290 106q18-10 34 0t34 0V138q-18 10-34 0t-34 0Z" fill="#e0463d" ${taStroke(3.5)}/></g>
        <g class="ta-ghost d2" transform="translate(106 6)">${taBird("S", 478, 192, 112, { op: .66 })}
          <g transform="translate(424 126)"><path d="M10 -5L-20 -20V24L10 9Z" fill="#fff" ${taStroke(3.5)}/><rect x="9" y="-8" width="14" height="19" rx="4" fill="#f2a93b" ${taStroke(3.5)}/><path d="M-32 -12L-42 -18M-34 2H-46M-32 16L-42 22" ${taStroke(3.5)}/></g></g>
        <g class="ta-ghost d3" transform="translate(26 -2)">${taBird("S", 238, 300, 116, { flip: true, op: .66 })}
          <circle cx="296" cy="226" r="19" fill="#dff0ff" ${taStroke(4.5)}/><path d="M309 240L324 257" ${taStroke(7)}/></g>
        <!-- 本尊 -->
        ${taBird("S", 452, 280, 160, { cls: "ta-hop" })}
        <g transform="translate(336 52)"><path d="M50 34L76 66L74 34" fill="#fff" ${taStroke(3.5)}/><rect x="-44" y="-26" width="150" height="62" rx="18" fill="#fff" ${taStroke(3.5)}/><path d="M53 33H71" stroke="#fff" stroke-width="8"/><text x="31" y="0" text-anchor="middle" font-size="18" font-weight="800" fill="${TA_INK}">這裡最自在，</text><text x="31" y="24" text-anchor="middle" font-size="18" font-weight="800" fill="#2c8b4b">那裡也去得了！</text></g>`);
    }
  },
  /* ③ 重點在調適：主動多走一步，用「放慢、傾聽、先問」一塊塊鋪出橋 */
  bridge: {
    name: "搭一座橋",
    svg() {
      const plank = (x, y, r, txt, cls = "") => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="${cls}"><rect x="-41" y="-15" width="82" height="30" rx="6" fill="#d99a5b" ${taStroke(4)}/><path d="M-32 -7H-14M12 9H32" stroke="#a8692f" stroke-width="3" stroke-linecap="round"/><text y="7" text-anchor="middle" font-size="19" font-weight="800" fill="#3b2210">${txt}</text></g></g>`;
      return taSvg("老鷹主動往前走一步，用放慢、傾聽、先問鋪成一座橋，走向對岸的鴿子", `
        <rect width="720" height="340" fill="#bfe0ff"/><rect y="140" width="720" height="200" fill="#d9ecff"/>
        <circle cx="612" cy="62" r="34" fill="#ffe08a"/><circle cx="612" cy="62" r="48" fill="#ffe08a" opacity=".35"/>
        <path d="M150 214L248 104L316 178L388 88L486 194L560 138L640 220V260H150Z" fill="#a9cdef"/><path d="M362 121L388 88L417 120L402 114L389 126L376 113Z" fill="#fff"/><path d="M222 133L248 104L274 132L260 127L248 137L236 126Z" fill="#fff"/>
        <g fill="#fff"><path d="M120 58q8-18 26-12q10-16 28-6q18-2 16 16q0 8-10 8H128q-12 0-8-6z"/><path d="M438 44q6-14 20-10q8-12 22-4q14-2 12 12q0 6-8 6H444q-9 0-6-4z"/></g>
        <path d="M196 262H536V340H196Z" fill="#5fb0dc"/><g fill="none" stroke="#dff3ff" stroke-width="5" stroke-linecap="round" class="ta-wave"><path d="M232 296q12-9 24 0t24 0"/><path d="M372 316q12-9 24 0t24 0"/><path d="M452 288q12-9 24 0t24 0"/><path d="M308 322q10-8 20 0"/></g>
        <!-- 兩岸 -->
        <path d="M0 220H212Q226 220 224 236L206 340H0Z" fill="#a9744a" ${taStroke(4.5)}/><path d="M0 206H216Q230 208 228 222T206 234Q196 246 184 234T156 236Q142 250 128 236T96 236Q82 248 68 236T36 236Q18 248 0 236Z" fill="#ef8f7a" ${taStroke(4.5)}/>
        <path d="M720 220H512Q498 220 500 236L518 340H720Z" fill="#a9744a" ${taStroke(4.5)}/><path d="M720 206H508Q494 208 496 222T518 234Q528 246 540 234T568 236Q582 250 596 236T628 236Q642 248 656 236T688 236Q704 248 720 236Z" fill="#74cf93" ${taStroke(4.5)}/>
        <!-- 橋 -->
        <path d="M216 212Q360 262 508 212" fill="none" stroke="#7b4a22" stroke-width="7" stroke-linecap="round"/>
        ${plank(262, 226, 9, "放慢")}${plank(348, 235, 1, "傾聽")}${plank(434, 208, -16, "先問", "ta-drop")}
        <path d="M414 256L436 250" stroke="#7b4a22" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>
        <!-- 腳步 -->
        <g fill="${TA_INK}" opacity=".45"><ellipse cx="66" cy="221" rx="9" ry="4.5"/><ellipse cx="96" cy="215" rx="9" ry="4.5"/><ellipse cx="128" cy="221" rx="9" ry="4.5"/><ellipse cx="160" cy="215" rx="9" ry="4.5"/></g>
        ${taBird("D", 202, 216, 170, { shadow: false, cls: "ta-lean" })}
        ${taBird("S", 582, 218, 152, { flip: true })}
        <path class="ta-beat" d="M452 118c-9-14-31-8-29 9c2 13 17 21 29 31c12-10 27-18 29-31c2-17-20-23-29-9z" fill="#ff6f7d" ${taStroke(4)}/>
        <g transform="translate(78 70)"><path d="M46 22L74 40L54 6" fill="#fff" ${taStroke(3.5)}/><rect x="-66" y="-32" width="124" height="58" rx="18" fill="#fff" ${taStroke(3.5)}/><path d="M52 8L46 20" stroke="#fff" stroke-width="8"/><text x="-4" y="-6" text-anchor="middle" font-size="18" font-weight="800" fill="${TA_INK}">我先多走</text><text x="-4" y="17" text-anchor="middle" font-size="18" font-weight="800" fill="#c9382f">一步！</text></g>`);
    }
  },
  /* ④ 工具而非真理：工具牆上，DiSC 只是其中一件好用的工具 */
  toolbox: {
    name: "工具牆",
    svg() {
      const holes = Array.from({ length: 5 }, (_, r) => Array.from({ length: 15 }, (_, c) => `<circle cx="${142 + c * 31}" cy="${46 + r * 34}" r="3"/>`).join("")).join("");
      const tagT = (x, y, txt, hl) => { const w = 22 + [...txt].reduce((a, ch) => a + (/[\x00-\x7f]/.test(ch) ? 11 : 18), 0); return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="8" fill="${hl ? "#5b4bdb" : "#fffdf5"}" ${taStroke(3)}/><text y="6.5" text-anchor="middle" font-size="17" font-weight="800" fill="${hl ? "#fff" : TA_INK}">${txt}</text></g>`; };
      const peg = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#c9cfe0" ${taStroke(3)}/>`;
      return taSvg("工具牆上掛著傾聽、回饋、DiSC、提問、同理等工具，DiSC 只是其中一件", `
        <rect width="720" height="340" fill="#d8d2f5"/>
        <rect x="118" y="20" width="484" height="196" rx="16" fill="#f0d9b5" ${taStroke(5)}/><g fill="#d1b185">${holes}</g>
        <!-- 傾聽：耳機 -->
        <g class="ta-sway">${peg(178, 50)}<path d="M146 106V94Q146 58 178 58T210 94V106" fill="none" ${taStroke(13)}/><path d="M146 106V94Q146 58 178 58T210 94V106" fill="none" stroke="#f58f7c" stroke-width="6"/><rect x="133" y="98" width="24" height="38" rx="10" fill="#ef6a61" ${taStroke(4)}/><rect x="199" y="98" width="24" height="38" rx="10" fill="#ef6a61" ${taStroke(4)}/></g>${tagT(178, 166, "傾聽")}
        <!-- 回饋：對話鐵鎚 -->
        <g class="ta-sway d2">${peg(268, 50)}<rect x="262" y="82" width="13" height="62" rx="6" fill="#d99a5b" ${taStroke(4)}/><path d="M243 60H293Q302 60 302 70V88Q302 98 293 98H264L250 112V98H243Q234 98 234 88V70Q234 60 243 60Z" fill="#fff" ${taStroke(4)}/><g fill="#5b4bdb"><circle cx="252" cy="79" r="4.5"/><circle cx="268" cy="79" r="4.5"/><circle cx="284" cy="79" r="4.5"/></g></g>${tagT(268, 166, "回饋")}
        <!-- DiSC 圓盤 -->
        <circle class="ta-pulse" cx="360" cy="98" r="54" fill="none" stroke="#5b4bdb" stroke-width="4" opacity=".6"/>
        <g transform="translate(360 98)"><circle r="44" fill="#fff" ${taStroke(5)}/><path d="M0 0V-38A38 38 0 0 0 -38 0Z" fill="#e0463d"/><path d="M0 0H38A38 38 0 0 0 0 -38Z" fill="#f2a93b"/><path d="M0 0V38A38 38 0 0 0 38 0Z" fill="#3da35d"/><path d="M0 0H-38A38 38 0 0 0 0 38Z" fill="#3f7fd1"/><path d="M-38 0H38M0 -38V38" stroke="#fff" stroke-width="3"/><g font-size="19" font-weight="900" fill="#fff" text-anchor="middle"><text x="-17" y="-9">D</text><text x="17" y="-9">i</text><text x="17" y="23">S</text><text x="-17" y="23">C</text></g><g class="ta-needle"><path d="M0 -30L7 0L0 30L-7 0Z" fill="#fff" ${taStroke(3)}/><path d="M0 -30L7 0H-7Z" fill="${TA_INK}"/></g></g>${tagT(360, 172, "DiSC", true)}
        <!-- 提問：問號扳手 -->
        <g class="ta-sway d3">${peg(452, 50)}<path d="M430 82Q430 58 452 58T474 82Q474 96 462 102T452 118" fill="none" ${taStroke(19)}/><path d="M430 82Q430 58 452 58T474 82Q474 96 462 102T452 118" fill="none" stroke="#f5bb5c" stroke-width="11" stroke-linecap="round"/><circle cx="452" cy="138" r="8" fill="#f5bb5c" ${taStroke(4)}/></g>${tagT(452, 172, "提問")}
        <!-- 同理：愛心扳手 -->
        <g class="ta-sway d4">${peg(542, 50)}<rect x="535" y="98" width="14" height="46" rx="6" fill="#9aa5c4" ${taStroke(4)}/><path d="M542 72c-9-15-35-9-33 11c2 14 20 24 33 34c13-10 31-20 33-34c2-20-24-26-33-11z" fill="#ff7f8c" ${taStroke(4)}/></g>${tagT(542, 166, "同理")}
        <!-- 工作桌 -->
        <rect x="0" y="282" width="720" height="58" fill="#8d6a4a"/><rect x="0" y="274" width="720" height="20" fill="#b88a5e" ${taStroke(4.5)}/>
        <g fill="none" stroke="#a2764c" stroke-width="3" stroke-linecap="round"><path d="M40 284H112M210 286H280M420 284H470M600 286H680"/></g>
        ${taBird("I", 76, 280, 166, { cls: "ta-hop" })}${taBird("C", 648, 280, 166, { flip: true })}
        <!-- 桌上的工具箱：還有空位 -->
        <g transform="translate(360 276)"><path d="M-38 -48V-64Q-38 -76 -26 -76H26Q38 -76 38 -64V-48" fill="none" ${taStroke(12)}/><path d="M-38 -48V-64Q-38 -76 -26 -76H26Q38 -76 38 -64V-48" fill="none" stroke="#f5bb5c" stroke-width="5"/><rect x="-92" y="-50" width="184" height="50" rx="9" fill="#5b4bdb" ${taStroke(4.5)}/><path d="M-92 -30H92" stroke="${TA_INK}" stroke-width="3.5"/><rect x="-15" y="-39" width="30" height="19" rx="4" fill="#f5bb5c" ${taStroke(3.5)}/><text y="-7" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">靈活組合運用</text></g>`);
    }
  }
};
