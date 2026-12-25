// Controller：首頁
import { $, swap } from "../views/ui.js";
import * as view from "../views/home.js";
import { drawNotes, placeBird } from "../views/song.js";
import { S } from "../models/store.js";
import { levelOf, levelsOf, myLevel, songList, themes } from "../models/catalog.js";
import { levelProgress, dailyPlan, streak, doneToday, mastery, dueKana } from "../models/learner.js";
import { KANA } from "../models/kana.js";
import { buildScore } from "../models/score.js";
import { otherLang } from "../models/language.js";

const NAME = { ja: "日文：日檢 N5 到 N1", en: "英文：多益 10 到 990 分" };
let watch = null;
const base = script => mastery(KANA.filter(w => w.script === script && w.group === "seion"), "ja");

export default {
  section: "home", title: "", early: true,
  show() {
    const lang = S.lang, level = levelOf(myLevel()), all = songList(lang).filter(s => s.kind !== "mine"), at = Math.max(0, all.findIndex(s => s.level === level.id)), near = [...all.slice(at), ...all.slice(0, at)];
    const song = near.find(s => s.kind === "level" && s.level === level.id) || near[0];
    const kana = { h: base("h").seen, k: base("k").seen, total: base("h").total, due: dueKana().length, any: Object.keys(S.prog.ja).length > 0 };   // any：日文完全沒有進度的人，可能連假名都還不認得
    swap($("page"), view.home({
      lang, level, song, progress: levelProgress(level.id, lang), plan: dailyPlan(), days: streak(), done: doneToday(), songs: near.filter(s => s !== song).slice(0, 4), themes: themes(), kana: lang === "ja" && kana,
      ladders: [lang, otherLang(lang)].map(l => ({ title: NAME[l], mine: myLevel(l), kana: l === "ja" && kana, levels: levelsOf(l).map(x => ({ level: x, progress: levelProgress(x.id, l) })) }))
    }));
    const svg = $("hero-notes"), score = svg && buildScore(song.id); if (!score) return;
    const draw = () => { const { clientWidth: width, clientHeight: height } = svg; if (!width) return; const g = drawNotes(svg, score, 0, 0, { width, height, top: .3, bottom: 104 }); placeBird(svg, g, 0, 0, true); svg.querySelector(".n")?.classList.add("cur"); };
    watch = new ResizeObserver(draw); watch.observe(svg);
  },
  leave() { watch?.disconnect(); },
  refresh(kind) { if (["catalog", "items", "prog"].includes(kind)) { this.leave(); this.show(); } }
};
