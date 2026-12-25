// View：測驗設定、作答、成績
import { esc, ruby, ICON, wordRow, sentence, badge, crumbs } from "./ui.js";
import { LANG_NAME, reading, plain, hasKanji } from "../models/language.js";
import { levelHead } from "./levels.js";
import { learnCard } from "./kana.js";
import { SCRIPTS } from "../models/kana.js";
import { KINDS, wordOf } from "../models/quizzes.js";

const option = (now) => ([v, t]) => `<option value="${esc(v)}" ${v === now ? "selected" : ""}>${esc(t)}</option>`;
export const setup = ({ lang, ranges, setup: s, levels, due, canHear }) => `<section class="band pink"><div class="in"><h1>測驗</h1>
  <div class="sheet"><h2>${LANG_NAME[lang]}單字測驗</h2><div class="three"><label>範圍<select id="qz-range" data-c="setup">${ranges.map(([title, items]) => `<optgroup label="${esc(title)}">${items.map(option(s.range)).join("")}</optgroup>`).join("")}</select></label>
  <label>題型<select id="qz-kind" data-c="setup">${Object.entries(KINDS).map(([k, t]) => k === "hear" && !canHear ? `<option value="hear" disabled>${t}（這台裝置沒有${LANG_NAME[lang]}語音）</option>` : option(s.kind)([k, t])).join("")}</select></label><label>題數<select id="qz-count" data-c="setup">${[["10", "10 題"], ["20", "20 題"], ["40", "40 題"]].map(option(String(s.count))).join("")}</select></label></div>
  <div class="row"><button class="pri" data-a="begin">開始測驗</button><span id="qz-note" role="status">${due ? `今天有 ${due} 個字該複習` : ""}</span></div></div></div></section>
  <section class="band"><div class="in"><h2>等級小測驗</h2><p class="note">每一級 12 題，單字和文法各半，每題都有解說。</p><div class="tiles">${levels.map(({ level: l, best }) => `<a class="tile" href="#${l.id}-test" style="--lv:${l.color}"><b>${esc(l.name)}</b><span>${l.range || esc(l.step)}</span><span>${best < 0 ? "還沒考過" : `最高 ${best} 分`}</span></a>`).join("")}</div>
  <h2>不知道自己在哪一級</h2><p>程度檢測從最簡單的一級開始，同一級錯兩題就停，最多 15 題。</p><p><a class="btn pri" href="#placement">開始程度檢測</a></p></div></section>`;

export const intro = ({ title, crumb, text, buttons }) => `<section class="band pink"><div class="in">${crumbs(crumb)}<div class="sheet start"><h1>${esc(title)}</h1>${text.map(t => `<p>${esc(t)}</p>`).join("")}<div class="row">${buttons}</div></div></div></section>`;
export const levelIntro = ({ level: l, best, count }) => levelHead(l, "-test", { title: `${l.name} 小測驗` }) + `<section class="band"><div class="in"><p class="lead">${count} 題，單字和文法各半，選出最適合填進空格的答案。每一題答完都有解說。</p>${best < 0 ? "" : `<p class="lead">目前最高 ${best} 分。</p>`}<p class="after"><button class="pri" data-a="begin">開始小測驗</button></p></div></section>`;
export const frame = (title, crumb, color) => `<section class="band ${color ? "lvband" : "pink"} quizband" ${color ? `style="--lv:${color}"` : ""}><div class="in">${crumbs(crumb)}<div id="quiz" class="quiz" tabindex="-1"></div></div></section>`;

const said = (w, lang) => `<b lang="${lang}">${esc(w[lang])}</b> <span lang="${lang}">${esc(reading(w, lang))}</span>`;
/** 日文拼寫的提示：同一個意思常有好幾個說法，要看得出是哪一個 */
const jaHint = w => { const k = [...(w.kana && !hasKanji(w.kana) ? w.kana : w.ja)]; return hasKanji(k.join("")) ? `，沒有填讀音，請照原本的寫法輸入（共 ${k.length} 個字）` : `，漢字、假名、羅馬拼音都可以（${esc(k[0])} 開頭，共 ${k.length} 個假名）`; };
export function question(Q) {
  const q = Q.items[Q.i], w = wordOf(q), l = q.lang, done = Q.ans !== null, n = Q.items.length;
  const head = `<div class="qhead"><h1>${esc(Q.title)}</h1><span>${Q.mode === "placement" ? `第 ${Q.i + 1} 題` : `${Q.i + 1}／${n}`}</span></div><div class="bar" aria-hidden="true"><i style="width:${(Q.i + (done ? 1 : 0)) / n * 100}%"></i></div>`;
  if (q.k !== "cloze" && !w) return head + `<p>這個字已經從單字本刪掉了。</p><div class="fb"><button class="pri" id="qnext" data-a="next">下一題</button></div>`;
  if (q.k === "learn" && w.sound) return head + `<p>新的假名，先看寫法和唸法</p>${learnCard(w)}<div class="fb"><button data-a="hear">聽發音</button><button class="pri" id="qnext" data-a="next">看過了，下一個</button></div>`;
  if (q.k === "learn") { const ex = l === "ja" ? w.exJa : w.exEn; return head + `<p>新單字，先看一遍</p><p class="ask" lang="${l}">${esc(w[l])}<small>${esc(reading(w, l))}</small></p><p class="m">${esc(w.zh)}</p>${ex ? `<p class="ex" lang="${l}">${sentence(ex, l)}</p><p class="note">${esc(w.exZh)}</p>` : ""}<div class="fb"><button data-a="hear">聽發音</button><button class="pri" id="qnext" data-a="next">看過了，下一個</button></div>`; }
  const typed = q.k === "spell" || q.k === "ktype", kana = q.k[0] === "k", other = SCRIPTS[w?.script === "h" ? "k" : "h"];
  const ask = {
    kread: () => `<p>這個假名怎麼唸？</p><p class="ask" lang="ja">${w.ja}</p>`,
    khear: () => `<p>你聽到哪個假名？</p><p class="ask"><button data-a="hear" class="pri">${ICON.say}再聽一次</button></p>`,
    kpick: () => `<p>哪一個${SCRIPTS[w.script]}唸這個音？</p><p class="ask">${w.sound}</p>`,
    kpair: () => `<p>選出同一個音的${other}</p><p class="ask" lang="ja">${w.ja}</p>`,
    ktype: () => `<p>用英文字母打出讀音，例如 か 打 ka</p><p class="ask" lang="ja">${w.ja}</p>`,
    mean: () => `<p>這個字是什麼意思？</p><p class="ask" lang="${l}">${esc(w[l])}<small>${esc(reading(w, l))}</small></p>`,
    back: () => `<p>${LANG_NAME[l]}怎麼說？</p><p class="ask">${esc(w.zh)}</p>`,
    hear: () => `<p>你聽到哪個字？</p><p class="ask"><button data-a="hear" class="pri">${ICON.say}再聽一次</button></p>`,
    spell: () => `<p>用${LANG_NAME[l]}寫出這個字${l === "ja" ? jaHint(w) : `（${esc(w.en[0])} 開頭，共 ${w.en.normalize("NFD").replace(/[^a-z]/gi, "").length} 個字母）`}</p><p class="ask">${esc(w.zh)}</p>`,
    cloze: () => `<p>選出最適合填進空格的答案${Q.mode === "placement" ? "" : `　${badge(q.level)}`}</p><p class="ask long" lang="${l}">${(l === "ja" ? ruby(q.q) : esc(q.q)).replace("＿＿", done ? `<mark>${esc(q.opts[q.a])}</mark>` : `<span class="hole" role="img" aria-label="空格"></span>`)}</p>`
  }[q.k]();
  const body = typed ? `<form class="spell" id="spell"><input id="sp" autocomplete="off" autocapitalize="off" spellcheck="false" lang="${kana ? "en" : l}" aria-label="你的答案" value="${esc(done ? Q.ans : "")}" ${done ? "readonly" : ""}>${done ? "" : `<button class="pri">送出</button><button type="button" data-a="skip">不知道</button>`}</form>`
    : `<div class="opt${kana ? " big" : ""}">${q.opts.map((o, i) => `<button data-a="opt" data-x="${i}" lang="${q.k === "mean" ? "zh-Hant" : l}" ${done ? "disabled" : ""} class="${done && i === q.a ? "good" : done && Q.ans === i ? "bad" : ""}">${esc(o)}</button>`).join("")}</div>${done || Q.mode !== "placement" ? "" : `<p><button data-a="skip">不知道</button></p>`}`;
  const tell = !done ? "" : q.k === "cloze" ? `<div class="wide" id="tell"><p><b>${Q.ok ? "答對了。" : `正確答案是「${esc(q.opts[q.a])}」。`}</b>${esc(q.zh)}</p><p>${ruby(q.why)}</p></div>` : `<p class="wide" id="tell"><b>${Q.ok ? "答對了。" : "正確答案："}</b> ${said(w, l)}　${esc(w.zh)}</p>`;
  return head + ask + body + `<div class="fb">${tell}${done ? `<button class="pri" id="qnext" data-a="next" aria-describedby="tell">${Q.last ? "看成績" : "下一題"}</button>` : ""}</div>`;
}

export function result(Q, { advice, extra = "" }) {
  const wrong = Q.items.filter((q, i) => Q.marks[i] === false), graded = Q.marks.filter(m => typeof m === "boolean").length, words = wrong.filter((q, i) => q.id && wordOf(q) && wrong.findIndex(x => x.id === q.id) === i), clozes = wrong.filter(q => q.k === "cloze");
  return `<div class="qhead"><h1>${esc(Q.title)}</h1></div>${Q.placed ? extra : `<p>答對</p><p class="score">${Q.right}<small>／${graded}</small></p><p>${esc(advice)}</p>${extra}`}
  ${words.length ? `<h2>這些字再看一次</h2><ul class="wl grid">${words.map(q => wordRow(wordOf(q), q.lang, { pick: false })).join("")}</ul>` : ""}
  ${clozes.length && Q.mode !== "placement" ? `<h2>答錯的題目</h2><ul class="review">${clozes.map(q => `<li><p class="ex" lang="${q.lang}">${(q.lang === "ja" ? ruby(q.q) : esc(q.q)).replace("＿＿", `<mark>${esc(q.opts[q.a])}</mark>`)}</p><p>${esc(q.zh)}</p><p class="note">${ruby(q.why)}</p></li>`).join("")}</ul>` : ""}
  <div class="fb">${words.length ? `<button class="pri" data-a="again-wrong">只練答錯的</button>` : ""}<button data-a="again">再來一回</button><a class="btn" href="#progress">看學習紀錄</a></div>`;
}
export const spoken = q => plain(q.q).replace("＿＿", q.opts[q.a]);
