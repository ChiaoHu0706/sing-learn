// Controller：單字庫、單字本（主題、自製、分級各課）
import { $, swap, toast, failed, notFound } from "../views/ui.js";
import * as view from "../views/words.js";
import { S, setLang, emit } from "../models/store.js";
import { levelOf, levelsOf, levelData, myLevel, themes, myDecks, deckOf, inLang, allWords, findWord, UNIT } from "../models/catalog.js";
import { mastery, grade } from "../models/learner.js";
import { LANG_NAME, otherLang, plain, roma, hasKanji } from "../models/language.js";
import { say, sayWord, auto } from "../services/speech.js";
import { startWords } from "./quiz.js";

let query = "";
const tile = (href, d, lang, color) => { const words = inLang(d.words, lang), m = mastery(words, lang); return { href, name: d.name, color, percent: m.percent, note: words.length ? `${words.length} 個字，學過 ${m.seen} 個` : "沒有這個語言的單字" }; };

/** 搜尋比對用：不分大小寫，也不管英文字母上的重音（résumé） */
const fold = s => s?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase();
/** 可以搜英文、日文、假名、羅馬拼音、中文。兩種語言都找，目前在學的排前面 */
function search(text, lang) {
  const q = fold(text.trim()); if (!q) return null;
  const latin = w => { const k = w.kana || (hasKanji(w.ja) ? "" : w.ja); return k ? roma(k, w.ja).replace(/'/g, "") : ""; };
  const all = allWords().filter(w => (w.en || w.ja) && [w.en, w.ja, w.kana, w.zh, latin(w)].some(x => fold(x)?.includes(q))); return [...inLang(all, lang), ...all.filter(w => !w[lang])];
}
function showFound() { const hits = search(query, S.lang); swap($("found"), hits ? view.results(hits, S.lang) : ""); }

export const library = {
  section: "words", title: "單字",
  show() {
    const lang = S.lang;
    swap($("page"), view.library({ lang, query, missing: levelsOf(lang).some(l => !levelData(l.id)), levels: levelsOf(lang).filter(l => levelData(l.id)).map(l => tile(`${l.id}-words`, { name: l.name, words: levelData(l.id).words }, lang, l.color)), themes: themes().map(d => tile("deck-" + d.id, d, lang)), mine: myDecks().map(d => tile(d.id, d, lang)) }));
    showFound();
  },
  refresh(kind) { if (kind === "items" || kind === "prog") this.show(); },
  input(t) { if (t.id === "q") { query = t.value; showFound(); } },
  actions: { pick(b) {
    const w = findWord(b.dataset.x); if (!w[S.lang]) setLang(otherLang(S.lang));
    // 收藏後補上另一種語言的分級單字，只有單字本裡那份有兩種語言
    const graded = w.level && levelOf(w.level).lang === S.lang, d = graded ? null : [...themes(), ...myDecks()].find(x => x.words.some(y => y.id === w.id)); W.want = w.id; location.hash = graded ? `${w.level}-words-${Math.floor((w.id.split("-").pop() - 1) / UNIT) + 1}` : d.kind === "deck" ? d.id : "deck-" + d.id;
  } }
};

// ── 一組單字：字卡加列表 ──
const W = { params: null, deck: null, words: [], i: 0, open: false, missed: null, want: null };
const now = () => W.words[W.i];
function card(fallback) { swap($("card"), view.card({ words: W.words, i: W.i, open: W.open, lang: S.lang }), fallback); }
function step(n) { const k = W.words.length; if (!k) return; W.i = (W.i + n + k) % k; W.open = false; W.missed = null; card(); }
const list = () => swap($("list"), view.list(W.words, S.lang));
const speak = () => now() && sayWord(now(), S.lang);

export const deck = {
  section: "words", title: p => deckOf(p.id)?.name || "單字",
  lang(p) { if (p.level) return levelOf(p.level).lang; const d = deckOf(p.id); return d && !inLang(d.words).length && d.words.length ? otherLang(S.lang) : S.lang; },
  translate: (p, lang) => p.level ? `${myLevel(lang)}-words` : null,
  show(p) {
    const d = deckOf(p.id), level = p.level && levelOf(p.level); Object.assign(W, { params: p, deck: d });
    if (!d) return swap($("page"), level && !levelData(p.level) ? failed() : notFound("找不到這個單字本", "可能已經刪掉了，或是在另一個帳號裡。", "words", "看全部單字"));
    Object.assign(W, { words: inLang(d.words), i: 0, open: false, missed: null });
    if (W.want) { const i = W.words.findIndex(w => w.id === W.want); if (i >= 0) { W.i = i; W.open = true; } W.want = null; }
    swap($("page"), view.deckPage({ deck: d, level, unit: p.unit, units: level ? Math.ceil(levelData(p.level).words.length / UNIT) : 0, songId: "ws-" + p.id, mine: d.kind === "deck", count: W.words.length })); card(); list();
    document.querySelector(".units [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  },
  refresh(kind) {
    if (!$("card")) { if (kind === "items" && deckOf(W.params.id)) emit("account"); return; }   // 直接開自製單字本的網址時，等雲端資料到了整頁重畫
    if (kind === "prog") { card(); list(); } else if (kind === "items" && W.deck?.kind === "deck") { const d = deckOf(W.params.id); if (!d) return; W.deck = d; W.words = inLang(d.words); W.i = Math.min(W.i, Math.max(0, W.words.length - 1)); card(); list(); }
  },
  key(e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") step(e.key === "ArrowLeft" ? -1 : 1); },
  actions: {
    prev() { step(-1); }, next() { step(1); }, say: speak,
    flip() { W.open = true; card('[data-a="say"]'); },
    sayex() { const w = now(); say(S.lang === "ja" ? plain(w.exJa) : w.exEn, S.lang, { own: !w.base, rate: .85 }); },
    yes() { const w = now(); if (W.missed !== w.id) grade(w, true); step(1); list(); },
    // 蓋著的時候按「還不熟」會先翻開；同一次不重複扣分
    no() { const w = now(); if (W.missed !== w.id) grade(w, false); if (W.open) step(1); else { W.missed = w.id; W.open = true; card(); } list(); },
    pick(b) { W.i = W.words.findIndex(w => w.id === b.dataset.x); W.open = true; W.missed = null; card(); $("card").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); auto(S.lang, speak); },
    test() { if (!W.words.some(w => w.zh)) return toast(W.words.length ? "這些字還沒有中文意思，按「編輯」補上就能考。" : `這組單字沒有${LANG_NAME[S.lang]}，先切換語言再考。`); startWords(W.words.map(w => w.id), W.deck.name); }
  }
};
