// Model：這個人的資料（進度、設定、自製教材）。先存在瀏覽器，再由 services/cloud.js 同步到帳號。
export const KEY = "sing-learn-1";
export const SAVED = "deck-saved";                            // 「歌曲收藏」單字本固定用這個 id
const blankProfile = () => ({ level: {}, days: {}, tests: {}, read: {} });   // 目前等級、每日練習量、測驗成績、讀過的文法
const blank = () => ({
  uid: null, lang: "ja",
  prog: { en: {}, ja: {} },                                   // 單字 id → [熟悉度 0-5, 下次複習日]
  profile: blankProfile(), decks: {}, songs: {},
  known: {},                                                  // 曾經在雲端看過的文件，用來分辨「還沒上傳」和「在別處刪掉了」
  pend: { prog: { en: {}, ja: {} }, ans: { en: {}, ja: {} }, profile: blankProfile(), items: {}, del: {} },   // 還沒送上雲端的部分
  opt: { guide: true, read: false, readW: true, readK: true, ruby: true, roma: false, zh: true, kanaRead: true, rate: "1", loop: "off" }   // readW、readK：單字歌、五十音之歌的朗讀，和一般歌曲分開記
});
const isMap = o => !!o && typeof o === "object" && !Array.isArray(o);
/** 依 blank() 的形狀補齊舊版或缺欄位的資料 */
function fill(base, saved) {
  if (isMap(saved)) for (const k in base) if (saved[k] != null) base[k] = !isMap(base[k]) ? saved[k] : Object.keys(base[k]).length ? fill(base[k], saved[k]) : isMap(saved[k]) ? saved[k] : base[k];
  return base;
}
const load = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };

export const S = fill(blank(), load(KEY));
export const clone = o => JSON.parse(JSON.stringify(o));
export const newId = () => Math.random().toString(36).slice(2, 9);
/** 雲端單一文件上限 256 KiB */
export const tooBig = o => new Blob([JSON.stringify(o)]).size > 240000;

const listeners = new Set();
export const onStore = fn => (listeners.add(fn), () => listeners.delete(fn));
/** kind: items 教材變了；prog 進度變了；sync 同步狀態變了；account 換了帳號，或目前這頁要整頁重畫；catalog 分級教材載好了；ai／voice 功能可用了 */
export const emit = kind => listeners.forEach(fn => fn(kind));

/** 瀏覽器不讓存的時候回傳 false，資料只留在這次瀏覽 */
export function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
let wake = () => {};
export const onDirty = fn => { wake = fn; };
const dirty = () => { saveLocal(); wake(); };

/** 用另一份資料取代目前的（換帳號、別的分頁、重新發布後接回） */
export function absorb(data, keys = Object.keys(blank())) { const next = fill(blank(), data); for (const k of keys) S[k] = next[k]; }
/** 同一個瀏覽器換了帳號：各自保存，不混在一起 */
export function adopt(uid) {
  const swap = S.uid && S.uid !== uid;
  if (swap) { try { localStorage.setItem(`${KEY}:${S.uid}`, JSON.stringify(S)); } catch { /* 存不了就只留雲端那份 */ } absorb(load(`${KEY}:${uid}`), ["prog", "profile", "decks", "songs", "known", "pend"]); }
  S.uid = uid; saveLocal(); if (swap) emit("account");
}

let seq = 0;
export const stamp = () => Date.now() + seq++ / 1000;
const shelf = item => S[item.kind === "deck" ? "decks" : "songs"];
export function saveItem(item) { item.at ||= Date.now(); shelf(item)[item.id] = item; S.pend.items[item.id] = stamp(); delete S.pend.del[item.id]; dirty(); emit("items"); }
export function dropItem(id) { delete S.decks[id]; delete S.songs[id]; delete S.pend.items[id]; delete S.known[id]; S.pend.del[id] = 1; dirty(); emit("items"); }

export const sameWord = (a, b) => a.id === b.id || !!(a.en && a.en === b.en) || !!(a.ja && a.ja === b.ja);
/** 收藏單字。只記下「加了哪些字」，和雲端合併時才不會蓋掉別的裝置收藏的字 */
export function collect(words) {
  const deck = S.decks[SAVED] ? clone(S.decks[SAVED]) : { id: SAVED, kind: "deck", name: "歌曲收藏", words: [] };
  const fresh = words.filter((w, i) => !deck.words.some(x => sameWord(x, w)) && !words.slice(0, i).some(x => sameWord(x, w))); if (!fresh.length) return 0;
  const was = S.pend.items[SAVED], gone = S.pend.del[SAVED]; deck.words.push(...fresh); saveItem(deck);   // gone：整本剛刪掉，新的這本要整份取代
  if (!gone && (!was || Array.isArray(was))) { S.pend.items[SAVED] = [...(was || []), ...fresh]; saveLocal(); }
  return fresh.length;
}

export function setProgress(lang, id, value, answer) { S.prog[lang][id] = value; S.pend.prog[lang][id] = value; if (answer) S.pend.ans[lang][id] = answer; dirty(); }
export function setProfile(part, key, value) { S.profile[part][key] = value; S.pend.profile[part][key] = value; dirty(); }
export function setOption(key, value) { S.opt[key] = value; saveLocal(); }
export function setLang(lang) { S.lang = lang; saveLocal(); }
export const hasPending = () => [S.pend.prog.en, S.pend.prog.ja, ...Object.values(S.pend.profile), S.pend.items, S.pend.del].some(o => Object.keys(o).length);
