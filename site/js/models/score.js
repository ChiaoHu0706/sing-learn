// Model：把歌曲資料變成樂譜（每一句的字、音節、音符、伴奏、朗讀時間點）
import { S } from "./store.js";
import { LANG_NAME, mora, syllables, hasKanji, roma } from "./language.js";
import { bothSong, levelOf, levelData, deckOf, gloss, isMinor, songOf } from "./catalog.js";
import { KANA_SONG, SONG, kata } from "./kana.js";

const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => PITCH[name[0]] + 12 * (+name.at(-1) + 1);
const CHORD = { C: [48, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69], Dm: [50, 62, 65, 69], Em: [40, 59, 64, 67] };
const SCALE = [60, 62, 64, 67, 69, 72, 74];
const PUNCT = /[、。，,.!?！？…」）)]+$/;
const rnd = seed => (seed * 9301 + 49297) % 233280;

/** 歌詞的一個詞：t 原文、r 讀音、p 標點、z 意思、sy 音節 */
function token(raw, lang, table) {
  const p = (raw.match(PUNCT) || [""])[0], body = raw.slice(0, raw.length - p.length);
  if (lang === "en") { const t = body.replace(/·/g, ""); return { t, r: "", p, l: lang, sy: body.split("·"), z: table?.[t.toLowerCase()] || gloss(t, lang) }; }
  const m = body.match(/^(.+?)\[(.+?)\]$/), t = m ? m[1] : body, r = m ? m[2] : "";
  return { t, r, p, l: lang, sy: mora(r || t), z: table?.[t] || gloss(t, lang) };
}
export const lineText = (words, lang) => words.map(w => w.t + w.p).join(lang === "en" ? " " : "");
/** 交給語音唸的一整句 */
export const spokenLine = (words, lang) => words[0]?.say ? words.map(w => w.say).join("") : lineText(words, lang);

const sung = words => words.flatMap((w, wi) => w.sy.map(s => ({ wi, s })));
function written(words, notes, start) {
  const sy = sung(words); let b = start;
  const list = notes.split(" ").map((x, i) => { const [name, d] = x.split(":"), n = { ...sy[i], b, d: +(d || .5), m: midi(name) }; b += n.d; return n; });
  if (list.length !== sy.length || b - start !== 8) console.error("樂譜和歌詞對不上：", lineText(words, "en"), sy.length, list.length, b - start);
  return { notes: list.filter(n => n.s), beats: 8 };
}
/** 沒有寫好旋律的歌：按音節數自動配一段 */
function improvised(words, start, seed, last) {
  const notes = sung(words), n = notes.length, d = n <= 7 ? 1 : .5, beats = n <= 15 ? 8 : Math.ceil((n * .5 + .5) / 4) * 4; let k = 3, b = start;
  notes.forEach((x, i) => { seed = rnd(seed); const r = seed / 233280, end = i === n - 1; k = Math.max(0, Math.min(6, k + (r < .3 ? -1 : r < .5 ? 0 : r < .85 ? 1 : -2)));
    x.b = b; x.d = end ? Math.min(2, start + beats - b) : d; x.m = end ? (last ? 60 : 67) : SCALE[k]; b += d; });
  return { notes, beats };
}
/** 單字歌：前半句唸一種語言，後半句唸另一種 */
function chant(words, start, seed) {
  const notes = [];
  words.forEach((w, wi) => { const n = w.sy.length, d = n <= 3 ? 1 : n <= 7 ? .5 : 3.5 / n;
    w.sy.forEach((s, i) => { seed = rnd(seed); notes.push({ wi, s, b: start + wi * 4 + i * d, d: i === n - 1 ? Math.min(1.5, 3.8 - i * d) : d, m: SCALE[(wi ? 2 : 1) + (seed + i) % 4] }); }); });
  return { notes, beats: 8 };
}

/** 依網址上的 id 找到歌，回傳樂譜；找不到回傳 null */
export function buildScore(id) {
  const lang = S.lang, both = id.startsWith("song-") && bothSong(id.slice(5)), level = id.endsWith("-song") && levelOf(id.slice(0, -5)), mine = songOf(id), deck = id.startsWith("ws-") && deckOf(id.slice(3));
  const B = { id, bpm: 96, lines: [], events: [], cues: [], lang, scene: "record", own: false, mix: false, song: mine || null };
  let beat = 0;
  const add = (words, zh, tune, chords, cues) => {
    B.lines.push({ words, zh, notes: tune.notes, b: beat, beats: tune.beats });
    for (let i = 0; i < tune.beats / 2; i++) { const c = CHORD[chords[i % chords.length]], t = beat + i * 2;
      B.events.push({ b: t, k: "bass", m: c[0], d: 1.7 }, { b: t + 1, k: "bass", m: c[0] > 45 ? c[0] : c[0] + 7, d: .8 }, { b: t + .5, k: "arp", m: c[1], d: .6 }, { b: t + 1, k: "arp", m: c[2], d: .6 }, { b: t + 1.5, k: "arp", m: c[3], d: .6 }, { b: t, k: "hat", v: .5 }, { b: t + 1, k: "hat", v: 1 }); }
    for (const n of tune.notes) B.events.push({ b: n.b, k: "lead", m: n.m, d: n.d });
    B.cues.push(...cues); beat += tune.beats;
  };
  if (id === KANA_SONG) {
    Object.assign(B, { lang: "ja", bpm: SONG.bpm, title: SONG.title, sub: SONG.zh, scene: SONG.scene, kana: true });
    for (const [text, sounds, notes, chords] of SONG.lines) { const ro = sounds.split(" "), words = [...text].map((t, i) => ({ t, r: "", p: "", l: "ja", sy: [t], z: `片假名寫成 ${kata(t)}`, ro: ro[i], say: kata(t) })); add(words, sounds, written(words, notes, beat), chords.split(" "), [{ b: beat, l: "ja", t: spokenLine(words, "ja") }]); }
  } else if (both) {
    const v = both[lang]; Object.assign(B, { bpm: both.bpm, title: v.t, sub: both.zh, scene: both.scene });
    v.l.forEach(([text, zh, notes], i) => { const words = text.split(" ").map(x => token(x, lang)); add(words, zh, written(words, notes, beat), both.ch[i].split(" "), [{ b: beat, l: lang, t: lineText(words, lang) }]); });
  } else if (level) {
    const s = levelData(level.id)?.song; if (!s) return null;
    Object.assign(B, { lang: level.lang, level: level.id, bpm: s.bpm, title: s.title, sub: s.zh, scene: s.scene });
    s.lines.forEach(L => { const words = L.t.split(" ").map(x => token(x, level.lang, s.gloss)); add(words, L.zh, written(words, L.n, beat), L.ch.split(" "), [{ b: beat, l: level.lang, t: lineText(words, level.lang) }]); });
  } else if (deck) {
    Object.assign(B, { bpm: 76, title: `${deck.name}之歌`, sub: deck.words.length > 20 ? "跟著節奏記單字（前 20 個字）" : "跟著節奏記單字", mix: true, own: deck.kind === "deck", deck: deck.id });
    deck.words.slice(0, 20).forEach((w, i) => {
      const words = [w.en && { t: w.en, r: "", p: "", l: "en", sy: w.en.split(/[\s-]+/).flatMap(syllables), z: w.zh }, w.ja && { t: w.ja, r: w.kana && w.kana !== w.ja ? w.kana : "", p: "", l: "ja", sy: mora(w.kana || w.ja), z: w.zh }].filter(Boolean);
      if (!words.length) return; if (words.length === 1) words.push({ ...words[0] });
      const cues = words.map((x, j) => ({ b: beat + j * 4, l: x.l, t: x.l === "ja" && !w.base ? x.r || x.t : x.t }));
      add(words, w.zh || "", chant(words, beat, i * 77 + 5), i % 2 ? ["F", "G", "C", "C"] : ["C", "Am", "F", "G"], cues); });
  } else if (mine) {
    Object.assign(B, { lang: mine.lang, title: mine.title, sub: `我的歌，${LANG_NAME[mine.lang]}`, own: true });
    mine.lines.forEach((L, i) => { const words = L.words.map(w => ({ t: w.t, r: w.r || "", p: w.p || "", z: w.z || "", l: mine.lang, sy: mine.lang === "en" ? syllables(w.t) : mora(w.r || w.t) }));
      add(words, L.zh || "", improvised(words, beat, i % 4 === 2 ? 31 : i % 4 === 1 ? 10 : 7, i === mine.lines.length - 1), ["C", "Am", "F", "G"], [{ b: beat, l: mine.lang, t: lineText(words, mine.lang) }]); });
  } else return null;
  B.total = beat; B.events.sort((x, y) => x.b - y.b);
  return B;
}

const wordLike = t => /[\p{L}]/u.test(t);
/** 歌裡值得學的字，去掉助詞和重複的 */
export function vocabulary(score) {
  const seen = new Map();
  for (const L of score.lines) for (const w of L.words) { const k = w.t.toLowerCase(); if (!isMinor(k) && !seen.has(k) && wordLike(k)) seen.set(k, w); }
  return [...seen.values()];
}
// 句首以外也要大寫的字。March、May 同時是一般單字，不列入
const PROPER = /^(?:I\b|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?\b|(?:January|February|April|June|July|August|September|October|November|December|London)\b)/;
/** 字典形式的寫法：英文小寫（I'm、Friday 這類除外） */
export const headword = w => w.l === "en" && !PROPER.test(w.t) ? w.t.toLowerCase() : w.t;

/** 填歌詞：每句挑一到兩個空格 */
export function makeGaps(score) {
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gaps = [];
  score.lines.forEach((L, li) => { const can = mix(L.words.map((w, wi) => ({ w, wi })).filter(x => !isMinor(x.w.t) && wordLike(x.w.t)));
    can.slice(0, score.mix ? (L.words[0]?.l === L.words[1]?.l ? 2 : 1) : can.length > 3 ? 2 : 1).sort((a, b) => a.wi - b.wi).forEach(x => gaps.push({ li, wi: x.wi, t: x.w.t, l: x.w.l, ok: false })); });
  return { gaps, now: 0, bank: mix(gaps.map(g => ({ t: g.t, l: g.l }))), used: [], miss: 0 };
}
/** 歌詞裡一個詞的羅馬拼音；有漢字卻沒有讀音時是空字串 */
export const romaOf = w => w.ro ? w.ro : w.l !== "ja" || (hasKanji(w.t) && !w.r) ? "" : roma(w.r || w.t, w.t);
/** 交給語音唸的文字：單獨的助詞要照實際發音 */
export const spokenForm = (w, own) => w.say || w.l === "ja" && { は: "わ", へ: "え" }[w.t] || (own ? w.r || w.t : w.t);
