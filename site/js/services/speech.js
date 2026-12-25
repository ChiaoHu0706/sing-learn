// 服務：發音。先用裝置或瀏覽器的語音；沒有該語言時，改用 Claude 的語音。
import { emit } from "../models/store.js";

const synth = window.speechSynthesis, warned = {};
let voices = [], tts = null, turn = 0, quiet = false, explain = () => {};                  // quiet：這次是自動唸的，而且已經說明過唸不出來
/** 唸不出來時要怎麼告訴使用者，由 main.js 決定 */
export const onSilent = fn => { explain = fn; };
if (synth) { const read = () => { voices = synth.getVoices(); emit("voice"); }; voices = synth.getVoices(); synth.addEventListener?.("voiceschanged", read); }
// iPhone 要在手指點下去的當下唸過一次，之後自動朗讀才會有聲音
if (synth) addEventListener("click", () => synth.speak(new SpeechSynthesisUtterance("")), { once: true, capture: true });
if (window.claude?.use) window.claude.use("tts").then(t => { tts = t; if (t) emit("voice"); }).catch(() => {});

function voice(lang) {
  const all = voices.filter(v => v.lang.toLowerCase().startsWith(lang)), home = v => /us|jp/i.test(v.lang);
  return all.find(v => home(v) && /natural|online|google/i.test(v.name)) || all.find(home) || all[0];
}
export const canSay = lang => !!(voice(lang) || tts);
export function hush() { turn++; synth?.cancel(); try { tts?.stop?.(); } catch { /* 沒有在唸 */ } }

/** own：使用者自己貼的內容，不指定語言給 Claude 的語音。唸完回傳 true，被打斷或唸不出來回傳 false */
export function say(text, lang, { own = false, rate = .9 } = {}) {
  hush(); const me = turn, silent = quiet;
  return new Promise(done => {
    if (!text) return done(false);
    const v = voice(lang), end = () => done(me === turn);
    if (v) { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = rate; u.onend = end; u.onerror = () => done(false); synth.speak(u); return; }
    if (tts) { const r = Math.max(.7, rate); tts.speak(text, own ? { rate: r } : { language: lang, rate: r }).then(end, e => { if (e?.code === "not_granted") tts = null; if (me === turn && !silent) { explain(lang); warned[lang] = true; } done(false); }); return; }
    explain(lang); warned[lang] = true; done(false);
  });
}
const wordText = (w, lang) => w.say || (lang === "ja" ? (w.base ? w.ja : w.kana || w.ja) : w.en);   // say：假名用片假名唸，は 才不會被唸成 wa
export const sayWord = (w, lang) => say(wordText(w, lang), lang, { own: !w.base });
/** 不是使用者按喇叭、而是自動唸的：沒有語音時每種語言只說明一次 */
export const auto = (lang, speak) => { if (!canSay(lang) && warned[lang]) return; quiet = !!warned[lang]; try { speak(); } finally { quiet = false; } };
