// View：共用元件。所有文字都先經過 esc()，使用者或 Claude 產生的內容不會被當成標記。
import { SCENES } from "./art.js";
import { reading } from "../models/language.js";
import { levelOf } from "../models/catalog.js";
import { strength } from "../models/learner.js";

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  play: svg("M7 4l13 8-13 8z"), pause: svg("M6 4h4v16H6zm8 0h4v16h-4z"),
  say: svg("M3 9v6h4l6 5V4L7 9zm12.500-1.500v9a5 5 0 0 0 0-9zm0-4.500v2.200a7 7 0 0 1 0 13.600V21a9.200 9.200 0 0 0 0-18z"),
  add: svg("M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z"), ok: svg("M9.500 18.500L3 12l2.200-2.200 4.300 4.300L18.800 4.800 21 7z"),
  del: svg("M6.200 4L12 9.800 17.800 4 20 6.200 14.200 12l5.800 5.800-2.200 2.200-5.800-5.800L6.200 20 4 17.800 9.800 12 4 6.200z"),
  next: svg("M8 4l9 8-9 8-2-2.200 6.500-5.800L6 6.200z"), prev: svg("M16 4l-9 8 9 8 2-2.200-6.500-5.800L18 6.200z")
};
/** 漢字[讀音] → 注音假名 */
export const ruby = s => esc(s).replace(/([一-龯々〆ヶ]+)\[([ぁ-んァ-ヶー]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
/** 例句：日文加讀音、英文原樣 */
export const sentence = (text, lang) => lang === "ja" ? ruby(text) : esc(text);

let timer = 0, keyed = false;                                 // keyed：上一個動作是用鍵盤做的
addEventListener("keydown", () => { keyed = true; }, true); addEventListener("pointerdown", () => { keyed = false; }, true);
export function toast(message, label, act) {
  const t = $("toast"); if (!t) return; t.textContent = message; t.hidden = false; clearTimeout(timer);
  if (label) { const b = document.createElement("button"); b.textContent = label; b.onclick = () => { t.hidden = true; $("page").focus({ preventScroll: true }); act(); }; t.append(b); if (keyed && label === "復原") b.focus(); }
  const hide = () => { if (t.contains(document.activeElement)) timer = setTimeout(hide, 1000); else t.hidden = true; };   // 鍵盤焦點還在按鈕上就先不收
  timer = setTimeout(hide, label ? 7000 : 3800);
}

export const bar = (percent, label) => `<div class="bar" role="img" aria-label="${esc(label)} ${percent}%"><i style="width:${percent}%"></i></div>`;
export const dots = (word, lang) => { const n = strength(word, lang); return `<span class="dots" role="img" aria-label="熟悉度 ${n}，滿分 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "f" : ""}"></i>`).join("")}</span>`; };
export const badge = id => { const l = levelOf(id); return l ? `<span class="badge" style="--lv:${l.color}">${l.mark}</span>` : ""; };
export const crumbs = items => `<nav class="crumbs" aria-label="目前位置">${items.map(([text, href], i) => i === items.length - 1 ? `<span aria-current="page">${esc(text)}</span>` : `<a href="${href}">${esc(text)}</a>`).join("<i>/</i>")}</nav>`;
export const art = scene => `<svg class="art" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENES[scene] || SCENES.record).art}</svg>`;
export const inkOf = scene => (SCENES[scene] || SCENES.record).ink;
export const poster = s => `<a class="poster" href="#${esc(s.id)}"><span class="pic">${art(s.scene)}${s.level ? badge(s.level) : ""}</span><b lang="${s.lang}">${esc(s.title)}</b><span>${esc(s.zh)}</span></a>`;

export const wordRow = (w, lang, { pick = true } = {}) => `<li>${pick ? `<button class="go" data-a="pick" data-x="${esc(w.id)}">` : "<div>"}<b lang="${lang}">${esc(w[lang])}</b><span class="rd" lang="${lang}">${esc(reading(w, lang))}</span><p>${esc(w.zh)}　${dots(w, lang)}</p>${pick ? "</button>" : "</div>"}<button class="ic" data-a="sayid" data-x="${esc(w.id)}" aria-label="唸 ${esc(w[lang])}">${ICON.say}</button></li>`;
export const seg = (label, items, now, action) => `<div class="seg" role="group" aria-label="${esc(label)}">${items.map(([id, text]) => `<button type="button" data-a="${action}" data-x="${esc(id)}" aria-pressed="${id === now}">${esc(text)}</button>`).join("")}</div>`;
// 重畫一塊畫面時，保住鍵盤焦點和正在打的字
const same = f => f.id ? "#" + CSS.escape(f.id) : f.dataset?.a ? ["a", "x", "i", "w"].filter(k => f.dataset[k] != null).map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join("") : f.getAttribute?.("href") ? `a[href="${CSS.escape(f.getAttribute("href"))}"]` : null;
/** fallback：原本的按鈕重畫後不見了，焦點改放哪裡 */
export function swap(el, html, fallback) {
  const f = el.contains(document.activeElement) && document.activeElement !== el ? document.activeElement : null, key = f && same(f);
  el.innerHTML = html; if (!f) return;
  const next = (key && el.querySelector(key)) || (fallback && el.querySelector(fallback)); if (!next) return;
  if (/INPUT|TEXTAREA/.test(f.tagName) && next.tagName === f.tagName && !/file|checkbox/.test(f.type)) next.value = f.value;
  next.focus({ preventScroll: true });
}
export const notFound = (title, text, href, label) => `<section class="band yellow"><div class="in"><h1>${esc(title)}</h1><p class="lead">${esc(text)}</p><p><a class="btn pri" href="#${href}">${esc(label)}</a></p></div></section>`;
export const waiting =() => `<div class="band"><div class="in"><p class="note" role="status">教材載入中…</p></div></div>`;
export const failed = () => `<div class="band"><div class="in"><h1>教材沒有載入成功</h1><p>可能是網路中斷。</p><p><button class="pri" data-a="retry">重新載入</button></p></div></div>`;
