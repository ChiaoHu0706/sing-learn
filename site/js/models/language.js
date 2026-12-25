// Model：日文與英文的文字規則（拍、羅馬拼音、音節、讀音標記）
import { SYL } from "./library.js";

export const LANG_NAME = { en: "英文", ja: "日文" };
export const otherLang = lang => lang === "en" ? "ja" : "en";

export const hira = s => String(s ?? "").replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
export const hasKanji = s => /[一-龯々]/.test(s || "");
export const hasKana = s => /[ぁ-んァ-ヶ]/.test(s || "");
/** 去掉「漢字[讀音]」裡的讀音 */
export const plain = s => String(s ?? "").replace(/\[[^\]]*\]/g, "");

const SMALL = /[ゃゅょぁぃぅぇぉャュョァィゥェォ]/;
// ねぇ、なぁ 這種重複母音的小字是拉長音，要自成一拍
const STRETCH = /[あかがさざただなはばぱまやらわゃぁ]ぁ|[いきぎしじちぢにひびぴみりぃ]ぃ|[うくぐすずつづぬふぶぷむゆるゅぅ]ぅ|[えけげせぜてでねへべぺめれぇ]ぇ|[おこごそぞとどのほぼぽもよろょぉ]ぉ/;
/** 把假名切成拍：小寫假名併到前一個字，っ、ん、ー 各算一拍 */
export const mora = kana => [...kana].reduce((out, c) => {
  if (SMALL.test(c) && out.length && !STRETCH.test(hira(out.at(-1).slice(-1) + c))) out[out.length - 1] += c; else out.push(c);
  return out;
}, []);

const BASE = Object.fromEntries(("あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno " +
  "はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo " +
  "だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ゔvu ぁa ぃi ぅu ぇe ぉo").split(" ").map(x => [x[0], x.slice(1)]));
const GLIDE = { ゃ: "ya", ゅ: "yu", ょ: "yo", ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o" };
// 以助詞 は 結尾、唸成 wa 的固定說法
const ENDS_WA = /^(こんにち|こんばん|それで|これ|それ|あれ|また|あるい|もしく|じつ|ひいて|ならで|で|に|と|の|て|から|まで|より)は$/;

/** 假名轉羅馬拼音。written 是原本的寫法：單獨的助詞 は、へ 要依實際讀音，但 歯、葉 不用 */
export function roma(kana, written = kana) {
  if (written === "は") return "wa";
  if (written === "へ") return "e";
  let out = "", double = false, before = "";
  for (const m of mora(hira(kana).replace(ENDS_WA, "$1わ"))) {
    const afterN = before === "ん"; before = m;
    if (m === "っ") { double = true; continue; }
    if (m === "ー") { out += out.slice(-1); continue; }
    let r = BASE[m[0]] ?? m[0];
    if (m[1]) { const g = GLIDE[m[1]];
      r = g.length === 2 ? r.slice(0, -1) + (/^(sh|ch|j)/.test(r) ? g[1] : g) : m[0] === "う" ? "w" + g : m[0] === "い" ? "y" + g : /[くぐ]/.test(m[0]) ? r[0] + "w" + g : r.slice(0, -1) + g; }
    if (double) { r = (r.startsWith("ch") ? "t" : r[0]) + r; double = false; }
    else if (afterN && /^[aiueoy]/.test(r)) out += "'";
    out += r;
  }
  return double ? out + "'" : out;
}

/** 英文音節：先查表，再用母音群推測 */
export function syllables(word) {
  const known = SYL[word.toLowerCase()]; if (known) return known;
  const tail = word.match(/^(.*[aeiouy])(ing)$/i) || word.match(/^(.*[aeiouy].*)([^aeiouylr]le[sd]?)$/i); if (tail) return [...syllables(tail[1]), tail[2]];   // go·ing、ta·ble
  let parts = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$|[tcsp]h(?=[^aeiouy])|(?![tcsp]h)[^aeiouy](?=[^aeiouy]))?/gi) || [word];
  if (parts.join("") !== word) parts = [word];
  const end = parts.at(-1);
  if (parts.length > 1 && (/^[^aeiouy]+e$/i.test(end) || (/^[^aeiouy]+es$/i.test(end) && !/(?:[sxzcg]|[cs]h)es$/i.test(end)) || /^(?:[^aeiouytd]|[tcspg]h)ed$/i.test(end))) { parts.pop(); parts[parts.length - 1] += end; }
  return parts;
}

/** 單字在畫面上的讀音 */
export function reading(word, lang) {
  if (word.sound) return word.sound;                          // 五十音自己帶讀音，不能照助詞的唸法
  if (lang === "en") return word.ipa ? `/${word.ipa}/` : "";
  const kana = word.kana && word.kana !== word.ja && !hasKanji(word.kana) ? word.kana : "";
  return [kana, kana || !hasKanji(word.ja) ? roma(kana || word.ja, word.ja) : ""].filter(Boolean).join("　");
}

/** 比對答案用：忽略大小寫、空白、標點和英文字母上的重音（résumé），片假名視同平假名 */
export const normal = s => hira(String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFKC").toLowerCase().replace(/[\s'’\-・.]/g, ""));
/** 羅馬拼音比對：tōkyō、toukyou、to-kyo- 都是同一個字。長短音不同仍然算不同 */
export const latin = (s, hyphenIsLong) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[\s'’]/g, "")
  .replace(/[āâ]/g, "aa").replace(/[īî]/g, "ii").replace(/[ūû]/g, "uu").replace(/[ēê]/g, "ee").replace(/[ōô]/g, "oo")
  .replace(/([aiueo])[-ー]/g, hyphenIsLong ? "$1$1" : "$1").replace(/-/g, "").replace(/ou/g, "oo")
  .replace(/wo/g, "o").replace(/du/g, "zu").replace(/cch/g, "tch");   // 日文鍵盤的打法：を wo、づ du、っち cchi
