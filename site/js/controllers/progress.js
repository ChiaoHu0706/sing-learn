// Controller：學習紀錄、使用說明
import { $, swap } from "../views/ui.js";
import * as view from "../views/progress.js";
import { S } from "../models/store.js";
import { levelsOf } from "../models/catalog.js";
import { levelProgress, streak, tests, upcoming, mastery, dueKana } from "../models/learner.js";
import { KANA, SCRIPTS, isKana } from "../models/kana.js";
import { otherLang } from "../models/language.js";

const NAME = { ja: "日文", en: "英文" }, DAY = "日一二三四五六";
export const progress = {
  section: "progress", title: "學習紀錄",
  show() {
    const marks = [...Object.entries(S.prog.ja).filter(([id]) => !isKana(id)).map(x => x[1]), ...Object.values(S.prog.en)], kana = mastery(KANA, "ja").seen, done = tests(), a = upcoming("ja"), b = upcoming("en"), day = new Date().getDay();
    swap($("page"), view.progress({
      days: streak(), total: marks.length, solid: marks.filter(m => m[0] >= 3).length, tests: done, kana, kanaDue: dueKana().length, empty: !marks.length && !done.length && !kana,
      week: a.map((n, i) => ({ n: n + b[i], label: i ? "週" + DAY[(day + i) % 7] : "今天" })),
      ladders: [S.lang, otherLang(S.lang)].map(l => ({ title: NAME[l], kana: l === "ja" && Object.keys(SCRIPTS).map(s => ({ id: s === "h" ? "kana" : "kana-kata", mark: s === "h" ? "あ" : "ア", name: SCRIPTS[s], percent: mastery(KANA.filter(w => w.script === s), "ja").percent })), rows: levelsOf(l).map(level => ({ level, progress: levelProgress(level.id, l) })) }))
    }));
  },
  refresh(kind) { if (kind === "prog" || kind === "items") this.show(); }
};
export const guide = { section: "guide", title: "使用說明", early: true, show() { swap($("page"), view.guide()); } };
