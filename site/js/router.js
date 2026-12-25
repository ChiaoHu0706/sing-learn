// 路由：網址的 # 名稱 → 哪個 Controller 處理、帶什麼參數
import { levelOf, LEVELS } from "./models/catalog.js";
import { S } from "./models/store.js";
import home from "./controllers/home.js";
import { levels, overview, grammar } from "./controllers/levels.js";
import { library as songs, song } from "./controllers/song.js";
import { library as words, deck } from "./controllers/words.js";
import { setup as quiz, run, levelTest, daily, placement } from "./controllers/quiz.js";
import { hub as make, song as makeSong, words as makeWords } from "./controllers/make.js";
import { progress, guide } from "./controllers/progress.js";
import { hiragana, katakana, rules, test as kanaTest } from "./controllers/kana.js";

const PAGES = { home, levels, kana: hiragana, "kana-kata": katakana, "kana-rules": rules, "kana-test": kanaTest, songs, words, quiz, "quiz-run": run, daily, placement, make, "make-song": makeSong, "make-words": makeWords, progress, guide };
const LEVEL_TABS = { "": overview, words: deck, grammar, song, test: levelTest };

export function resolve(hash) {
  const id = hash.replace(/^#/, "") || "home";
  if (Object.hasOwn(PAGES, id)) return { id, page: PAGES[id], params: {} };
  const m = id.match(/^((?:ja|en)-[a-z0-9]+)(?:-(words|grammar|song|test))?(?:-(\d+))?$/);
  if (m && levelOf(m[1]) && (!m[3] || m[2] === "words")) return { id, page: LEVEL_TABS[m[2] || ""], params: { level: m[1], unit: +(m[3] || 1), id: m[2] === "song" ? id : `${m[1]}-${m[3] || 1}` } };
  if (/^(song|ws)-/.test(id)) return { id, page: song, params: { id } };
  if (/^deck-/.test(id)) return { id, page: deck, params: { get id() { return Object.hasOwn(S.decks, id) ? id : id.slice(5); } } };   // 用到時才查：自製單字本可能晚一點才從雲端下來
  return { id: "home", page: home, params: {} };
}
/** 給測試用：所有不需要參數就能開的網址 */
export const everyRoute = () => [...Object.keys(PAGES), ...LEVELS.flatMap(l => Object.keys(LEVEL_TABS).map(t => l.id + (t && "-" + t)))];
