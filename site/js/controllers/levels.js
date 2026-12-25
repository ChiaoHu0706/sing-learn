// Controller：分級課程（列表、單一等級、文法）
import { $, swap, failed } from "../views/ui.js";
import * as view from "../views/levels.js";
import { S } from "../models/store.js";
import { levelOf, levelsOf, levelData, myLevel, nextLevel } from "../models/catalog.js";
import { levelProgress, isRead, setRead, practised, mastery } from "../models/learner.js";
import { KANA } from "../models/kana.js";
import { otherLang, plain } from "../models/language.js";
import { say } from "../services/speech.js";

const GROUP = {
  ja: { title: "日文：日本語能力試驗", note: "日檢分成五級，N5 最簡單，N1 最難。" },
  en: { title: "英文：多益分數", note: "照多益證書的五個顏色分級，從 10 分到 990 分。" }
};
export const levels = {
  section: "levels", title: "分級課程",
  show() { swap($("page"), view.levels([S.lang, otherLang(S.lang)].map(lang => ({ ...GROUP[lang], kana: lang === "ja" && mastery(KANA, "ja"), rows: levelsOf(lang).map(level => ({ level, progress: levelProgress(level.id, lang), mine: level.id === myLevel(lang) })) })))); },
  refresh(kind) { if (kind === "prog") this.show(); }
};

/** 同一個等級的各分頁：語言跟著等級走，切換語言時換到另一種語言的同一個分頁 */
const tab = suffix => ({ section: "levels", lang: p => levelOf(p.level).lang, translate: (p, lang) => myLevel(lang) + suffix });
let params = null;

export const overview = {
  ...tab(""), title: p => levelOf(p.level).name,
  show(p) { params = p; const level = levelOf(p.level), data = levelData(p.level); if (!data) return swap($("page"), failed());
    swap($("page"), view.level({ level, data, progress: levelProgress(p.level, level.lang), mine: myLevel(level.lang) === p.level, next: nextLevel(p.level) })); },
  refresh(kind) { if (kind === "prog") this.show(params); }
};

export const grammar = {
  ...tab("-grammar"), title: p => `${levelOf(p.level).name} 文法`,
  show(p) { params = p; const level = levelOf(p.level), data = levelData(p.level); if (!data) return swap($("page"), failed());
    swap($("page"), view.grammar({ level, data, read: data.grammar.map((_, i) => isRead(p.level, i)) })); },
  refresh(kind) { if (kind === "prog") this.show(params); },
  change(t) { if (t.dataset.c === "read") { setRead(params.level, +t.dataset.x, t.checked); if (t.checked) practised(); } },
  actions: { sayex(b) { const [i, k] = b.dataset.x.split(","), l = levelOf(params.level); say(plain(levelData(l.id).grammar[i].ex[k][0]), l.lang, { rate: .85 }); } }
};
