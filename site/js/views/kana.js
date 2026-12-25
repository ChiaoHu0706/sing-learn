// View：五十音（表格、筆順面板、讀音規則、練習）
import { esc, bar, crumbs, seg, ICON } from "./ui.js";
import { boardSvg } from "./board.js";
import { strokesOf } from "../models/strokes.js";
import { SCRIPTS, GROUPS, LOOK, HANZI, RULES, lookalikes, readingOf, spell } from "../models/kana.js";
import { KANA_KINDS } from "../models/quizzes.js";
import { mora, plain } from "../models/language.js";

const TABS = [["kana", "平假名", "あ", "日文最基本的文字，一個字代表一個音。先學平假名，再學片假名。"], ["kana-kata", "片假名", "ア", "唸法和平假名一樣，用來寫外來語、外國人名和擬聲詞。"], ["kana-rules", "讀音規則", "っ", "假名連起來變成單字時，有七條規則決定怎麼唸。"], ["kana-test", "練習", "ん", "一次學一行，或是自己選範圍來考。"]];
const head = tab => { const [, name, mark, lead] = TABS.find(t => t[0] === tab); return `<section class="band lvband" style="--lv:#9fdfcd"><div class="in">${crumbs([["首頁", "#home"], ...(tab === "kana" ? [["五十音"]] : [["五十音", "#kana"], [name]])])}
  <div class="lvtop"><span class="mark" lang="ja" aria-hidden="true">${mark}</span><div><h1>五十音：${name}</h1><p>${lead}</p></div></div>
  <nav class="tabs scroll" aria-label="五十音">${TABS.map(([id, text]) => `<a href="#${id}" ${id === tab ? 'aria-current="page"' : ""}>${text}</a>`).join("")}</nav></div></section>`; };

// ── 表格 ──
/** 格子下緣的熟悉度 */
export const level = n => n < 0 ? "" : `<i style="--n:${n}" role="img" aria-label="熟悉度 ${n}，滿分 5"></i>`;
const cell = ({ w, n }) => w ? `<button class="kc" data-a="cell" data-x="${w.id}" aria-expanded="false" tabindex="-1"><b lang="ja">${w.ja}</b><small>${w.sound}</small><span class="kn">${level(n)}</span></button>` : `<span class="kc none"></span>`;
/** 一次最多複習幾個 */
export const ROUND = 50;
/** 「學 あ行」；換到另一種假名時寫清楚是哪一種 */
export const lessonName = (lesson, script) => `${lesson.script === script ? "" : SCRIPTS[lesson.script] + " "}<span lang="ja">${lesson.name}</span>`;
export const now = ({ script, stats, lesson, due }) => `<div><p class="know"><b>${stats.seen}</b>／${stats.total} 個學過，<b>${stats.solid}</b> 個記牢了</p>${bar(stats.percent, "完成度")}</div>
  <div class="row">${lesson ? `<button class="pri" data-a="lesson" data-x="${lesson.id}">學 ${lessonName(lesson, script)}</button>` : ""}${due ? `<button ${lesson ? "" : 'class="pri"'} data-a="due">複習 ${Math.min(due, ROUND)} 個${due > ROUND ? `（共 ${due} 個到期）` : ""}</button>` : ""}${lesson ? "" : `<a class="btn${due ? "" : " pri"}" href="#ja-n5">開始日檢 N5</a>`}<a class="btn" href="#song-kana">聽五十音之歌</a></div>`;
export const chart = ({ tab, groups, romaji, ...top }) => head(tab) + `<section class="band"><div class="in"><div id="kana-now" class="know-row">${now(top)}</div>
  <div class="kcols"><div id="kana-chart" class="${romaji ? "" : "mute"}"><label class="chk"><input type="checkbox" id="k-roma" ${romaji ? "checked" : ""}>顯示讀音</label><p class="note" id="k-keys">方向鍵換格子，Enter 打開</p>
  ${groups.map(g => `<h2>${GROUPS[g.id].name}</h2><p class="note">${GROUPS[g.id].note}</p><div role="group" aria-label="${GROUPS[g.id].name}" aria-describedby="k-keys">${g.rows.map(r => `<div class="krow" style="--c:${GROUPS[g.id].cols}">${r.map(cell).join("")}</div>`).join("")}</div>`).join("")}</div>
  <aside id="kana-side"></aside></div></div></section>`;

// ── 一個假名：左邊筆順板，右邊說明 ──
export const tools = ({ writing, guide }) => `<button data-a="trace">看筆順</button><button data-a="write">${writing ? "重寫" : "自己寫"}</button>${writing ? `<label class="chk"><input type="checkbox" id="k-guide" ${guide ? "checked" : ""}>顯示底字</label>` : ""}`;
const board = w => { const st = strokesOf(w.ja); if (st) return `<div class="kb">${boardSvg(w.ja, st)}<p id="k-say" role="status"></p><div class="row" id="k-tools"></div></div>`;
  const [a, b] = w.ja; return `<div class="kb"><p class="kduo" lang="ja"><span>${a}</span><small>${b}</small></p><p class="note">寫法是「${a}」加上小的「${b}」，合起來唸一拍。</p></div>`; };
/** 例子以假名為主，漢字放後面：還在學假名的人看不清楚漢字上方的小字 */
const example = (ja, ro, zh) => { const kana = readingOf(ja), word = plain(ja); return `<p class="ex" lang="ja">${esc(kana)}${kana === word ? "" : `<small>（${esc(word)}）</small>`}</p><p><span lang="en">${esc(ro || spell(ja))}</span>　${esc(zh)}</p>`; };
const facts = w => { const look = LOOK[w.script].find(([s]) => s.includes(w.ja)); return `<p class="ksound">${w.sound}</p>
  ${w.ex ? `<div class="kex"><button class="ic" data-a="sayex" data-x="${w.id}" aria-label="唸 ${esc(readingOf(w.ex))}">${ICON.say}</button><div>${example(w.ex, w.exRo, w.exZh)}</div></div>` : ""}
  ${w.other || w.from ? `<p>${[w.from && `字形來自漢字「<span lang="ja">${w.from}</span>」`, w.other && `${SCRIPTS[w.script === "h" ? "k" : "h"]}寫成 <b lang="ja">${w.other}</b>`].filter(Boolean).join("，")}。</p>` : ""}${w.note ? `<p>${esc(w.note)}</p>` : ""}
  ${look ? `<p><b>別和 <span lang="ja">${lookalikes(w).map(x => x.ja).join("、")}</span> 搞混：</b>${esc(look[1])}</p>` : ""}`; };
/** 測驗裡第一次出現時的學習卡 */
export const learnCard = w => `<div class="kcard">${board(w)}<div class="kinfo">${facts(w)}</div></div>`;
export const panel = (w, { lesson, prev, next }) => `<section class="kpanel" id="k-panel" aria-label="${w.ja}，${w.sound}"><div class="knav"><button data-a="step" data-x="${prev?.id || ""}" ${prev ? "" : "disabled"}>上一個</button><button data-a="step" data-x="${next?.id || ""}" ${next ? "" : "disabled"}>下一個</button><button class="shut" data-a="shut">收起</button></div>
  ${board(w)}<div class="kinfo">${facts(w)}
  <div class="row"><button class="pri" data-a="hear">聽發音</button>${w.other ? `<button data-a="twin">看 <span lang="ja">${w.other}</span></button>` : ""}<button data-a="lesson" data-x="${lesson.id}">學這一行</button></div></div></section>`;

// ── 讀音規則 ──
const beats = (word, i) => `<li><button class="ic" data-a="saybeat" data-x="${i}" aria-label="唸 ${word}">${ICON.say}</button><span class="beats" lang="ja">${mora(word).map(m => `<b>${m}</b>`).join("")}</span><span>${mora(word).length} 拍</span></li>`;
export const rules = () => head("kana-rules") + `<section class="band"><div class="in"><ol class="grammar">${RULES.map((r, i) => `<li><div><h2>${esc(r.t)}</h2><p>${esc(r.p)}</p></div>
  <ul>${r.beats ? r.beats.map((x, k) => beats(x, `${i},${k}`)).join("") : r.ex.map(([t, zh, ro], k) => `<li><button class="ic" data-a="sayrule" data-x="${i},${k}" aria-label="唸 ${esc(plain(t))}">${ICON.say}</button><div>${example(t, ro, zh)}</div></li>`).join("")}</ul></li>`).join("")}</ol>
  <h2 class="after">容易看錯的字</h2><div class="split">${Object.keys(LOOK).map(s => `<div><h3>${SCRIPTS[s]}</h3><ul class="looks">${LOOK[s].map(([set, text]) => `<li><p lang="ja">${[...set].map(c => `<button data-a="saykana" data-x="${s}${c}" aria-label="唸 ${c}">${c}</button>`).join("")}</p><p>${esc(text)}</p></li>`).join("")}</ul></div>`).join("")}</div>
  <h3 class="after">和漢字長得像的片假名</h3><p>前面是片假名，後面是漢字，要看前後文分辨：<span class="pairs" lang="ja">${HANZI.map(([k, h]) => `<span>${k}　${h}</span>`).join("")}</span></p>
  <p class="after"><a class="btn pri" href="#kana-test">去練習</a></p></div></section>`;

// ── 練習 ──
const option = now => ([v, t]) => `<option value="${v}" ${v === now ? "selected" : ""}>${esc(t)}</option>`;
const chooser = ({ ranges, pick, canHear }) => `<section class="band pink"><div class="in"><h2>自己選範圍</h2><div class="sheet"><div class="three">
  <label>範圍<select id="kt-range">${ranges.map(([title, items]) => `<optgroup label="${title}">${items.map(option(pick.range)).join("")}</optgroup>`).join("")}</select></label>
  <label>題型<select id="kt-kind">${Object.entries(KANA_KINDS).map(([k, t]) => k === "khear" && !canHear ? `<option value="khear" disabled>${t}（這台裝置沒有日文語音）</option>` : option(pick.kind)([k, t])).join("")}</select></label>
  <label>題數<select id="kt-count">${[["10", "10 題"], ["20", "20 題"], ["50", "50 題"]].map(option(pick.count)).join("")}</select></label></div>
  <div class="row"><button class="pri" data-a="begin">開始練習</button><span id="kt-note" role="status"></span></div></div></div></section>`;
const byRow = ({ script, lessons }) => `<section class="band"><div class="in"><div class="hd"><h2>一行一行學</h2>${seg("假名種類", Object.entries(SCRIPTS), script, "script")}</div><p class="note">先看每個假名的寫法和例字，再考讀音。每次大約 3 分鐘。</p>
  ${lessons.map(g => `<h3 class="after">${GROUPS[g.id].name}</h3><div class="tiles">${g.items.map(({ lesson: l, stats: s }) => `<button class="tile" data-a="lesson" data-x="${l.id}"><b lang="ja">${g.id === "seion" || g.id === "dakuon" ? l.name : l.words.map(w => w.ja).join(" ")}</b>${g.id === "seion" || g.id === "dakuon" ? `<span lang="ja">${l.words.map(w => w.ja).join(" ")}</span>` : ""}<span>學過 ${s.seen}／${s.total}</span>${bar(s.percent, "完成度")}</button>`).join("")}</div>`).join("")}</div></section>`;
/** 還沒學過任何假名的人，先看到「一行一行學」 */
export const test = x => head("kana-test") + (x.fresh ? byRow(x) + chooser(x) : chooser(x) + byRow(x));
