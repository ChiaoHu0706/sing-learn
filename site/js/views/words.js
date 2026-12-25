// View：單字庫與單字本
import { esc, bar, dots, crumbs, sentence, wordRow, badge } from "./ui.js";
import { LANG_NAME, reading, otherLang } from "../models/language.js";
import { levelHead } from "./levels.js";

const tile = d => `<a class="tile" href="#${esc(d.href)}" ${d.color ? `style="--lv:${d.color}"` : ""}><b>${esc(d.name)}</b><span>${esc(d.note)}</span>${bar(d.percent, "完成度")}</a>`;
export const library = ({ lang, levels, missing, themes, mine, query }) => `<section class="band lilac"><div class="in"><h1>${LANG_NAME[lang]}單字</h1>
  <label class="find">搜尋全部單字<input id="q" type="search" value="${esc(query)}" placeholder="英文、日文、假名、羅馬拼音或中文" autocomplete="off"></label><div id="found"></div></div></section>
  <section class="band"><div class="in"><h2>分級單字</h2><div class="tiles">${levels.map(tile).join("")}</div>${missing ? `<p class="note">有些等級沒有載入成功。</p><p><button data-a="retry">重新載入</button></p>` : ""}
  <h2>生活主題</h2><div class="tiles">${themes.map(tile).join("")}</div>
  <div class="hd"><h2>我的單字本</h2><a class="btn" href="#make-words" data-a="newdeck">新增單字本</a></div>${mine.length ? `<div class="tiles">${mine.map(tile).join("")}</div>` : `<p class="note">還沒有單字本。在歌曲頁按「＋」收藏的字，也會存在這裡。</p>`}</div></section>`;
export const results = (words, lang) => words.length ? `<ul class="wl grid">${words.slice(0, 60).map(w => wordRow(w, w[lang] ? lang : otherLang(lang))).join("")}</ul>${words.length > 60 ? `<p class="note">還有 ${words.length - 60} 個結果，多打幾個字可以縮小範圍。</p>` : ""}` : `<p class="note">找不到符合的單字。</p>`;

export function card({ words, i, open, lang }) {
  const w = words[i], o = lang === "en" ? "ja" : "en"; if (!w) return `<div class="fc"><p>這組單字沒有${LANG_NAME[lang]}。可以切換到${LANG_NAME[o]}，或到「製作」頁補上。</p></div>`;
  const ex = lang === "ja" ? w.exJa : w.exEn;
  return `<div class="fc"><div><div class="cnt"><button class="ic flip" data-a="prev" aria-label="上一個字"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></button>${i + 1}／${words.length}<button class="ic" data-a="next" aria-label="下一個字"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></button>${dots(w, lang)}</div>
    <p class="w" lang="${lang}">${esc(w[lang])}</p><p class="rd" lang="${lang}">${esc(reading(w, lang))}</p>${w.pos ? `<p class="note">${esc(w.pos)}</p>` : ""}</div>
    <div>${open ? `<p class="m">${esc(w.zh)}</p>${ex ? `<p class="ex" lang="${lang}">${sentence(ex, lang)}</p><p>${esc(w.exZh)}</p>` : ""}${w[o] ? `<p class="other">${LANG_NAME[o]}：<b lang="${o}">${esc(w[o])}</b> <span lang="${o}">${esc(reading(w, o))}</span></p>` : ""}` : `<button class="cover" data-a="flip">看意思和例句</button>`}</div></div>
  <div class="row"><button data-a="say">聽發音</button>${open && ex ? `<button data-a="sayex">聽例句</button>` : ""}<button data-a="no">還不熟</button><button class="pri" data-a="yes">記得了</button></div>`;
}

export function deckPage({ deck, level, unit, units, songId, mine, count }) {
  const head = level ? levelHead(level, "-words", { title: `${level.name} 單字` }) : `<section class="band lilac top0"><div class="in">${crumbs([["首頁", "#home"], ["單字", "#words"], [deck.name]])}<div class="hd"><h1>${esc(deck.name)}</h1>${mine ? `<a class="btn" href="#make-words" data-a="edit" data-x="${esc(deck.id)}">編輯</a>` : ""}</div></div></section>`;
  return head + `<section class="band ${level ? "lvband" : "lilac"} cardband" ${level ? `style="--lv:${level.color}"` : ""}><div class="in">
    ${units > 1 ? `<nav class="units" aria-label="選一課">${Array.from({ length: units }, (_, i) => `<a href="#${level.id}-words-${i + 1}" ${i + 1 === unit ? 'aria-current="page"' : ""}>第 ${i + 1} 課</a>`).join("")}</nav>` : ""}<div id="card"></div></div></section>
  <section class="band"><div class="in"><div class="hd"><h2>${units > 1 ? `第 ${unit} 課的單字` : "全部單字"}</h2><div class="row"><button data-a="test">${count > 10 ? "隨機考 10 個字" : "考這些字"}</button><a class="btn" href="#${esc(songId)}">變成節奏歌</a></div></div><ul id="list" class="wl grid"></ul></div></section>`;
}
export const list = (words, lang) => words.map(w => wordRow(w, lang)).join("");
export { badge };
