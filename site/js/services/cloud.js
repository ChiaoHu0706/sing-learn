// 服務：把 models/store.js 的資料同步到使用者自己的 Claude 帳號空間（別人看不到）
import { S, KEY, SAVED, clone, adopt, absorb, emit, saveLocal, onDirty, hasPending, sameWord, stamp } from "../models/store.js";
import { regrade, staleTests } from "../models/learner.js";

/** local 只在瀏覽器；ready 連上了、還沒有東西要存；cloud 已存好；denied 沒有儲存權限；offline 暫時連不上；partial 有一份太大存不下 */
export const cloud = { state: "local" };
const setState = s => { if (cloud.state !== s) { cloud.state = s; emit("sync"); } };

let col = null, unsub = null, live = false, busy = false, again = false, timer = 0, retry = 0;
let canWrite = null, accepted = false;                        // accepted：雲端真的收過這個人的資料
const has = { progress: false, profile: false };
const NO_RETRY = ["quota_exceeded", "revoked", "not_granted", "capability_disabled", "capability_removed"];

export async function connect() {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    const uid = db && user && await user.id(); if (!uid) return;
    adopt(uid);
    try { canWrite = await user.can("data.write"); } catch { /* 沒有回答，就由第一次寫入的結果決定 */ }
    if (canWrite === false) return setState("denied");
    col = db.collection("data/users/" + uid); subscribe(col); onDirty(queue);
    addEventListener("online", () => { retry = 0; flush(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  } catch { /* 留在 local */ }
}
const subscribe = c => { unsub = c.onSnapshot(receive, e => lost(c, e)); };
function lost(c, e) { col = unsub = null; live = false; setState("offline"); if (e?.code === "unavailable") setTimeout(() => { col = c; subscribe(c); }, 15000); }
function deny() { unsub?.(); col = unsub = null; live = false; setState("denied"); }

// 沒有雲端的人開兩個分頁時，以最後寫入的為準，不互相蓋掉
addEventListener("storage", e => {
  if (e.key !== KEY || !e.newValue) return;
  try {
    if (["local", "denied"].includes(cloud.state)) { absorb(JSON.parse(e.newValue), ["prog", "profile", "decks", "songs", "pend"]); emit("items"); emit("prog"); }
    else if (!navigator.onLine || cloud.state === "offline") takeOver(JSON.parse(e.newValue));
  } catch { /* 內容壞了就不理它 */ }
});
/** 斷線時，另一個分頁還沒上傳的部分也接過來，不然那個分頁關掉後就會被這邊蓋掉 */
function takeOver(o) {
  if (o?.uid !== S.uid || !o.pend) return; let n = 0; const diff = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  const put = (from, ...to) => { for (const k in from) if (diff(to[0][k], from[k])) { for (const t of to) t[k] = from[k]; n++; } };
  for (const l of ["en", "ja"]) { put(o.pend.ans[l], S.pend.ans[l]); put(o.pend.prog[l], S.pend.prog[l], S.prog[l]); }
  for (const k in S.profile) put(o.pend.profile[k], S.pend.profile[k], S.profile[k]);
  for (const id in o.pend.items) { const g = o.decks[id] ? "decks" : "songs"; if (o[g][id] && diff(S.pend.items[id], o.pend.items[id])) { S[g][id] = o[g][id]; S.pend.items[id] = o.pend.items[id]; delete S.pend.del[id]; n++; } }
  for (const id in o.pend.del) if (!S.pend.del[id]) { delete S.decks[id]; delete S.songs[id]; delete S.pend.items[id]; delete S.known[id]; S.pend.del[id] = 1; n++; }
  if (n) { emit("items"); emit("prog"); queue(); }            // 這裡不能存檔：一次操作會存兩次，存回去的話兩個分頁會一直互相蓋
}

const later = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };
const queue = () => later(700);
const filled = o => Object.values(o).some(x => Object.keys(x).length);

async function flush() {
  if (!col || !live) return;
  if (busy) { again = true; return; }
  busy = true; again = false; const c = col; let error = null, refused = 0;
  const go = async work => { if (error) return false; try { await work(); accepted = true; return true; } catch (e) { if (e?.code === "invalid_argument") refused++; else error = e || {}; return false; } };
  // 標記留到雲端確定收下才移除；送出期間又改過的，留到下一輪
  const push = async (name, pend, full, after) => {
    if (!filled(pend)) return; const sent = clone(pend);
    if (!await go(() => has[name] ? c.doc(name).update(sent) : c.doc(name).set(clone(full)))) return;
    has[name] = true; for (const part in sent) for (const k in sent[part]) if (JSON.stringify(pend[part][k]) === JSON.stringify(sent[part][k])) { delete pend[part][k]; after?.(part, k); }
  };
  await push("progress", S.pend.prog, S.prog, (lang, id) => delete S.pend.ans[lang][id]);
  // 成績越積越多會超過單一文件的上限，太舊的清掉後整份重寫
  // 只在連線正常時清；沒寫成功就恢復成只送修改的部分，免得之後用舊的整份蓋掉別台的進度
  const had = has.profile, old = !error && navigator.onLine && cloud.state !== "offline" && filled(S.pend.profile) ? staleTests() : [];
  if (old.length) { for (const k of old) { delete S.profile.tests[k]; delete S.pend.profile.tests[k]; } has.profile = false; }
  await push("profile", S.pend.profile, S.profile); if (old.length && error) has.profile = had;
  for (const [id, mark] of Object.entries(S.pend.items)) { const item = S.decks[id] || S.songs[id]; if ((!item || await go(() => c.doc(id).set(clone(item)))) && S.pend.items[id] === mark) delete S.pend.items[id]; }
  for (const id of Object.keys(S.pend.del)) if (await go(() => c.doc(id).delete())) delete S.pend.del[id];
  busy = false; saveLocal(); if (!col) return;
  if (refused && !accepted && canWrite !== true) return deny();
  if (error) { setState("offline"); if (!NO_RETRY.includes(error.code)) later(Math.min(60000, 4000 * 2 ** retry++)); return; }
  retry = 0;
  if (refused) { setState("partial"); if (again) queue(); return; }
  if (again || hasPending()) return flush();
  setState(accepted ? "cloud" : "ready");
}

const sorted = o => o && typeof o === "object" ? Array.isArray(o) ? o.map(sorted) : Object.fromEntries(Object.keys(o).sort().map(k => [k, sorted(o[k])])) : o;
const print = (...o) => JSON.stringify(sorted(o));

function receive(snap) {
  const { fromCache, hasPendingWrites } = snap.metadata, sure = !fromCache, settled = sure && !hasPendingWrites;
  const items = print(S.decks, S.songs), prog = print(S.prog, S.profile), seen = new Set(), got = {};
  for (const d of snap.docs) {
    const v = clone(d.data() || {}), mark = S.pend.items[d.id], base = S.known[d.id], mine = S.decks[d.id];
    seen.add(d.id); if (!hasPendingWrites) S.known[d.id] = sure && Array.isArray(v.words) ? v.words.map(w => w.id) : base || (sure || !mark ? 1 : 0);   // 單字本記下雲端有哪些字
    if (d.id === "progress" || d.id === "profile") got[d.id] = v;
    else if (d.id === SAVED && Array.isArray(mark)) S.decks[SAVED] = { ...v, words: [...v.words, ...mark.filter(w => !v.words.some(x => sameWord(x, w)))] };
    // 這台有還沒上傳的修改，但雲端在那之後又多了別台加的字：剛連上時合併一次
    else if (mark && sure && !live && mine && (Array.isArray(base) || (!base && d.id !== SAVED)) && Array.isArray(v.words)) { const extra = v.words.filter(w => !(base || []).includes(w.id) && !mine.words.some(x => sameWord(x, w))); if (extra.length) { S.decks[d.id] = { ...mine, words: [...mine.words, ...extra] }; S.pend.items[d.id] = stamp(); } }
    else if (!mark && !S.pend.del[d.id]) { if (v.kind === "deck") S.decks[d.id] = v; else if (v.kind === "song") S.songs[d.id] = v; }
  }
  if (settled) { has.progress = !!got.progress; has.profile = !!got.profile; if (snap.docs.length) accepted = true; }
  // 連上之前的作答是用這台裝置的舊等級算的，雲端如果已經不同，就用雲端的等級重算一次
  if (got.progress && sure && !live) for (const l of ["en", "ja"]) for (const id in S.pend.ans[l]) { const a = S.pend.ans[l][id], base = got.progress[l]?.[id], mine = S.pend.prog[l][id]; if (base && mine && ![print(mine), print(a[2])].includes(print(base))) S.pend.prog[l][id] = regrade(base, mine, a); }
  if (got.progress) for (const l of ["en", "ja"]) S.prog[l] = { ...got.progress[l], ...S.pend.prog[l] };
  if (got.profile) for (const k in S.profile) S.profile[k] = { ...got.profile[k], ...S.pend.profile[k] };
  if (sure) {
    const trust = canWrite === true || snap.docs.length > 0;
    for (const g of [S.decks, S.songs]) for (const id in g) if (!seen.has(id) && !S.pend.items[id]) { if (live || (S.known[id] && trust)) { delete g[id]; delete S.known[id]; } else S.pend.items[id] = stamp(); }
    if (!live) {
      live = true; if (!got.progress) S.pend.prog = clone(S.prog); if (!got.profile) S.pend.profile = clone(S.profile);
      hasPending() ? flush() : setState(accepted ? "cloud" : "ready");
    }
  }
  saveLocal();
  if (print(S.decks, S.songs) !== items) emit("items");
  if (print(S.prog, S.profile) !== prog) emit("prog");
}
