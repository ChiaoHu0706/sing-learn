// Controller：筆順板的操作（看筆順、自己寫、批改）。五十音表和測驗裡的學習卡共用
import { $, swap } from "../views/ui.js";
import { tools } from "../views/kana.js";
import { Board } from "../views/board.js";
import { strokesOf, judge, isTap, mistaken } from "../models/strokes.js";
import { KANA, LOOK } from "../models/kana.js";
import { practised } from "../models/learner.js";

let T = null, guide = true;                                   // T：板子上的字和寫到第幾筆；guide：要不要顯示底字
const tell = text => { const p = $("k-say"); if (p) p.textContent = text; };
const buttons = () => swap($("k-tools"), tools({ writing: T.writing, guide }));

/** 畫面上有筆順板時接上去，並先播放一次 */
export function mount(w) { unmount(); const svg = $("k-board"), strokes = svg && strokesOf(w.ja); if (!strokes) return; T = { w, strokes, board: new Board(svg, strokes) }; watch(); }
export function unmount() { T?.board.clear(); T = null; }

function watch() { T.writing = false; buttons(); tell(`共 ${T.strokes.length} 筆`); T.board.play(); }
function write() {
  Object.assign(T, { writing: true, i: 0, miss: 0, again: 0, lines: [] }); T.board.write(guide); T.board.onStroke = check; if (guide) T.board.cue(0); buttons();
  tell(guide ? `從數字 1 開始，照著淺色的字寫。共 ${T.strokes.length} 筆。` : `憑記憶寫，共 ${T.strokes.length} 筆。`);
}
function check(points) {
  const { board, strokes, i } = T; if (isTap(points)) return board.ignore(); const r = judge(points, strokes, i, guide);
  if (r === "ok") {
    board.accept(i); T.lines.push(points); T.miss = 0; T.i++; if (T.i < strokes.length) { if (guide) board.cue(T.i); else board.cue(strokes.length); return tell(`對了，接著寫第 ${T.i + 1} 筆。`); }
    board.cue(T.i); board.rest(); practised(); const like = looksLike(T); if (like) return tell(like);
    return tell((T.again ? `寫完了，中間重寫了 ${T.again} 次。` : "寫對了。") + (guide ? "可以關掉底字，憑記憶再寫一次。" : ""));
  }
  T.miss++; T.again++; board.reject(); const n = i + 1, shown = guide || T.miss > 1;
  tell(r === "short" ? `太短了，第 ${n} 筆要寫完整。` : r === "back" ? `第 ${n} 筆的方向反了${shown ? `，從數字 ${n} 開始` : ""}。` : r === "steep" ? `第 ${n} 筆太直了，放平一點。` : r === "flat" ? `第 ${n} 筆太平了，再直一點。` : r.other ? `那是第 ${r.other + 1} 筆，現在要寫第 ${n} 筆。` : `第 ${n} 筆的位置或形狀差太多，再寫一次。`);
  if (T.miss > 1) board.hint(i);                              // 同一筆錯兩次就示範
}
/** 每一筆都過關，但整個字更像另一個字時的說明 */
function looksLike({ w, lines }) {
  const c = mistaken(lines, w.ja, KANA.filter(k => k.script === w.script && strokesOf(k.ja)).map(k => k.ja)); if (!c) return "";
  return `寫完了，不過看起來比較像「${c}」。${LOOK[w.script].find(([set]) => set.includes(c) && set.includes(w.ja))?.[1] || ""}按「重寫」再試一次。`;
}
export const actions = { trace() { if (T) watch(); }, write() { if (T) write(); } };
export function change(t) { if (t.id === "k-guide" && T) { guide = t.checked; write(); } }
