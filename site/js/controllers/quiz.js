// Controller：測驗。單字測驗、等級小測驗、每日練習、程度檢測共用同一套作答流程。
import { $, swap, toast, failed } from "../views/ui.js";
import * as view from "../views/quiz.js";
import { lessonName } from "../views/kana.js";
import { S, emit } from "../models/store.js";
import { levelOf, levelsOf, levelData, myLevel, nextLevel, themes, myDecks, deckOf, inLang, allWords, findWord } from "../models/catalog.js";
import { wordQuiz, kanaQuiz, dailyQuiz, levelQuiz, placement as placementItems, placed, spelled, wordOf } from "../models/quizzes.js";
import { SCRIPTS, lessonOf } from "../models/kana.js";
import { grade, practised, dueWords, dueKana, dailyPlan, doneToday, saveTest, bestTest, streak, today, nextKana } from "../models/learner.js";
import { LANG_NAME, plain } from "../models/language.js";
import { canSay, say, sayWord, auto } from "../services/speech.js";
import * as trace from "./trace.js";

let Q = null;                                                 // 進行中的測驗，純資料
const pick = { range: "", kind: "mix", count: "10" };         // 單字測驗的設定
const HOME = ["首頁", "#home"], QUIZ = ["測驗", "#quiz"], KANA = ["五十音", "#kana"];

function rangeWords(range, lang) { return range === "due" ? dueWords(lang) : range === "all" ? allWords(lang) : inLang(deckOf(range)?.words || [], lang); }

/** spec 描述怎麼出題，「再來一回」就用同一份 spec 重出 */
function begin(spec) {
  const lang = spec.lang || S.lang, hear = canSay(lang), base = { spec, lang, i: 0, ans: null, ok: null, right: 0, marks: [], mode: spec.mode, day: today() };
  if (spec.mode === "word") Q = { ...base, where: "quiz-run", title: spec.title, items: wordQuiz(spec.ids ? spec.ids.map(findWord).filter(Boolean) : rangeWords(spec.range, lang), { lang, kind: spec.kind || "mix", count: +spec.count || 10, hear }) };
  else if (spec.mode === "kana") Q = { ...base, where: "quiz-run", title: spec.title, items: kanaQuiz(spec.due ? dueKana() : spec.ids.map(findWord).filter(Boolean), { kind: spec.kind, count: spec.count, hear, learn: !!spec.lesson && !spec.again }) };
  else if (spec.mode === "level") Q = { ...base, where: `${spec.level}-test`, level: spec.level, title: `${levelOf(spec.level).name} 小測驗`, items: levelQuiz(spec.level) };
  else if (spec.mode === "daily") Q = { ...base, where: "daily", title: "今天的練習", items: dailyQuiz(dailyPlan(lang), lang, hear) };
  else Q = { ...base, where: "placement", title: `${LANG_NAME[lang]}程度檢測`, items: placementItems(lang) };
  Q.last = Q.items.length < 2;
}
const goRun = () => { if (location.hash === "#quiz-run") emit("account"); else location.hash = "quiz-run"; };   // 已經在測驗頁就整頁重畫，分頁標題才會一起換
export function startWords(ids, title) { begin({ mode: "word", ids, title }); goRun(); }
/** 五十音：ids 是要考的假名，due 是今天到期的（每一回重新算）；lesson 是一整行，會先看學習卡再考 */
export function startKana(spec) { begin({ mode: "kana", lang: "ja", ...spec }); goRun(); }
export function startLesson(id) { const l = lessonOf(id); startKana({ lesson: l.id, ids: l.words.map(w => w.id), title: `${SCRIPTS[l.script]}：${l.name}` }); }
export const snapshot = () => Q;
export const restore = saved => { if (saved?.items && saved.spec) Q = saved; };

function summary() {
  const total = Q.marks.filter(m => typeof m === "boolean").length, rate = total ? Q.right / total : 0, next = Q.level && nextLevel(Q.level);
  const setLevel = (id, text) => `<button class="pri" data-a="setlevel" data-x="${id}">${text}</button>`;
  if (Q.placed) { const l = levelOf(Q.placed); return { extra: `<p>建議你從這一級開始</p><p class="score small">${l.name}</p><p>${l.can}</p><p>答對 ${Q.right} 題，共 ${total} 題。這是粗略的估計，覺得太簡單或太難，隨時可以換。</p><p class="row">${setLevel(l.id, "設為目前等級")}<a class="btn" href="#${l.id}">看課程內容</a>${l.id === "ja-n5" ? `<a class="btn" href="#kana">先學五十音</a>` : ""}</p>` }; }
  if (Q.mode === "level") return { advice: rate >= .8 ? "這一級掌握得很好。" : rate >= .6 ? "大部分都會了，把答錯的看過再考一次。" : "先回去看單字和文法，再來考一次。", extra: rate >= .8 && next ? `<p class="row">${setLevel(next.id, `進到 ${next.name}`)}</p>` : `<p class="row"><a class="btn" href="#${Q.level}-words">複習單字</a><a class="btn" href="#${Q.level}-grammar">複習文法</a></p>` };
  if (Q.mode === "kana") {
    const l = Q.spec.lesson && lessonOf(Q.spec.lesson), up = l && nextKana(l.script, l.id), good = rate < .7 ? "" : " pri", kata = Q.items.every(q => q.id.startsWith("kana-k-"));
    const on = up ? `<button class="${good}" data-a="lesson" data-x="${up.id}">接著學 ${lessonName(up, l.script)}</button>` : l && !nextKana(l.script) ? `<a class="btn${good}" href="#ja-n5">開始日檢 N5</a>` : "";
    return { advice: rate === 1 ? "全部答對。" : "答錯的假名今天還要再複習一次。", extra: `<p class="row">${on}<a class="btn" href="#${kata ? "kana-kata" : "kana"}">回五十音表</a></p>` };
  }
  if (Q.mode === "daily") return { advice: `今天的練習完成了，已經連續練習 ${streak()} 天。` };
  return { advice: rate === 1 ? "全部答對。" : "答錯的字今天還會再出現。" };
}
function paint(fresh) {
  const box = $("quiz"); if (!box || !Q) return; trace.unmount();
  if (Q.over) { swap(box, view.result(Q, summary())); box.focus({ preventScroll: true }); box.scrollIntoView({ block: "nearest" }); return; }
  swap(box, view.question(Q)); const q = Q.items[Q.i], w = wordOf(q);
  if (Q.ans !== null) { const n = $("qnext"); n?.focus({ preventScroll: true }); n?.scrollIntoView({ block: "nearest" }); return; }
  if (!fresh) return;
  if (q.k === "spell" || q.k === "ktype") $("sp").focus({ preventScroll: true }); else box.focus({ preventScroll: true });
  if (box.getBoundingClientRect().top < 0) box.scrollIntoView();
  if (w && q.k === "learn") trace.mount(w);
  if (w && ["hear", "khear", "learn"].includes(q.k)) auto(q.lang, () => sayWord(w, q.lang));
}
function answer(value, ok) {
  if (!Q || Q.ans !== null || Q.over) return; const q = Q.items[Q.i], w = wordOf(q);
  Q.ans = value; Q.ok = ok; Q.marks[Q.i] = ok; if (ok) Q.right++;
  const missed = ok && Q.items.some((x, k) => k < Q.i && x.id === q.id && Q.marks[k] === false);   // 同一回前面答錯過的字，今天還要再複習，這次答對先不升級
  if (w && !missed) grade(w, ok, q.lang); else practised(); if (w) auto(q.lang, () => sayWord(w, q.lang));
  if (Q.mode === "placement") { Q.level_now = placed(Q.items, Q.marks, Q.lang); Q.last = !!Q.level_now; } else Q.last = Q.i + 1 >= Q.items.length;
  paint();
}
function next() {
  if (Q.i + 1 < Q.items.length && !(Q.mode === "placement" && Q.level_now)) { Q.i++; Q.ans = null; Q.ok = null; Q.last = Q.i + 1 >= Q.items.length; return paint(true); }
  Q.over = true; if (Q.mode === "placement") Q.placed = Q.level_now || placed(Q.items, Q.marks, Q.lang) || levelsOf(Q.lang)[0].id;
  const total = Q.marks.filter(m => typeof m === "boolean").length;
  if (total) saveTest({ kind: Q.mode, level: Q.level || Q.placed || "", lang: Q.lang, title: Q.placed ? `程度檢測：${levelOf(Q.placed).name}` : Q.title, right: Q.right, total });
  paint();
}
const crumb = () => Q.mode === "kana" ? [HOME, KANA, [Q.title]] : Q.mode === "level" ? [HOME, ["分級課程", "#levels"], [levelOf(Q.level).name, "#" + Q.level], ["小測驗"]] : Q.mode === "word" ? [HOME, QUIZ, [Q.title]] : [HOME, [Q.title]];
function play() {
  // 沒有題目可出（例如到期的字剛好練完了）就說明原因，不要留下空白卡片
  if (!Q.items.length) return Q.mode === "daily" ? daily.show() : swap($("page"), view.intro({ title: Q.title, crumb: crumb(), text: ["這個範圍現在沒有要考的字了。"], buttons: `<a class="btn pri" href="#${Q.mode === "kana" ? "kana-test" : "quiz"}">換一個範圍</a>` }));
  swap($("page"), view.frame(Q.title, crumb(), Q.level && levelOf(Q.level).color)); paint(true);
}
const going = where => Q && Q.where === where && !Q.over && Q.items.length && Q.lang === S.lang;

const answering = {
  key(e) { const q = Q && !Q.over && Q.ans === null && Q.items[Q.i]; if (q?.opts && /^[1-4]$/.test(e.key) && q.opts[e.key - 1] != null) answer(+e.key - 1, +e.key - 1 === q.a); },
  submit(form) { if (form.id !== "spell") return; const text = $("sp").value.trim(); if (text) answer(text, spelled(Q.items[Q.i], text)); },
  change: trace.change, leave: trace.unmount,
  actions: {
    ...trace.actions, lesson(b) { startLesson(b.dataset.x); },
    opt(b) { answer(+b.dataset.x, +b.dataset.x === Q.items[Q.i].a); }, skip() { answer("", false); }, next,
    hear() { const q = Q.items[Q.i]; sayWord(wordOf(q), q.lang); },
    sayex(b) { say(plain(findWord(b.dataset.x).ex), "ja", { rate: .85 }); },
    again() { const old = Q; begin(old.spec.lesson ? { ...old.spec, again: true } : old.spec); if (Q.items.length) return play(); Q = old; toast(old.mode === "daily" ? "今天要練的字都練完了。" : "這個範圍的字都複習完了，換一個範圍再考。"); },
    "again-wrong"() { const ids = Q.items.filter((q, i) => Q.marks[i] === false && q.id).map(q => q.id); begin({ mode: Q.mode === "kana" ? "kana" : "word", ids: [...new Set(ids)], count: 40, title: "只練答錯的", lang: Q.lang }); goRun(); }
  }
};

/** 測驗首頁：設定單字測驗、選等級小測驗 */
export const setup = {
  section: "quiz", title: "測驗",
  show() {
    const lang = S.lang, due = dueWords(lang).length, item = d => [d.id, `${d.name}（${inLang(d.words, lang).length}）`], own = myDecks().filter(d => inLang(d.words, lang).length);
    const ranges = [["複習", [["due", `今天該複習（${due}）`]]], ["分級單字", levelsOf(lang).filter(l => levelData(l.id)).map(l => [l.id, `${l.name}（${levelData(l.id).words.length}）`])], ["生活主題", themes().map(item)], ...(own.length ? [["我的單字本", own.map(item)]] : []), ["全部", [["all", `全部單字（${allWords(lang).length}）`]]]];
    if (!ranges.some(r => r[1].some(x => x[0] === pick.range)) || (pick.range === "due" && !due)) pick.range = due ? "due" : myLevel(lang);
    if (pick.kind === "hear" && !canSay(lang)) pick.kind = "mix";
    swap($("page"), view.setup({ lang, ranges, setup: pick, due, canHear: canSay(lang), levels: levelsOf(lang).map(level => ({ level, best: bestTest(level.id) })) }));
  },
  refresh(kind) { if (["items", "prog", "voice"].includes(kind) && document.activeElement?.tagName !== "SELECT") this.show(); },
  change(t) { if (t.dataset.c === "setup") pick[t.id.slice(3)] = t.value; },
  actions: { begin() {
    const range = $("qz-range"), title = range.selectedOptions[0].text.replace(/（\d+）$/, ""); if (!rangeWords(pick.range, S.lang).some(w => w.zh)) { range.focus(); return $("qz-note").textContent = pick.range === "due" ? "今天沒有要複習的字，換一個範圍就能開始。" : "這個範圍還沒有可以考的字，換一個範圍試試。"; }
    begin({ mode: "word", range: pick.range, kind: pick.kind, count: pick.count, title }); location.hash = "quiz-run";
  } }
};
export const run = { ...answering, get section() { return Q?.mode === "kana" ? "kana" : "quiz"; }, title: () => Q?.title || "測驗", lang: () => Q?.lang, translate: () => "quiz", show() { if (!Q || Q.where !== "quiz-run" || !Q.items.length) { location.replace("#quiz"); return; } play(); } };

let level = "";
export const levelTest = {
  ...answering, section: "levels", title: p => `${levelOf(p.level).name} 小測驗`, lang: p => levelOf(p.level).lang, translate: (p, lang) => `${myLevel(lang)}-test`,
  show(p) {
    level = p.level; const l = levelOf(level), best = bestTest(level); if (!levelData(level)) return swap($("page"), failed()); if (going(`${level}-test`)) return play();
    swap($("page"), view.levelIntro({ level: l, best, count: levelData(level).questions.length }));
  },
  actions: { ...answering.actions, begin() { begin({ mode: "level", level, lang: levelOf(level).lang }); play(); } }
};
export const daily = {
  ...answering, section: "home", title: "今天的練習",
  show() {
    if (going("daily") && Q.day === today()) return play(); const plan = dailyPlan(), n = plan.fresh.length + plan.due.length, done = doneToday();
    if (n && !done) { begin({ mode: "daily" }); return play(); }
    if (!n && !done && !levelData(myLevel())) return swap($("page"), failed());
    const l = levelOf(myLevel()), up = nextLevel(l.id), spent = !!levelData(l.id) && !plan.fresh.length;   // spent：這一級沒有新字了
    swap($("page"), view.intro({ title: done ? "今天的練習做完了" : "今天沒有要練習的字", crumb: [HOME, ["今天的練習"]],
      text: [done ? `已經連續練習 ${streak()} 天。${spent ? `${l.name} 的單字都學過了，之後只會複習到期的字。${up ? "想學新的字，可以進到下一級。" : ""}` : "明天會有新的字，也會考你今天學的。"}` : `${l.name} 的單字都學過了，也沒有到期要複習的字。`],
      buttons: `${n ? `<button class="pri" data-a="begin">再練一回</button>` : ""}<a class="btn" href="#${l.id}-song">聽這一級的歌</a><a class="btn" href="#${l.id}-test">做小測驗</a>${spent && up ? `<a class="btn" href="#${up.id}">看下一級</a>` : ""}` }));
  },
  actions: { ...answering.actions, begin() { begin({ mode: "daily" }); play(); } }
};
export const placement = {
  ...answering, section: "levels", title: "程度檢測",
  show() {
    if (going("placement")) return play(); const lang = S.lang, other = lang === "ja" ? "en" : "ja";
    if (levelsOf(lang).some(l => !levelData(l.id))) return swap($("page"), failed());   // 少了哪一級都會測不準
    swap($("page"), view.intro({ title: `${LANG_NAME[lang]}程度檢測`, crumb: [HOME, ["分級課程", "#levels"], ["程度檢測"]],
      text: ["從最簡單的一級開始，每一級 3 題。同一級錯兩題就停，最多 15 題，大約 5 分鐘。", "不會的題目請按「不知道」，用猜的會測不準。"], buttons: `<button class="pri" data-a="begin">開始</button><button data-a="lang" data-x="${other}">改測${LANG_NAME[other]}</button>` }));
  },
  actions: { ...answering.actions, begin() { begin({ mode: "placement" }); play(); } }
};
