// 啟動：把 Model、View、Controller 接起來，所有事件都從這裡分派
import { S, onStore, setLang, saveLocal, absorb, clone, setProfile } from "./models/store.js";
import { loadAll, loadLevel, findWord, levelOf } from "./models/catalog.js";
import { LANG_NAME } from "./models/language.js";
import { $, toast, waiting } from "./views/ui.js";
import { showSync, showLang, showNav, footer, menu } from "./views/layout.js";
import { connect } from "./services/cloud.js";
import { sayWord, hush, onSilent } from "./services/speech.js";
import { resolve } from "./router.js";
import * as make from "./controllers/make.js";
import * as quiz from "./controllers/quiz.js";

const SITE = "唱著學英日文";
let now = null, loaded = false, clicked = false;              // now：目前的頁面 { id, page, params }
const scrolls = {};                                           // 按上一頁時回到原本的捲動位置

function show(route, { arrive = true } = {}) {
  if (now?.shown) now.page.leave?.(); now = route; const { page, params } = route;
  if (arrive) { const lang = page.lang?.(params); if (lang && lang !== S.lang) setLang(lang); }
  showLang(); showNav(params.level ? "levels" : page.section);
  now.shown = page.early || loaded; if (now.shown) page.show(params); else $("page").innerHTML = waiting();
  const title = typeof page.title === "function" ? (loaded ? page.title(params) : "") : page.title; document.title = title ? `${title}｜${SITE}` : SITE;
}
function travel() {
  const route = resolve(location.hash); if (now) scrolls[now.id] = scrollNow; hush(); show(route);
  if (clicked || !(route.id in scrolls)) { scrollTo(0, 0); if (!document.activeElement?.closest("#quiz,#toast")) $("page").focus({ preventScroll: true }); } else scrollTo(0, scrolls[route.id]);   // 測驗的輸入框和「復原」已經自己拿了焦點
  clicked = false;
}
let scrollNow = 0; addEventListener("scroll", () => { scrollNow = scrollY; }, { passive: true });

const shared = {
  menu() { const open = $("menu").getAttribute("aria-expanded") !== "true"; menu(open); if (open) $("nav").querySelector("a").focus(); },
  lang(b) { if (b.dataset.x === S.lang) return; setLang(b.dataset.x); const to = now.page.translate?.(now.params, S.lang); if (to && to !== now.id) { clicked = true; location.hash = to; } else show(now, { arrive: false }); },
  sayid(b) { const w = findWord(b.dataset.x); if (w) sayWord(w, w[S.lang] ? S.lang : w.ja ? "ja" : "en"); },
  setlevel(b) { const l = levelOf(b.dataset.x); setProfile("level", l.lang, l.id); toast(`${LANG_NAME[l.lang]}目前等級改成 ${l.name}。`); location.hash === "#" + l.id ? show(now) : location.hash = l.id; },
  edit(b) { make.edit(b.dataset.x); }, newdeck() { make.fresh(); },
  retry() { const id = now.params.level, stuck = () => $("page").querySelector('[data-a="retry"]'); (id ? loadLevel(id) : loadAll()).catch(() => {}).then(() => { if (!stuck()) return; show(now); if (stuck()) toast("還是連不上，等一下再試。"); }); }
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"), link = e.target.closest('a[href^="#"]');
  if (link) { clicked = true; setTimeout(() => { clicked = false; }, 400); if (link.getAttribute("href") === location.hash) { menu(false); scrollTo(0, 0); } }
  if (b && !b.disabled) { if (b.tagName === "A") e.preventDefault(); clicked = true; const f = now.shown && now.page.actions?.[b.dataset.a]; f ? f.call(now.page.actions, b) : shared[b.dataset.a]?.(b); setTimeout(() => { clicked = false; }, 400); }
  else if (!e.target.closest(".top")) menu(false);
});
document.addEventListener("submit", e => { e.preventDefault(); now.page.submit?.(e.target); });
document.addEventListener("input", e => now.shown && now.page.input?.(e.target));
document.addEventListener("change", e => now.shown && now.page.change?.(e.target));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if ($("nav").contains(document.activeElement)) $("menu").focus(); return menu(false); }
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !now.shown) return; now.page.key?.(e);
});
addEventListener("hashchange", travel);

onStore(kind => {
  if (kind === "sync") return showSync();
  if (!now?.shown) return;
  if (kind === "account") return show(now);
  now.page.refresh?.(kind);
});
onSilent(lang => toast(`這台裝置沒有${LANG_NAME[lang]}語音。用 Edge 或 Chrome 開啟，或在系統設定加裝語音，就能聽到發音。`));

function start(saved) {
  // 網站更新時，頁面會重新載入：把打到一半的內容接回來。d.f 是第一版的格式
  if (saved?.S) absorb(saved.S);
  if (saved?.f) make.restore({ form: { title: saved.f["mk-title"], lang: saved.f["mk-lang"], lyrics: saved.f["mk-lyrics"], zh: saved.f["mk-zh"], name: saved.f["mk-name"], words: saved.f["mk-words"] }, D: saved.D });
  else if (saved?.make) make.restore(saved.make);
  quiz.restore(saved?.quiz);
  const back = !location.hash && (saved?.hash || saved?.view);
  if (back) try { history.replaceState(null, "", "#" + back); } catch { location.hash = back; }   // 有些內嵌框架不准改網址
  footer(); showSync(); show(resolve(location.hash)); if (now.shown && saved?.y) scrollTo(0, saved.y);
  loadAll().then(() => { loaded = true; if (!now.shown) { show(now); if (saved?.y) scrollTo(0, saved.y); } else now.page.refresh?.("catalog"); });
  window.claude?.hot?.snapshot?.(() => ({ hash: location.hash.slice(1), y: scrollY, make: make.snapshot(), quiz: quiz.snapshot(), S: saveLocal() ? null : clone(S) }));
  connect();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
