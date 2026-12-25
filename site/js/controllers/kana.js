// Controller：五十音（平假名表、片假名表、讀音規則、練習）
import { $, swap } from "../views/ui.js";
import * as view from "../views/kana.js";
import * as trace from "./trace.js";
import { startKana, startLesson } from "./quiz.js";
import { KANA, LESSONS, LOOK, RULES, SCRIPTS, GROUPS, kanaOf, rowsOf, lessonOf } from "../models/kana.js";
import { mastery, strength, isSeen, dueKana, nextLesson, nextKana } from "../models/learner.js";
import { plain } from "../models/language.js";
import { say, sayWord, auto, canSay } from "../services/speech.js";

const base = { section: "kana", lang: () => "ja", translate: () => "levels" };
const wide = matchMedia("(min-width:960px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
let script = "h", cur = null, romaji = true, jump = false;    // script：現在這張表；cur：打開的假名；jump：從另一張表跳過來看同一個音
const last = {};                                              // 每張表上次看到哪個字

const all = () => KANA.filter(w => w.script === script);
const status = () => ({ script, stats: mastery(all(), "ja"), lesson: nextKana(script), due: dueKana().length });
const mark = w => isSeen(w, "ja") ? strength(w, "ja") : -1;
const cells = () => [...document.querySelectorAll("#kana-chart button.kc")];
const cellOf = id => cells().find(b => b.dataset.x === id);
const aim = b => cells().forEach(x => { x.tabIndex = x === b ? 0 : -1; });   // 整張表只佔一個 Tab 停留點，表內用方向鍵移動

/** 打開一個假名：寬螢幕放在表格右邊，窄螢幕插在那一行下面 */
function open(id, { speak = true } = {}) {
  const w = kanaOf(id), b = cellOf(id); if (!w || !b) return; const top = b.getBoundingClientRect().top, list = all(), i = list.indexOf(w);
  close(); cur = w; last[script] = id; b.setAttribute("aria-expanded", "true"); aim(b);
  const box = document.createElement("div"); box.innerHTML = view.panel(w, { lesson: lessonOf(w.row), prev: list[i - 1], next: list[i + 1] }); const panel = box.firstElementChild; put(panel, b); trace.mount(w);
  if (!wide.matches) { scrollBy(0, b.getBoundingClientRect().top - top); const over = panel.getBoundingClientRect().bottom + 12 - innerHeight; if (speak && over > 0) scrollBy({ top: Math.min(over, b.getBoundingClientRect().top - 8), behavior: calm.matches ? "auto" : "smooth" }); }
  if (speak) auto("ja", () => sayWord(w, "ja"));
}
const put = (panel, b) => wide.matches ? $("kana-side").replaceChildren(panel) : b.closest(".krow").after(panel);
function close() { trace.unmount(); $("k-panel")?.remove(); if (cur) cellOf(cur.id)?.setAttribute("aria-expanded", "false"); cur = null; }
wide.addEventListener("change", () => { const p = $("k-panel"), b = cur && cellOf(cur.id); if (p && b) put(p, b); else if (wide.matches && $("kana-chart")) open(last[script] || cells()[0].dataset.x, { speak: false }); });

const chart = (kind, tab) => ({
  ...base, title: SCRIPTS[kind],
  show() {
    script = kind; cur = null; const groups = Object.keys(GROUPS).map(id => ({ id, rows: rowsOf(kind, id).map(r => r.cells.map(w => ({ w, n: w ? mark(w) : -1 }))) })).filter(g => g.rows.length);
    swap($("page"), view.chart({ tab, groups, romaji, ...status() })); aim(cells()[0]);
    const id = last[kind]; if (jump || wide.matches) open(id || nextLesson(kind)?.words[0].id || cells()[0].dataset.x, { speak: false });
    if (jump) setTimeout(() => cellOf(id)?.scrollIntoView({ block: wide.matches ? "center" : "start" })); jump = false;   // 換頁會先捲回最上面，之後再捲到那個字
  },
  leave() { trace.unmount(); cur = null; },
  refresh(what) { if (what !== "prog") return; swap($("kana-now"), view.now(status())); cells().forEach(b => { b.querySelector(".kn").innerHTML = view.level(mark(kanaOf(b.dataset.x))); }); },
  change(t) { if (t.id === "k-roma") { romaji = t.checked; $("kana-chart").classList.toggle("mute", !romaji); } else trace.change(t); },
  key(e) {
    const b = e.target.closest?.("button.kc"), list = cells(), i = list.indexOf(b); if (i < 0 || !/^Arrow/.test(e.key)) return; let to = null; e.preventDefault();
    if (e.key === "ArrowLeft") to = list[i - 1]; else if (e.key === "ArrowRight") to = list[i + 1];
    else { const at = b.getBoundingClientRect(), up = e.key === "ArrowUp", far = x => { const r = x.getBoundingClientRect(); return Math.abs(r.top - at.top) * 100 + Math.abs(r.left + r.width / 2 - at.left - at.width / 2); }; to = list.filter(x => { const d = x.getBoundingClientRect().top - at.top; return up ? d < -5 : d > 5; }).sort((x, y) => far(x) - far(y))[0]; }
    if (to) { aim(to); to.focus(); }
  },
  actions: {
    ...trace.actions,
    cell(b) { if (cur?.id === b.dataset.x && !wide.matches) return close(); open(b.dataset.x); },
    step(b) { const side = b.nextElementSibling?.dataset.a === "step" ? 0 : 1; open(b.dataset.x); const to = document.querySelectorAll('#k-panel [data-a="step"]'); (to[side].disabled ? to[1 - side] : to[side])?.focus({ preventScroll: true }); },
    shut() { const b = cur && cellOf(cur.id); close(); b?.focus({ preventScroll: true }); },
    hear() { sayWord(cur, "ja"); }, sayex(b) { say(plain(kanaOf(b.dataset.x).ex), "ja", { rate: .85 }); },
    twin() { const other = KANA.find(w => w.ja === cur.other), to = other.script; last[to] = other.id; jump = true; location.hash = to === "h" ? "kana" : "kana-kata"; },
    lesson(b) { startLesson(b.dataset.x); }, due() { startKana({ due: true, count: view.ROUND, title: "五十音複習" }); }
  }
});
export const hiragana = chart("h", "kana"), katakana = chart("k", "kana-kata");

export const rules = {
  ...base, title: "讀音規則", early: true, show() { swap($("page"), view.rules()); },
  actions: {
    saybeat(b) { const [i, k] = b.dataset.x.split(","); say(RULES[i].beats[k], "ja", { rate: .7 }); },
    sayrule(b) { const [i, k] = b.dataset.x.split(","); say(plain(RULES[i].ex[k][0]), "ja", { rate: .85 }); },
    saykana(b) { const [s, ja] = b.dataset.x; sayWord(KANA.find(w => w.script === s && w.ja === ja), "ja"); }
  }
};

// ── 練習 ──
const pick = { range: "", kind: "mix", count: "10", script: "h" };
const inRange = id => {
  if (id === "due") return dueKana(); if (id === "seen") return KANA.filter(w => isSeen(w, "ja")); if (id === "all") return KANA;
  const [s, group] = id.split("-"); return KANA.filter(w => w.script === s && (group === "all" || (group === "look" ? LOOK[s].some(([set]) => set.includes(w.ja)) : w.group === group)));
};
export const test = {
  ...base, title: "五十音練習", early: true,
  show() {
    const n = id => inRange(id).length, due = n("due"), seen = n("seen"), groups = s => [...Object.keys(GROUPS).filter(g => n(`${s}-${g}`)).map(g => [`${s}-${g}`, `${SCRIPTS[s]}${GROUPS[g].name}（${n(`${s}-${g}`)}）`]), [`${s}-look`, `容易看錯的${SCRIPTS[s]}（${n(`${s}-look`)}）`], [`${s}-all`, `全部${SCRIPTS[s]}（${n(`${s}-all`)}）`]];
    if (!pick.range || !n(pick.range)) pick.range = due ? "due" : seen ? "seen" : "h-seion"; const canHear = canSay("ja"); if (pick.kind === "khear" && !canHear) pick.kind = "mix";
    const lessons = Object.keys(GROUPS).map(id => ({ id, items: LESSONS.filter(l => l.script === pick.script && l.group === id).map(lesson => ({ lesson, stats: mastery(lesson.words, "ja") })) })).filter(g => g.items.length);
    swap($("page"), view.test({ fresh: !seen, ranges: [["複習", [["due", `今天該複習（${due}）`], ["seen", `學過的（${seen}）`]]], ["平假名", groups("h")], ["片假名", groups("k")], ["兩種一起", [["all", `全部（${KANA.length}）`]]]], pick, canHear, script: pick.script, lessons }));
  },
  refresh(kind) { if (["prog", "voice"].includes(kind) && document.activeElement?.tagName !== "SELECT") this.show(); },
  change(t) { if (t.id.startsWith("kt-")) pick[t.id.slice(3)] = t.value; },
  actions: {
    script(b) { pick.script = b.dataset.x; test.show(); }, lesson(b) { startLesson(b.dataset.x); },
    begin() {
      const words = inRange(pick.range), title = $("kt-range").selectedOptions[0].text.replace(/（\d+）$/, "");
      if (!words.length) { $("kt-range").focus(); return $("kt-note").textContent = pick.range === "due" ? "今天沒有要複習的假名，換一個範圍就能開始。" : "還沒有學過的假名，先選一行來學。"; }
      startKana({ ...(pick.range === "due" ? { due: true } : { ids: words.map(w => w.id) }), kind: pick.kind, count: +pick.count, title: `五十音：${title}` });
    }
  }
};
