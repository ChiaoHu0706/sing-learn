// Model：學習進度。間隔複習、連續天數、各級完成度、測驗成績。
import { S, setProgress, setProfile } from "./store.js";
import { allWords, levelData, myLevel, UNIT } from "./catalog.js";
import { KANA, LESSONS } from "./kana.js";

export const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const WAIT = [0, 1, 2, 4, 7, 15];

export const strength = (word, lang = S.lang) => S.prog[lang][word.id]?.[0] ?? 0;
export const isSeen = (word, lang = S.lang) => !!S.prog[lang][word.id];
export const isDue = (word, lang = S.lang) => { const p = S.prog[lang][word.id]; return !!p && p[1] <= today(); };
/** 沒有中文意思的字出不了題，不算在內 */
export const dueWords = (lang = S.lang) => allWords(lang).filter(w => w.zh && isDue(w, lang));

/** 五十音和單字分開算。到期的假名，平假名和片假名一起複習 */
export const dueKana = () => KANA.filter(w => isDue(w, "ja"));
/** 下一行該學的：有沒看過的字，或一半以上還不會（直接去考、全部答錯，不能算學過）。skip：剛上完的那一課 */
export const nextLesson = (script, skip) => LESSONS.find(l => l.script === script && l.id !== skip && (l.words.some(w => !isSeen(w, "ja")) || l.words.filter(w => strength(w, "ja") > 0).length < l.words.length / 2));
/** 這一種學完了就接另一種，兩種都學完回傳 undefined */
export const nextKana = (script, skip) => nextLesson(script, skip) || nextLesson(script === "h" ? "k" : "h", skip);

/** 答對升一級、往後排；答錯降一級、今天再複習。還沒到期就答對，只算練習，不再往後排 */
export function grade(word, ok, lang = S.lang) {
  practised(); const p = S.prog[lang][word.id]; if (ok && p && p[1] > today()) return;
  const now = p?.[0] ?? 0, next = ok ? Math.min(5, now + 1) : Math.max(0, now - 1);
  const from = (S.pend.ans[lang][word.id] || [0, 0, p])[2];   // 還沒上傳的第一次作答之前是什麼狀態
  setProgress(lang, word.id, [next, today() + (ok ? WAIT[next] : 0)], [ok ? 1 : 0, today(), from]);
}
/** 同步時用：雲端的 [等級, 到期日] 為底，重算離線時的那次作答 [對錯, 日期]。雲端已經排到之後就不再往後排 */
export function regrade([level, due], mine, [ok, day]) { if (ok && due > day) return mine[0] > level ? mine : [level, due]; const n = ok ? Math.max(mine[0], Math.min(5, level + 1)) : Math.max(0, level - 1); return [n, day + (ok ? WAIT[n] : 0)]; }
export function practised(n = 1) { const d = today(); setProfile("days", d, (S.profile.days[d] || 0) + n); }

export function streak() { let d = today(), n = 0; if (!S.profile.days[d]) d--; while (S.profile.days[d]) { n++; d--; } return n; }

/** 一組單字的完成度：學過幾個、記牢幾個 */
export function mastery(words, lang) {
  let seen = 0, solid = 0; for (const w of words) { if (isSeen(w, lang)) seen++; if (strength(w, lang) >= 3) solid++; }
  return { total: words.length, seen, solid, percent: words.length ? Math.round(words.reduce((n, w) => n + Math.min(3, strength(w, lang)), 0) / (words.length * 3) * 100) : 0 };
}

export const grammarKey = (level, i) => `${level}-g${i + 1}`;
export const isRead = (level, i) => !!S.profile.read[grammarKey(level, i)];
export const setRead = (level, i, on) => setProfile("read", grammarKey(level, i), on ? 1 : 0);

export function saveTest(entry) { setProfile("tests", String(Date.now()), entry); }
export const tests = () => Object.entries(S.profile.tests).map(([at, t]) => ({ at: +at, ...t })).sort((a, b) => b.at - a.at);
export const bestTest = level => tests().filter(t => t.level === level && t.kind === "level").reduce((m, t) => Math.max(m, Math.round(t.right / t.total * 100)), -1);

/** 太舊、可以清掉的成績，各級最高分要留著 */
export function staleTests(keep = 300) {
  const all = tests(), top = {}; for (const t of all) if (t.kind === "level" && !(t.right / t.total <= top[t.level]?.rate)) top[t.level] = { at: t.at, rate: t.right / t.total };
  return all.slice(keep).filter(t => top[t.level]?.at !== t.at).map(t => String(t.at));
}

/** 今天做過每日練習了嗎 */
export const doneToday = (lang = S.lang) => { const d = new Date().toDateString(); return tests().some(t => t.kind === "daily" && t.lang === lang && new Date(t.at).toDateString() === d); };

/** 一個等級的四個步驟各完成多少（百分比） */
export function levelProgress(id, lang) {
  const d = levelData(id); if (!d) return null;
  const units = []; for (let i = 0; i < d.words.length; i += UNIT) units.push(mastery(d.words.slice(i, i + UNIT), lang));
  const read = d.grammar.filter((_, i) => isRead(id, i)).length, best = bestTest(id);
  const words = mastery(d.words, lang), grammar = Math.round(read / d.grammar.length * 100), test = Math.max(0, best);
  return { units, words, read, grammar, best, total: Math.round(words.percent * .6 + grammar * .2 + test * .2) };
}

/** 今天的練習：目前等級的 5 個新字，加上最多 10 個到期的字。dueTotal 是到期的總數 */
export function dailyPlan(lang = S.lang) {
  const d = levelData(myLevel(lang)), fresh = (d?.words || []).filter(w => !isSeen(w, lang)).slice(0, 5);
  const all = dueWords(lang).sort((a, b) => S.prog[lang][a.id][1] - S.prog[lang][b.id][1]);
  return { fresh, due: all.slice(0, 10), dueTotal: all.length };
}
/** 未來七天各有幾個字要複習 */
export const upcoming = (lang = S.lang) => { const t = today(), days = Array(7).fill(0); for (const w of allWords(lang)) { const p = S.prog[lang][w.id]; if (p && w.zh) { const k = Math.max(0, p[1] - t); if (k < 7) days[k]++; } } return days; };
