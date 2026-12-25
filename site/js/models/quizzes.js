// Model：出題與批改。題目都是純資料，畫面怎麼呈現由 views/quiz.js 決定。
import { S } from "./store.js";
import { allWords, findWord, inLang, levelsOf, levelData } from "./catalog.js";
import { normal, latin, roma } from "./language.js";
import { KANA, lookalikes, typedRight } from "./kana.js";

export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const KINDS = { mix: "混合", mean: "看字選意思", back: "看中文選單字", hear: "聽發音選單字", spell: "拼寫" };

/** 中文解釋拆成各個意思，用來避開意思相同的選項 */
const senses = zh => zh.replace(/（.*?）/g, "").split(/[；;，,、]/).map(s => s.trim().replace(/的$/, "")).filter(Boolean);
/** 一題單字題。k: mean / back / hear / spell */
function wordItem(word, k, lang, pool) {
  if (k === "spell") return { k, id: word.id, lang };
  const field = k === "mean" ? "zh" : lang, seen = new Set([word[field]]), opts = [word[field]], mine = senses(word.zh);
  for (const x of pool) { if (opts.length > 3) break; if (x[field] && !seen.has(x[field]) && x.zh !== word.zh && !senses(x.zh).some(s => mine.includes(s)) && x[lang].toLowerCase() !== word[lang].toLowerCase()) { seen.add(x[field]); opts.push(x[field]); } }
  const mixed = shuffle(opts); return { k, id: word.id, lang, opts: mixed, a: mixed.indexOf(word[field]) };
}

/** 單字測驗。干擾選項先從同一組、同一級挑，才有鑑別度 */
export function wordQuiz(words, { lang = S.lang, kind = "mix", count = 10, hear = true } = {}) {
  const from = inLang(words, lang).filter(w => w.zh), rest = shuffle(allWords(lang).filter(w => w.zh));
  const kinds = kind === "mix" ? ["mean", "hear", "back", "spell"].filter(k => k !== "hear" || hear) : [kind === "hear" && !hear ? "mean" : kind];
  return shuffle(from).slice(0, count).map((w, i) => wordItem(w, kinds[i % kinds.length], lang, [...shuffle(from), ...rest.filter(x => x.level && x.level === w.level), ...rest]));
}
// ── 五十音 ──
export const KANA_KINDS = { mix: "混合", kread: "看假名選讀音", khear: "聽發音選假名", kpick: "看讀音選假名", kpair: "平假名、片假名互換", ktype: "看假名打羅馬拼音" };
/** 讀音相同或拼法會混淆的（じ和ぢ、チ和ティ），不能同時出現在選項裡 */
const alike = (a, b) => a.sound === b.sound || a.typed.includes(b.sound) || b.typed.includes(a.sound);
function kanaItem(w, k) {
  if (k === "ktype") return { k, id: w.id, lang: "ja" }; if (k === "kpair" && !w.other) k = "kpick";
  const field = { kread: "sound", kpair: "other" }[k] || "ja", same = KANA.filter(x => x.script === w.script && x[field]), opts = [w];
  for (const x of [...shuffle(lookalikes(w)).slice(0, 2), ...shuffle(same.filter(x => x.row === w.row)), ...shuffle(same.filter(x => x.group === w.group)), ...shuffle(same)]) { if (opts.length > 3) break; if (!opts.some(o => alike(o, x))) opts.push(x); }
  const mixed = shuffle(opts); return { k, id: w.id, lang: "ja", opts: mixed.map(x => x[field]), a: mixed.indexOf(w) };
}
/** learn：先看一遍再考，每個假名考兩次（先認讀音，再反過來選假名） */
export function kanaQuiz(words, { kind = "mix", count = 10, hear = true, learn = false }) {
  const ok = k => k === "khear" && !hear ? "kpick" : k;
  if (learn) return [...words.map(w => ({ k: "learn", id: w.id, lang: "ja" })), ...shuffle(words).map(w => kanaItem(w, "kread")), ...shuffle(words).map((w, i) => kanaItem(w, ok(i % 2 ? "kpick" : "khear")))];
  const kinds = kind === "mix" ? ["kread", "khear", "kpick", "ktype", "kpair"].filter(k => ok(k) === k) : [ok(kind)];
  return shuffle(words).slice(0, count).map((w, i) => kanaItem(w, kinds[i % kinds.length]));
}

const cloze = (q, lang, level) => { const right = q.opts[q.a], opts = shuffle(q.opts); return { k: "cloze", lang, level, part: q.k, q: q.q, zh: q.zh, why: q.why, opts, a: opts.indexOf(right) }; };

/** 每日練習：先看新字，再考新字和到期的字 */
export function dailyQuiz({ fresh, due }, lang, hear) {
  return [...fresh.map(w => ({ k: "learn", id: w.id, lang })), ...wordQuiz([...fresh, ...due], { lang, count: 15, hear })];
}
/** 等級小測驗：該級全部的填空題 */
export const levelQuiz = id => { const d = levelData(id); return shuffle(d.questions).map(q => cloze(q, d.lang, id)); };

/** 程度檢測：從最簡單的一級往上，每級 3 題，同一級錯 2 題就停 */
export function placement(lang) {
  const ladder = levelsOf(lang).filter(l => levelData(l.id));
  const items = ladder.flatMap(l => { const qs = levelData(l.id).questions, v = shuffle(qs.filter(q => q.k === "vocab")), g = shuffle(qs.filter(q => q.k === "grammar")); return [v[0], g[0], v[1]].map(q => cloze(q, lang, l.id)); });
  return items;
}
/** 依目前作答判斷：還沒結束回傳 null，結束回傳建議等級 */
export function placed(items, marks, lang) {
  const ladder = levelsOf(lang).filter(l => levelData(l.id));
  for (const l of ladder) { const own = items.map((q, i) => [q, marks[i]]).filter(([q]) => q.level === l.id), wrong = own.filter(([, m]) => m === false).length; if (wrong >= 2) return l.id; if (own.some(([, m]) => typeof m !== "boolean")) return null; }
  return ladder.at(-1).id;
}

export const wordOf = item => item.id && findWord(item.id);
/** 拼寫題批改：英文比字母；日文可以寫漢字、假名或羅馬拼音 */
export function spelled(item, text) {
  const w = wordOf(item); if (!w) return false; if (item.k === "ktype") return typedRight(w, text);
  if (item.lang === "en") return normal(text) === normal(w.en);
  const right = latin(roma(w.kana || w.ja, w.ja)); return [w.ja, w.kana].some(x => x && normal(x) === normal(text)) || latin(text, true) === right || latin(text) === right;
}
