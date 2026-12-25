// Controller：製作教材（歌曲、單字本）
import { $, swap, toast } from "../views/ui.js";
import * as view from "../views/make.js";
import { S, clone, newId, saveItem, dropItem, setLang, tooBig } from "../models/store.js";
import { inLang } from "../models/catalog.js";
import { splitLines, pairLines, roughWords, parseWord, editWord, finished, unusable, MAX_WORDS, MAX_LINES } from "../models/drafts.js";
import { hasKana, hasKanji, otherLang } from "../models/language.js";
import { hasAI, explain, explainLines, completeWords } from "../services/ai.js";
import { putAudio, dropAudio } from "../services/files.js";
import { showLang } from "../views/layout.js";

// 打到一半的內容。換頁再回來、或網站更新重新載入，都還在
const form = { title: "", lang: "", lyrics: "", zh: "", name: "", words: "" };
let picked = null;                                            // 歌曲表單的音檔欄位，換頁再回來時放回去
let D = null, busy = "", half = null;                         // D：單字本草稿；busy：Claude 正在處理哪一種；half：做到一半失敗的歌詞，再按一次就接著做
export const snapshot = () => ({ form, D });
export const restore = saved => { Object.assign(form, saved?.form); D = saved?.D || null; };

const put = () => { for (const k in form) if ($("mk-" + k)) $("mk-" + k).value = form[k]; };
const status = text => { if ($("status")) $("status").textContent = text || ""; };
const WAIT = "上一份教材還在整理中。";
// Claude 整理要一段時間，人可能已經到別頁了：進度只寫在原本那頁，結果改用提示
const on = at => location.hash === "#" + at;
const note = (at, text) => { if (on(at)) status(text); };
const tell = (at, text) => on(at) ? status(text) : toast(text);
/** 整理期間鎖住按鈕和歌曲表單，免得改到一半的內容被存錯或清掉 */
const lock = () => {
  for (const b of document.querySelectorAll('[data-a="songai"],[data-a="songsave"],[data-a="wordai"],[data-a="table"],#mk-lang,#mk-audio')) b.disabled = !!busy;
  for (const k of ["title", "lyrics", "zh"]) if ($("mk-" + k)) $("mk-" + k).readOnly = busy === "song";
  if (!busy && $("status")?.textContent === WAIT) status("");   // 等的那份做完了，只收掉這句，別的訊息留著
};
const input = t => { if (t.dataset.d) return editWord(D.words[+t.dataset.d], t.dataset.f, t.value); const k = t.id.replace("mk-", ""); if (!(k in form) || t.id === k) return; form[k] = t.value;
  if (k === "lyrics") { const l = hasKana(t.value) ? "ja" : /[a-z]/i.test(t.value) && !hasKanji(t.value) ? "en" : ""; if (l) form.lang = $("mk-lang").value = l; } };

export const hub = {
  section: "make", title: "製作教材",
  show() { swap($("page"), view.hub([...Object.values(S.songs), ...Object.values(S.decks)].sort((a, b) => (b.at || 0) - (a.at || 0)))); },
  refresh(kind) { if (kind === "items") this.show(); },
  actions: { trash(b) {
    const id = b.dataset.x, item = S.songs[id] || S.decks[id]; dropItem(id);
    const clean = () => { if (S.songs[id]) return; $("toast").contains(document.activeElement) ? setTimeout(clean, 2000) : dropAudio(id); }; setTimeout(clean, 9000);   // 還能復原時先留著音檔
    toast(`已刪除「${item.title || item.name}」`, "復原", () => saveItem(item));
  } }
};

// ── 用歌曲 ──
async function makeSong(useAI) {
  if (busy) return; const pairs = pairLines(form.lyrics, form.zh), lines = pairs.map(p => p.line), lang = $("mk-lang").value, file = $("mk-audio").files[0];
  if (!lines.length) { status("先貼上歌詞，一句一行。"); return $("mk-lyrics").focus(); }
  if (lines.length > MAX_LINES) return status(`一首歌最多 ${MAX_LINES} 句，現在有 ${lines.length} 句，請分成兩首。`);
  const out = pairs.map(p => ({ zh: p.zh, words: roughWords(p.line, lang) })); if (tooBig(out)) return status("這份歌詞太長了，請分成兩首。");
  const at = "make-song", key = JSON.stringify([lang, pairs]), job = half?.key === key ? half : { key, out, done: 0 }; if (useAI) half = job;
  busy = "song"; lock();
  try {
    if (useAI) await explainLines(lines, lang, job.out, n => { job.done = n; note(at, `Claude 正在整理歌詞，完成 ${n}／${lines.length} 句`); }, job.done);
    const s = { id: "song-" + newId(), kind: "song", title: form.title.trim() || lines[0].slice(0, 24), lang, lines: job.out, times: [], audio: !!file };
    if (tooBig(s)) return tell(at, "這份歌詞太長了，請分成兩首。");
    if (file) { note(at, "正在保存音檔…"); if (!await putAudio(s.id, file)) toast("瀏覽器不讓網站保存音檔，下次要再選一次。"); }
    saveItem(s); half = picked = null; Object.assign(form, { title: "", lyrics: "", zh: "" });
    if (on(at)) { location.hash = s.id; toast("歌曲做好了，按播放開始學。"); } else toast(`「${s.title}」做好了`, "開啟", () => { location.hash = s.id; });
  } catch (e) { tell(at, explain(e) + (job.done ? "已經整理好的部分有留著，再按一次會接著做。" : "")); } finally { busy = ""; lock(); }
}
export const song = {
  section: "make", title: "用歌曲做教材",
  show() {
    form.lang ||= S.lang; if (!form.lyrics.trim()) form.lang = S.lang; const old = $("mk-audio") || picked; swap($("page"), view.song({ lang: form.lang, ai: hasAI() }));
    if (old?.files.length) $("mk-audio").replaceWith(old); picked = $("mk-audio");   // 已經選好的音檔不能重填，只能把原本的欄位放回來
    put(); lock(); if (busy) status(WAIT);
  },
  refresh(kind) { if (kind === "ai" && $("mk-go")) { swap($("mk-go"), view.songButtons(true)); $("mk-zh").placeholder = view.zhHint(true); lock(); } },
  input, change: input, actions: { songai() { makeSong(true); }, songsave() { makeSong(false); } }
};

// ── 用單字 ──
const table = () => { if ($("draft")) swap($("draft"), view.draft(D, busy === "words")); };
const rest = () => form.words.trim() ? `一次最多 ${MAX_WORDS} 個，剩下的留在上面，再按一次就會加進來。` : "";
/** 把輸入框的字移進表格 */
function draftIn() {
  const rows = splitLines(form.words); if (!rows.length && !D?.words.length) { status("先輸入單字，一行一個。"); $("mk-words").focus(); return false; }
  D ||= { id: "deck-" + newId(), words: [] }; D.words.push(...rows.slice(0, MAX_WORDS).map(parseWord)); form.words = rows.slice(MAX_WORDS).join("\n"); put(); return true;
}
const open = () => on("make-words") ? words.show() : location.hash = "make-words";
const bring = (d, name) => () => { D = d; form.name = name; open(); };   // 復原被換掉的草稿
/** 「新增單字本」：上次是在編輯舊的單字本就換成空白的，沒存過的新草稿則留著 */
export function fresh() {
  if (D?.had && busy !== "words") {
    const old = D, name = form.name, changed = JSON.stringify([name, D.words]) !== D.was;
    D = null; form.name = ""; if (changed) toast("沒存的修改已換掉", "復原", bring(old, name));
  }
  open();
}
export function edit(id) {
  if (busy === "words") return toast("Claude 還在補齊單字，等一下再編輯。");
  const old = D, name = form.name, unsaved = old?.had ? JSON.stringify([name, old.words]) !== old.was : old?.words.length;
  D = clone(S.decks[id]); D.had = D.words.map(w => w.id); for (const w of D.words) if (hasKanji(w.kana)) w.kana = ""; form.name = D.name; D.was = JSON.stringify([D.name, D.words]);   // was：開始編輯時的樣子，用來判斷有沒有改過
  open(); if (unsaved) toast("原本還沒存的草稿已換掉", "復原", bring(old, name));
}
export const words = {
  section: "make", title: "用單字做教材",
  show() { swap($("page"), view.words({ ai: hasAI(), editing: D?.had ? S.decks[D.id]?.name : "" })); put(); table(); lock(); if (busy) status(busy === "words" ? "Claude 還在補齊單字。" : WAIT); },
  refresh(kind) { if (kind === "ai" && $("mk-go")) { swap($("mk-go"), view.wordButtons(true)); lock(); } },
  input, change: input,
  actions: {
    table() { if (draftIn()) { table(); status(rest()); } },
    async wordai() {
      if (busy || !draftIn()) return; busy = "words"; lock(); table(); const mine = D, at = "make-words";
      try {
        await completeWords(mine.words, (n, all) => { note(at, `Claude 正在補齊單字，完成 ${n}／${all} 個`); table(); });
        on(at) ? status("補好了，檢查一下就可以存檔。" + rest()) : toast("單字補好了", "開啟", () => { location.hash = at; });
      } catch (e) { tell(at, explain(e)); }
      busy = ""; lock(); table();
    },
    drow(b) { D.words.splice(+b.dataset.x, 1); table(); },
    dclear() { const old = D, name = form.name; D = null; form.name = ""; words.show(); toast("已放棄這份草稿", "復原", bring(old, name)); },
    dsave() {
      if (form.words.trim()) { draftIn(); table(); return status("剛輸入的單字已加進表格，檢查一下再存檔。" + rest()); }
      const bad = unusable(D.words); if (bad.length) return status(`還有 ${bad.length} 個字沒有英文或日文：${bad.map(w => w.zh || w.kana).join("、")}。補上或刪掉再存檔。`);
      const ws = finished(D.words); if (!ws.length) return status("至少要有一個英文或日文單字。");
      const old = S.decks[D.id], added = D.had ? (old?.words || []).filter(w => !D.had.includes(w.id)) : [];   // 編輯期間另外收藏進來的字
      const deck = { id: D.id, kind: "deck", name: form.name.trim() || old?.name || "我的單字", words: [...ws, ...added], ...(old?.at ? { at: old.at } : {}) }; if (tooBig(deck)) return status("這本單字本太大了，請分成兩本。");
      saveItem(deck); D = null; form.name = ""; if (!inLang(deck.words).length) { setLang(otherLang(S.lang)); showLang(); } location.hash = deck.id; toast("單字本存好了。");
    }
  }
};
