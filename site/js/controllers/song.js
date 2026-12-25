// Controller：歌曲庫、歌曲頁（播放、跟唱、填歌詞、自己的音檔對時間）
import { $, swap, toast, failed, notFound } from "../views/ui.js";
import * as view from "../views/song.js";
import { S, SAVED, clone, newId, saveItem, setOption, setLang, collect, emit } from "../models/store.js";
import { showLang } from "../views/layout.js";
import { songList, songOf, levelOf, levelData, myLevel, lookup } from "../models/catalog.js";
import { buildScore, makeGaps, vocabulary, headword, lineText, spokenLine, spokenForm } from "../models/score.js";
import { KANA_SONG } from "../models/kana.js";
import { hasKanji } from "../models/language.js";
import { Player } from "../services/player.js";
import { say, hush, auto } from "../services/speech.js";
import { getAudio, putAudio, dropAudio } from "../services/files.js";

let filter = "";
export const library = {
  section: "songs", title: "歌曲",
  show() { if (filter && filter !== "mine") filter = S.lang; const all = songList().sort((a, b) => (a.lang !== S.lang) - (b.lang !== S.lang)); swap($("page"), view.library({ filter, lang: S.lang, songs: filter === "mine" ? all.filter(s => s.kind === "mine") : all.filter(s => (!filter || s.lang === filter) && (filter || s.lang === S.lang || s.kind !== "both") ) })); },
  refresh(kind) { if (kind === "items") this.show(); },
  // 主題歌有兩種語言的版本，所以選「日文／英文」時也一起換學習語言
  actions: { filter(b) { filter = b.dataset.x; if (filter === "ja" || filter === "en") { setLang(filter); showLang(); } library.show(); } }
};

// ── 歌曲頁 ──
let P = null, B = null, F = null, T = null, G = null, watch = null, cueNo = 0;   // P 網址參數、B 樂譜、F 填歌詞、T 對時間、G 目前這頁音符的座標
const at = { line: -1, page: "", note: -2 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const readKey = () => B.kana ? "readK" : B.mix ? "readW" : "read", ownAudio = () => !!player.url, times = () => B.song?.times || [];

const player = new Player({
  tick: () => ownAudio() ? followAudio() : paint(player.pos),
  state: () => view.playButton(player.playing),
  failed: () => toast("瀏覽器播不了這個音檔。"),
  ended() { if (T) return; const t = times(); if (S.opt.loop === "all") player.play(0); else if (S.opt.loop === "line" && t[at.line] != null) player.play(t[at.line]); },
  cue(c) { auto(c.l, () => { const me = ++cueNo; player.duck(true); say(c.t, c.l, { own: B.own, rate: .95 * Math.min(1, player.rate) }).then(() => { if (me === cueNo) player.duck(false); }); }); }
});

const hidden = (li, wi) => !!F && F.gaps.some(g => g.li === li && g.wi === wi && !g.ok);
function paint(b) {
  const stage = $("stage"); if (!B?.lines.length || ownAudio() || !stage?.clientWidth) return;
  const li = player.lineAt(b), L = B.lines[li], per = view.pageSize(stage.clientWidth), last = (L.notes.at(-1)?.b ?? L.b) - L.b, pg = Math.min(Math.floor((last + 1e-6) / per), Math.floor((b - L.b + 1e-6) / per)), key = `${li}:${pg}`;
  if (key !== at.page || !G) { at.page = key; G = view.drawNotes($("notes"), B, li, pg, { width: stage.clientWidth, height: stage.clientHeight, hide: hidden }); at.note = -2; }
  if (li !== at.line) setLine(li);
  let c = -1; G.ns.forEach((n, i) => { if (n.b <= b + 1e-6) c = i; });
  if (c !== at.note) {
    at.note = c; const on = player.on || b > 0, wi = c < 0 ? -1 : G.ns[c].wi;
    $("notes").querySelectorAll(".n").forEach((g, i) => { g.classList.toggle("cur", on && i === c); g.classList.toggle("past", on && i < c); });
    $("lyrics").children[li]?.querySelectorAll("[data-w]").forEach(e => e.classList.toggle("sung", on && +e.dataset.w <= wi));
  }
  view.placeBird($("notes"), G, c, b, calm.matches);
}
const redraw = () => { at.page = ""; at.note = -2; paint(player.pos); };
function setLine(li) { at.line = li; [...$("lyrics").children].forEach((e, i) => e.classList.toggle("on", i === li)); $("lyrics").querySelectorAll(".sung").forEach(e => e.classList.remove("sung")); caption(); }
function caption() {
  const L = B.lines[at.line]; if (!L) return; const text = L.words.map((w, i) => (hidden(at.line, i) ? "＿＿" : w.t) + w.p).join(B.mix ? "　" : B.lang === "en" ? " " : "");
  for (const id of ["cap-t", "big"]) { $(id).textContent = text; $(id).lang = B.mix ? "ja" : B.lang; } $("cap-z").textContent = B.kana && !S.opt.kanaRead ? "" : L.zh;
}
/** 自己的音檔：照對好的時間換行 */
function followAudio() {
  const t = times(), now = player.pos; if (T || !t.length) return;
  let i = 0; t.forEach((x, k) => { if (x <= now + .02) i = k; });
  if (S.opt.loop === "line" && i === at.line + 1 && at.line >= 0 && player.playing) return player.play(t[at.line]);
  if (i !== at.line) setLine(i);
}
function audioMode() { const own = ownAudio(); $("notes").style.display = own ? "none" : ""; $("big").hidden = !own; if (own && at.line < 0) setLine(0); $("audio-row").hidden = !B.song; if (B.song) swap($("audio-row"), view.audioRow(B, { loaded: own, timing: T })); view.playButton(player.playing); }
function useAudio(file) { player.useFile(file); at.line = -1; audioMode(); }

const isKept = w => !!S.decks[SAVED]?.words.some(x => x[w.l]?.toLowerCase() === w.t.toLowerCase());
/** 給螢幕報讀聽的說明，畫面上看不到 */
const told = text => { $("told").textContent = text; };
const lyrics = () => swap($("lyrics"), view.lyrics(B, S.opt, F, at.line));
function vocab() { if (B.kana) return; swap($("songwords"), view.songWords(B, isKept)); const v = vocabulary(B); $("keepall").disabled = !v.length || v.every(isKept); }
function fillMode() { swap($("modes"), view.modes(F)); $("fillbox").hidden = !F; if (F) swap($("fillbox"), view.fillBox(F), document.activeElement?.matches(":focus-visible") && '[data-a="fillin"],[data-a="refill"]'); }   // 用滑鼠選的不搬焦點，空白鍵才能繼續控制播放
function keep(words) {
  const n = collect(words.filter(w => !isKept(w)).map(w => { const t = headword(w), known = lookup(t, w.l); return known ? { ...known } : { id: "k" + newId(), [w.l]: t, kana: w.l === "ja" ? w.r || (hasKanji(t) ? "" : t) : "", zh: w.z || "" }; }));
  toast(n ? `收藏了 ${n} 個字` : "已經收藏過了", n ? "看收藏" : "", () => { location.hash = SAVED; });
}
const closeWord = () => { document.querySelector(".det")?.remove(); $("lyrics")?.querySelectorAll('[aria-expanded="true"]').forEach(e => e.setAttribute("aria-expanded", "false")); };
const wordAt = b => B.lines[+b.dataset.i].words[+b.dataset.w];
const sayToken = w => say(spokenForm(w, B.own), w.l, { own: B.own });
function pause() { player.pause(); hush(); }

export const song = {
  section: "songs", title: p => { const s = buildScore(p.id); return s?.title || "歌曲"; },
  lang: p => p.level ? levelOf(p.level).lang : p.id === KANA_SONG ? "ja" : songOf(p.id)?.lang || S.lang,
  translate: (p, lang) => p.level ? `${myLevel(lang)}-song` : p.id === KANA_SONG || songOf(p.id) || /^ws-(ja|en)-/.test(p.id) ? "songs" : null,
  show(p) {
    P = p; B = buildScore(p.id); F = T = G = null; Object.assign(at, { line: -1, page: "", note: -2 });
    if (!B) return swap($("page"), p.level && !levelData(p.level) ? failed() : notFound("找不到這首歌", "可能已經刪掉了，或是在另一個帳號裡。", "songs", "看全部歌曲"));
    const list = songList(B.lang).filter(s => B.own ? s.kind === "mine" : s.kind !== "mine"), i = list.findIndex(s => s.id === p.id);
    player.load(B); player.rate = +S.opt.rate; player.loop = S.opt.loop; player.guide = S.opt.guide; player.read = S.opt[readKey()];
    swap($("page"), view.page({ score: B, opt: S.opt, read: player.read, prev: list[i - 1], next: i >= 0 && list[i + 1] }));
    fillMode(); lyrics(); vocab(); audioMode(); paint(0);
    watch = new ResizeObserver(redraw); watch.observe($("stage"));
    if (B.song?.audio) { const me = B; getAudio(B.id).then(f => { if (B !== me || ownAudio()) return; if (f) useAudio(f); }); }
  },
  leave() { watch?.disconnect(); watch = null; player.clear(); hush(); T = F = null; B = P = null; },
  refresh(kind) {
    if (kind !== "items") return; if (!B) { if (P && buildScore(P.id)) emit("account"); return; }   // 直接開自己的歌的網址時，等雲端資料到了整頁重畫，語言和標題也一起更新
    const cur = songOf(B.id); if (cur && !T) { const moved = JSON.stringify(cur.times) !== JSON.stringify(times()); B.song = cur; if (moved && ownAudio()) audioMode(); }
    vocab();
  },
  change(t) {
    const k = t.dataset.c, v = t.type === "checkbox" ? t.checked : t.value; if (!B) return;
    if (k === "audio") { const f = t.files[0], me = B; if (f) putAudio(me.id, f).then(ok => { const s = S.songs[me.id]; if (s && !s.audio) { const next = { ...clone(s), audio: true }; me.song = next; saveItem(next); } if (!ok) toast("瀏覽器不讓網站保存音檔，下次要再選一次。"); if (B === me) useAudio(f); }); return; }
    if (k === "read") { setOption(readKey(), v); player.read = v; if (!v) hush(); return; }
    setOption(k, v);
    if (k === "rate") { if (T) player.rate = +v; else player.setRate(+v); } else if (k === "loop") { player.loop = v; player.refresh(); } else if (k === "guide") player.guide = v; else { lyrics(); redraw(); caption(); }
  },
  key(e) {
    if (e.key !== " " || !B) return;
    if (T) { if (["cancel", "unmark"].includes(e.target.closest("button")?.dataset.a)) return; e.preventDefault(); if (!e.repeat) this.actions.mark(); }
    else if (!e.target.closest("button,a")) { e.preventDefault(); if (!e.repeat) this.actions.play(); }
  },
  actions: {
    play() { if (player.playing) return pause(); hush(); player.play(); },
    rewind() { if (T) return song.actions.timing(); const on = player.playing; player.stop(); if (ownAudio()) setLine(0); if (on) player.play(0); },
    line(b) { const i = +b.dataset.x; if (T) return toast("先對完時間，或按取消。"); if (!ownAudio()) { hush(); return player.play(B.lines[i].b); } const t = times()[i]; if (t == null) return toast("先對好時間，才能從這一句開始播。"); hush(); setLine(i); player.play(t); },
    sayline(b) { pause(); const L = B.lines[+b.dataset.x]; if (!B.mix) return say(spokenLine(L.words, B.lang), B.lang, { own: B.own, rate: .85 }); const [x, y] = L.words; say(x.t, x.l, { own: B.own }).then(ok => ok && sayToken(y)); },
    mode(b) {
      const fill = b.dataset.x === "fill"; F = fill ? makeGaps(B) : null; closeWord();
      // 填歌詞要聽得到歌詞，所以自動打開朗讀；離開時恢復原本的設定
      player.read = fill || S.opt[readKey()]; $("read").checked = player.read; fillMode(); lyrics(); redraw(); caption();
    },
    refill() { song.actions.mode({ dataset: { x: "fill" } }); },
    gap(b) { F.now = +b.dataset.x; lyrics(); },
    fillin(b) {
      const i = +b.dataset.x, g = F.gaps[F.now]; if (!g) return;
      if (F.bank[i].t.toLowerCase() !== g.t.toLowerCase()) { F.miss++; return toast("不是這個字，再聽一次這一句。"); }
      g.ok = true; F.used.push(i); const n = F.gaps.findIndex((y, k) => !y.ok && k > F.now); F.now = n >= 0 ? n : F.gaps.findIndex(y => !y.ok); lyrics(); fillMode(); redraw(); caption();
      const left = F.gaps.filter(y => !y.ok).length; told(left ? `填對了，還有 ${left} 個空格。` : "全部填對了。");
    },
    word(b) {
      const open = b.getAttribute("aria-expanded") === "true"; closeWord(); if (open) return; const w = wordAt(b); b.setAttribute("aria-expanded", "true");
      b.closest(".ln").insertAdjacentHTML("beforeend", view.detail(w, b.dataset.i, b.dataset.w, isKept(w))); if (!player.playing) auto(w.l, () => sayToken(w));
      told([w.t, w.r, w.z || "還沒有解釋"].filter(Boolean).join("，"));
    },
    sayword(b) { sayToken(wordAt(b)); }, keepword(b) { keep([wordAt(b)]); b.disabled = true; b.textContent = "已收藏"; },
    sayvoc(b) { sayToken(vocabulary(B)[+b.dataset.x]); }, keepvoc(b) { keep([vocabulary(B)[+b.dataset.x]]); }, keepall() { keep(vocabulary(B)); },
    timing() { T = { i: 0, t: [] }; player.timing = true; setLine(0); audioMode(); player.play(0); },
    mark() {
      T.t[T.i++] = Math.max(0, +(player.audio.currentTime - .15).toFixed(2)); if (T.i < B.lines.length) { setLine(T.i); return audioMode(); }
      const s = { ...clone(S.songs[B.id] || B.song), times: T.t }; T = null; player.timing = false; B.song = s; saveItem(s); player.stop(); player.audio.playbackRate = player.rate; setLine(0); audioMode(); toast("時間對好了，按播放看看。");
    },
    unmark(b) { const keyed = b.matches(":focus-visible"); T.i--; T.t.length = T.i; player.audio.currentTime = Math.max(0, T.i ? T.t[T.i - 1] + .3 : 0); setLine(T.i); audioMode(); if (!keyed) document.activeElement?.blur(); },   // 用滑鼠按的，焦點放掉，空白鍵才能繼續對時間
    /** 移除自己的音檔，改回自動配的旋律 */
    async dropfile() {
      const me = B, file = player.file, old = clone(S.songs[me.id] || me.song), next = { ...clone(old), audio: false, times: [] }; await dropAudio(me.id);
      const use = (song, f) => { saveItem(song); if (B?.id !== me.id) return; B.song = song; if (f) return useAudio(f); player.clear(); at.line = -1; audioMode(); redraw(); };
      use(next); toast("音檔已移除", "復原", () => { if (file) putAudio(me.id, file); use(old, file); });
    },
    cancel() { T = null; player.timing = false; player.pause(); player.audio.playbackRate = player.rate; audioMode(); }
  }
};
