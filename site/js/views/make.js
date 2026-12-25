// View：製作教材
import { esc, ICON, crumbs } from "./ui.js";
import { LANG_NAME } from "../models/language.js";

const mine = items => items.length ? `<ul class="mine">${items.map(x => `<li><div><b>${esc(x.kind === "song" ? x.title : x.name)}</b><p>${x.kind === "song" ? `${LANG_NAME[x.lang]}歌，${x.lines.length} 句${x.audio ? "，有音檔" : ""}` : `單字本，${x.words.length} 個字`}</p></div><a class="btn" href="#${esc(x.id)}">${x.kind === "song" ? "開啟" : "練習"}</a>${x.kind === "deck" ? `<button data-a="edit" data-x="${esc(x.id)}">編輯</button>` : ""}<button data-a="trash" data-x="${esc(x.id)}">刪除</button></li>`).join("")}</ul>` : `<p class="note">還沒有教材。做好的歌和單字本會出現在這裡。</p>`;
export const hub = items => `<section class="band yellow"><div class="in"><h1>製作教材</h1><div class="choices"><a href="#make-song"><b>用歌曲</b><span>貼上歌詞，做成可以跟唱、點單字查意思、填歌詞的歌。也能加自己的音檔。</span></a><a href="#make-words" data-a="newdeck"><b>用單字</b><span>貼上一串單字，做成單字本，可以翻卡、測驗、變成節奏歌。</span></a></div></div></section>
  <section class="band"><div class="in"><h2>我的教材</h2>${mine(items)}</div></section>`;

export const zhHint = ai => ai ? "留空的話，Claude 會幫你翻譯" : "沒有翻譯也可以存檔";
export const songButtons = ai => ai ? `<button class="pri" type="button" data-a="songai">請 Claude 整理並存檔</button><button type="button" data-a="songsave">直接存檔</button>` : `<button class="pri" type="button" data-a="songsave">存檔</button>`;
export const wordButtons = ai => ai ? `<button class="pri" type="button" data-a="wordai">請 Claude 補齊讀音、意思和例句</button><button type="button" data-a="table">轉成表格自己填</button>` : `<button class="pri" type="button" data-a="table">轉成表格</button>`;
export const song = ({ lang, ai }) => `<section class="band yellow"><div class="in">${crumbs([["首頁", "#home"], ["製作", "#make"], ["用歌曲"]])}<h1>用歌曲做教材</h1><form id="f-song" class="sheet">
  <div class="two"><label>歌名<input id="mk-title" maxlength="60" autocomplete="off"></label><label>歌詞語言<select id="mk-lang"><option value="ja" ${lang === "ja" ? "selected" : ""}>日文</option><option value="en" ${lang === "en" ? "selected" : ""}>英文</option></select></label></div>
  <div class="two"><label>歌詞，一句一行（最多 120 行）<textarea id="mk-lyrics" rows="9" placeholder="把想學的歌詞貼在這裡"></textarea></label><label>中文翻譯，一句一行（可以留空）<textarea id="mk-zh" rows="9" placeholder="${zhHint(ai)}"></textarea></label></div>
  <label>音檔（可以不選）<input id="mk-audio" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg"></label><p class="note">音檔只留在這個瀏覽器，不會上傳。沒有音檔時，網站會自動配一段旋律。</p>
  <div class="row" id="mk-go">${songButtons(ai)}</div></form><p id="status" role="status"></p></div></section>`;

export const words = ({ ai, editing }) => `<section class="band yellow"><div class="in">${crumbs([["首頁", "#home"], ["製作", "#make"], ["用單字"]])}<h1>${editing ? `編輯「${esc(editing)}」` : "用單字做教材"}</h1><form id="f-word" class="sheet">
  <label>單字本名稱<input id="mk-name" maxlength="40" autocomplete="off" placeholder="例如：第三課單字"></label>
  <label>單字，一行一個（一次最多 60 個）<textarea id="mk-words" rows="6" placeholder="umbrella&#10;約束, やくそく&#10;coffee, コーヒー, 咖啡"></textarea></label><p class="note">英文、日文、中文寫哪一種都可以，同一行用逗號隔開。</p>
  <div class="row" id="mk-go">${wordButtons(ai)}</div><div id="draft"></div></form><p id="status" role="status"></p></div></section>`;
export const draft = (d, busy) => !d?.words.length ? "" : `<h2>${d.words.length} 個單字</h2>${d.words.map((w, i) => `<div class="dr">${[["en", "英文"], ["ja", "日文"], ["kana", "假名"], ["zh", "中文"]].map(([f, n]) => `<label>${n}<input id="d-${i}-${f}" data-d="${i}" data-f="${f}" value="${esc(w[f])}" lang="${f === "zh" ? "zh-Hant" : f === "en" ? "en" : "ja"}" autocomplete="off"></label>`).join("")}<button type="button" class="ic" data-a="drow" data-x="${i}" ${busy ? "disabled" : ""} aria-label="刪除這個字">${ICON.del}</button></div>`).join("")}<div class="row"><button class="pri" type="button" data-a="dsave" ${busy ? "disabled" : ""}>存成單字本</button><button type="button" data-a="dclear" ${busy ? "disabled" : ""}>放棄</button></div>`;
