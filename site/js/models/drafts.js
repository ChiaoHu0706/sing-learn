// Model：自製教材的草稿。把貼上的文字拆成詞、把單字清單變成表格。
import { newId } from "./store.js";
import { hasKana, hasKanji } from "./language.js";
import { lookup, byMeaning, gloss } from "./catalog.js";

export const MAX_WORDS = 60, MAX_LINES = 120;
export const FIELDS = ["en", "ipa", "ja", "kana", "zh", "exEn", "exJa", "exZh"];
export const splitLines = text => text.split("\n").map(s => s.trim()).filter(Boolean);
/** 比對用：只留文字 */
export const letters = s => String(s).replace(/[\s\p{P}\p{S}]/gu, "").toLowerCase();

/** 歌詞和翻譯配對。翻譯可以留空行，後面的不會跟著往前移 */
export function pairLines(lyrics, zh) {
  const rows = t => { const a = t.split("\n").map(s => s.trim()); while (a.length && !a.at(-1)) a.pop(); return a; };
  const left = rows(lyrics), right = rows(zh), lines = left.filter(Boolean), solid = right.filter(Boolean);
  const pick = solid.length === lines.length ? solid : left.every((t, i) => t || !right[i]) ? left.map((t, i) => [t, right[i] || ""]).filter(p => p[0]).map(p => p[1]) : right;
  return lines.map((line, i) => ({ line, zh: pick[i] || "" }));
}

const EN_END = /[,.!?;:…，。！？；：]+$/;
/** 沒有 Claude 時的簡易斷詞 */
export function roughWords(line, lang) {
  if (lang === "en") return line.split(/\s+/).filter(Boolean).map(raw => {
    const x = raw.replace(/[‘’]/g, "'").replace(/^["“(\[「『（]+|["”)\]」』）]+(?=[,.!?;:…，。！？；：]*$)/g, "") || raw, p = (x.match(EN_END) || [""])[0], t = x.slice(0, x.length - p.length);
    return { t: t || x, r: "", p: t ? p : "", z: gloss(t || x, "en") };
  });
  const parts = Intl.Segmenter ? [...new Intl.Segmenter("ja", { granularity: "word" }).segment(line)].map(x => x.segment) : [line], out = [];
  for (const s of parts) {
    if (!s.trim()) continue; const last = out.at(-1);
    if (/^[\p{P}\p{S}]+$/u.test(s) && last) last.p += s;
    else if (last && !last.p && (s === "っ" || (/っ$/.test(last.t) && /^[たてだでちと]/.test(s)))) { last.t += s; last.r = ""; last.z = gloss(last.t, "ja"); }   // なっ｜た → なった
    else { const d = lookup(s, "ja"); out.push({ t: s, r: d && d.kana !== s ? d.kana : "", p: "", z: gloss(s, "ja") }); }
  }
  return out;
}

const isLatin = x => /^[\x20-\x7e\u00c0-\u024f’]+$/.test(x);
/** 一行一個字，用逗號隔開不同語言。自動判斷哪一段是英文、日文、假名、中文，順序不拘 */
export function parseWord(raw) {
  const w = { id: "w" + newId(), en: "", ja: "", kana: "", zh: "", raw };
  const parts = raw.split(/[,，\t|、]/).map(s => s.trim()).filter(Boolean), rest = parts.filter(x => !isLatin(x)), kana = rest.filter(hasKana);
  w.en = parts.find(isLatin) || "";
  const full = kana.find(x => hasKanji(x) || /[ァ-ヶ]/.test(x)); let at;
  if (full) { at = rest.indexOf(full); w.kana = kana.find(x => x !== full) || (hasKanji(full) ? "" : full); }
  else if (kana.length) { const k = rest.indexOf(kana[0]), before = rest[k - 1]; at = k > 0 && hasKanji(before) && (lookup(before, "ja") || !lookup(kana[0], "ja")) ? k - 1 : k; w.kana = kana[0]; }   // 蘋果, りんご：りんご 本身就是單字，前面那個是中文
  else at = rest.findIndex(x => lookup(x, "ja"));
  const left = rest.filter((x, i) => i !== at && !hasKana(x)); w.ja = rest[at] || ""; w.zh = left.join("；");
  const known = (w.en && lookup(w.en, "en")) || (w.ja && lookup(w.ja, "ja")) || (!w.en && !w.ja && left.map(x => byMeaning(x)).find(Boolean));
  if (known) for (const k of FIELDS) if (known[k]) w[k] ||= known[k];
  return w;
}
/** 改了表格裡的英文或日文，原本附的音標和例句就不適用了 */
export function editWord(w, field, value) {
  w[field] = value; if (field !== "en" && field !== "ja") { if (w.base) w.edited = 1; return; }
  if (field === "en") w.ipa = ""; w.exEn = w.exJa = w.exZh = ""; delete w.raw; delete w.pos;
  if (w.base) { delete w.base; delete w.level; w.id = "w" + newId(); }
}
const has = v => !!String(v || "").trim();
export const isComplete = w => ["en", "ja", "kana", "zh", "exEn", "exJa"].every(k => has(w[k]));
/** 有寫東西，但沒有英文也沒有日文：存了也練習不了 */
export const unusable = words => words.filter(w => !has(w.en) && !has(w.ja) && (has(w.zh) || has(w.kana)));
export const finished = words => words.filter(w => has(w.en) || has(w.ja)).map(({ raw, ...w }) => ({ ...w, kana: hasKanji(w.kana) ? "" : w.kana || (w.ja && !hasKanji(w.ja) ? w.ja : "") }));
