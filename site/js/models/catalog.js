// Model：教材目錄。等級、主題單字、歌曲，加上使用者自己做的教材。
import { THEMES, SONGS, GLOSS, STOP } from "./library.js";
import { S, emit } from "./store.js";
import { KANA_SONG, SONG, isKana, kanaOf } from "./kana.js";

// 等級說明是這個網站的整理。JLPT 沒有公布官方單字表，多益也沒有各分數的官方字表，所以是「參考分級」。
export const LEVELS = [
  { id: "ja-n5", lang: "ja", mark: "N5", name: "日檢 N5", step: "入門", color: "#ffb9ca", can: "認得五十音之後，從最常用的字開始，看懂招牌、時間和簡短的自我介紹。" },
  { id: "ja-n4", lang: "ja", mark: "N4", name: "日檢 N4", step: "基礎", color: "#ffc58f", can: "能聊日常話題，看懂用基本漢字寫的短文，聽懂稍慢的對話。" },
  { id: "ja-n3", lang: "ja", mark: "N3", name: "日檢 N3", step: "中級", color: "#cdc3ff", can: "能處理大部分的生活場合，抓到新聞標題和一般文章的重點。" },
  { id: "ja-n2", lang: "ja", mark: "N2", name: "日檢 N2", step: "中高級", color: "#8fd6f5", can: "看懂報章和說明文，聽懂自然語速的對話，可以在日本職場使用。" },
  { id: "ja-n1", lang: "ja", mark: "N1", name: "日檢 N1", step: "高級", color: "#ff9a80", can: "讀得懂論述和評論，掌握細微語氣，用正式的說法表達。" },
  { id: "en-orange", lang: "en", mark: "橘", name: "多益橘色", range: "10–215", step: "入門", color: "#ffab5e", can: "認識最常用的生活和工作單字，看懂短句和簡單指示。" },
  { id: "en-brown", lang: "en", mark: "棕", name: "多益棕色", range: "220–465", step: "基礎", color: "#dcae86", can: "應付購物、旅行、約時間，看懂簡單的公告和便條。" },
  { id: "en-green", lang: "en", mark: "綠", name: "多益綠色", range: "470–725", step: "中級", color: "#86d3a4", can: "處理開會、下訂單、寄貨和一般工作信件。" },
  { id: "en-blue", lang: "en", mark: "藍", name: "多益藍色", range: "730–855", step: "中高級", color: "#8fc0ff", can: "看懂合約、預算和正式書信，能參與工作討論。" },
  { id: "en-gold", lang: "en", mark: "金", name: "多益金色", range: "860–990", step: "高級", color: "#ffd84d", can: "分辨相近用字的差別，精準使用正式的商務英文。" }
];
export const levelsOf = lang => LEVELS.filter(l => l.lang === lang);
export const levelOf = id => LEVELS.find(l => l.id === id);
export const myLevel = (lang = S.lang) => S.profile.level[lang] || levelsOf(lang)[0].id;
export const nextLevel = id => { const l = levelOf(id), a = levelsOf(l.lang); return a[a.indexOf(l) + 1]; };

// ── 分級教材檔 data/<id>.json，用到才載入 ──
const files = {}, waiting = {};
export const UNIT = 10;
export const levelData = id => files[id] || null;
export function loadLevel(id) {
  if (files[id]) return Promise.resolve(files[id]);
  return waiting[id] ||= fetch(`data/${id}.json`).then(r => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.json(); }).then(d => {
    const { lang } = levelOf(id);
    d.words = d.words.map((w, i) => ({ id: `${id}-${i + 1}`, level: id, pos: w.pos, zh: w.zh, exZh: w.exZh, base: 1, ...(lang === "ja" ? { ja: w.w, kana: w.r, exJa: w.ex } : { en: w.w, ipa: w.r, exEn: w.ex }) }));
    index = null; return files[id] = d;
  }).catch(e => { delete waiting[id]; throw e; });
}
export const loadAll = () => Promise.allSettled(LEVELS.map(l => loadLevel(l.id))).then(r => { emit("catalog"); return r; });

// ── 單字本 ──
const THEME_DECKS = THEMES.map(([id, name, text]) => ({ id, name, kind: "theme", words: text.trim().split("\n").map((row, i) => {
  const [en, ipa, ja, kana, zh, exEn, exJa, exZh] = row.split("|"); return { id: `${id}-${i}`, en, ipa, ja, kana, zh, exEn, exJa, exZh, base: 1 }; }) }));
export const themes = () => THEME_DECKS;
export const myDecks = () => Object.values(S.decks).sort((a, b) => (a.at || 0) - (b.at || 0));
export function deckOf(id) {
  if (levelOf(id)) return files[id] ? { id, name: `${levelOf(id).name} 單字`, kind: "level", words: files[id].words } : null;
  const [, base, unit] = id.match(/^(.*?)-(\d+)$/) || [];     // ja-n5-2 是 N5 的第 2 課
  if (levelOf(base)) { const words = files[base]?.words.slice((unit - 1) * UNIT, unit * UNIT); return words?.length ? { id, name: `${levelOf(base).name} 第 ${+unit} 課`, kind: "level", level: base, words } : null; }
  return THEME_DECKS.find(d => d.id === id) || own(S.decks, id);
}
/** 只拿自己放進去的內容，網址亂打也不會拿到 Object 內建的屬性 */
const own = (o, id) => Object.hasOwn(o, id) ? o[id] : null;
export const songOf = id => own(S.songs, id);
export const inLang = (words, lang = S.lang) => words.filter(w => w[lang]);
const filled = w => Object.fromEntries(Object.entries(w).filter(([, v]) => v));
/** 目前載入的所有單字，同一個 id 只出現一次。收藏的內建單字：沒改過的只拿來補空欄位，改過的以使用者的為準 */
export function allWords(lang) {
  const seen = new Map();
  for (const d of [...THEME_DECKS, ...LEVELS.map(l => files[l.id]).filter(Boolean), ...myDecks()]) for (const w of d.words) { const b = seen.get(w.id); seen.set(w.id, !b ? w : w.edited ? { ...b, ...filled(w) } : { ...filled(w), ...filled(b) }); }
  const all = [...seen.values()]; return lang ? inLang(all, lang) : all;
}
export const findWord = id => isKana(id) ? kanaOf(id) : allWords().find(w => w.id === id);

let index = null;
/** 用字面查內建單字 */
export function lookup(text, lang) {
  index ||= ["en", "ja"].reduce((m, l) => { m[l] = new Map(); for (const d of [...THEME_DECKS, ...Object.values(files)]) for (const w of d.words) if (w[l]) { const k = l === "en" ? w.en.toLowerCase() : w.ja; if (!m[l].has(k)) m[l].set(k, w); } return m; }, {});
  return index[lang].get(lang === "en" ? String(text).toLowerCase() : text);
}
export const byMeaning = zh => THEME_DECKS.flatMap(d => d.words).find(w => w.zh === zh || w.zh.replace(/（.*?）/g, "") === zh);
export const gloss = (text, lang) => GLOSS[lang][lang === "en" ? text.toLowerCase() : text] || lookup(text, lang)?.zh || "";
export const isMinor = text => STOP.has(text.toLowerCase());

// ── 歌曲 ──
const BOTH = { sun: ["ja-n5", "en-orange"], lunch: ["ja-n5", "en-orange"], rain: ["ja-n4", "en-brown"], train: ["ja-n4", "en-brown"] };
export const bothSong = id => SONGS.find(s => s.id === id);
/** 歌單。id 同時是網址的 # 名稱 */
export function songList(lang) {
  const both = l => SONGS.map(s => ({ id: `song-${s.id}`, title: s[l].t, zh: s.zh, scene: s.scene, lang: l, level: BOTH[s.id][l === "ja" ? 0 : 1], kind: "both" }));
  const graded = LEVELS.filter(l => files[l.id]?.song).map(l => { const s = files[l.id].song; return { id: `${l.id}-song`, title: s.title, zh: s.zh, scene: s.scene, lang: l.lang, level: l.id, kind: "level" }; });
  const kana = [{ id: KANA_SONG, title: SONG.title, zh: SONG.zh, scene: SONG.scene, lang: "ja", level: "ja-n5", kind: "kana" }];
  const mine = Object.values(S.songs).sort((a, b) => (b.at || 0) - (a.at || 0)).map(s => ({ id: s.id, title: s.title, zh: "我的歌", scene: "record", lang: s.lang, kind: "mine" }));
  const order = LEVELS.map(l => l.id), pick = lang ? [lang] : ["ja", "en"];
  return [...pick.flatMap(both), ...graded, ...kana, ...mine].filter(s => !lang || s.lang === lang).sort((a, b) => (a.level ? order.indexOf(a.level) : 99) - (b.level ? order.indexOf(b.level) : 99));
}
