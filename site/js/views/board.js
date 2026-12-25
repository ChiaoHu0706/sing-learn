// View：筆順板。畫格線和淺色底字，照順序把每一筆寫出來，也接收手寫的一筆
import { pathOf, pointsOf, lengthOf } from "../models/strokes.js";

const NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion: reduce)");
const add = (parent, name, attrs) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.append(n); return n; };

export const boardSvg = (ja, strokes) => `<svg class="board" id="k-board" viewBox="0 0 100 100" role="img" aria-label="${ja} 的筆順，共 ${strokes.length} 筆"><path class="grid" d="M50 2v96M2 50h96"/><g class="base">${strokes.map(s => `<path d="${pathOf(s)}"/>`).join("")}</g><g class="ink"></g><path class="live"/><g class="num"></g></svg>`;

/** 每一筆的數字放在起點旁邊，避開筆畫和其他數字 */
function spots(strokes) {
  const ink = strokes.flatMap(pointsOf), out = [];
  for (const s of strokes) {
    const [a, b] = s, back = Math.atan2(a.y - b.y, a.x - b.x); let best = null;
    for (let i = 0; i < 24; i++) for (const r of [8, 10]) {
      const turn = i * Math.PI / 12, x = a.x + Math.cos(back + turn) * r, y = a.y + Math.sin(back + turn) * r; if (x < 4 || x > 96 || y < 4 || y > 96) continue;
      const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), score = Math.min(7.5, ...ink.map(p => near(p, [x, y]))) * 2 + Math.min(9, ...out.map(p => near(p, [x, y]))) * 2 - Math.min(turn, 2 * Math.PI - turn) - r / 4;
      if (!best || score > best.score) best = { score, at: [x, y] };
    }
    out.push(best.at);
  }
  return out;
}

export class Board {
  /** onStroke：在「自己寫」的時候，每寫完一筆就把經過的點交出去 */
  constructor(svg, strokes) {
    Object.assign(this, { svg, strokes, at: spots(strokes), onStroke: null, points: null });
    for (const name of ["base", "ink", "live", "num"]) this[name] = svg.querySelector("." + name);
    svg.addEventListener("pointerdown", e => { if (!this.onStroke || this.points || e.button) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch { /* 模擬的事件沒有真的指標 */ } this.live.getAnimations().forEach(a => a.cancel()); this.live.classList.remove("bad"); this.points = []; this.id = e.pointerId; this.track(e); });
    svg.addEventListener("pointermove", e => { if (this.points && e.pointerId === this.id) { const all = e.getCoalescedEvents?.() || []; (all.length ? all : [e]).forEach(x => this.track(x)); } });
    svg.addEventListener("pointerup", e => { if (!this.points || e.pointerId !== this.id) return; const p = this.points; this.points = null; this.onStroke?.(p); });
    svg.addEventListener("pointercancel", e => { if (e.pointerId !== this.id) return; this.points = null; this.live.setAttribute("d", ""); });
  }
  track(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse()); this.points.push([p.x, p.y]); this.live.setAttribute("d", "M" + this.points.map(q => q.map(v => v.toFixed(1)).join(" ")).join("L") + (this.points.length < 2 ? "h.01" : "")); }
  clear() { this.svg.getAnimations({ subtree: true }).forEach(a => a.cancel()); this.points = null; this.ink.replaceChildren(); this.num.replaceChildren(); this.live.setAttribute("d", ""); }
  stroke(i, cls = "") { return add(this.ink, "path", { d: pathOf(this.strokes[i]), class: cls }); }
  number(i) { const [x, y] = this.at[i], t = add(this.num, "text", { x, y }); t.textContent = i + 1; return t; }
  /** 把一筆從頭畫到尾；使用者的裝置設定成減少動態時，改成直接出現 */
  draw(path, delay, ms) {
    if (calm.matches) return path.animate([{ opacity: 0 }, { opacity: 1 }], { delay, duration: 1, fill: "backwards" });
    const L = path.getTotalLength() + 1; path.style.strokeDasharray = `${L} ${L + 20}`;
    return path.animate([{ strokeDashoffset: L, opacity: 0 }, { strokeDashoffset: L * .99, opacity: 1, offset: .01 }, { strokeDashoffset: 0, opacity: 1 }], { delay, duration: ms, fill: "backwards", easing: "ease-in-out" });
  }
  pace(i) { return calm.matches ? 500 : 280 + lengthOf(this.strokes[i]) * 9; }
  /** 播放整個字的筆順 */
  play() {
    this.clear(); this.onStroke = null; this.svg.classList.remove("writing", "blind"); let t = 250;
    this.strokes.forEach((_, i) => { const ms = this.pace(i), p = this.stroke(i, "now"); this.draw(p, t, ms).onfinish = () => p.classList.remove("now"); this.number(i).animate([{ opacity: 0 }, { opacity: 1 }], { delay: t, duration: 1, fill: "backwards" }); t += ms + 180; });
  }
  /** 寫完了：不再接收筆畫，手指放在板子上可以捲動頁面 */
  rest() { this.onStroke = null; this.svg.classList.remove("writing"); }
  ignore() { this.live.setAttribute("d", ""); }
  write(guide) { this.clear(); this.svg.classList.add("writing"); this.svg.classList.toggle("blind", !guide); }
  /** 標出現在要寫的那一筆從哪裡開始 */
  cue(i) { this.num.replaceChildren(); if (i < this.strokes.length) this.number(i); }
  accept(i) { this.live.setAttribute("d", ""); this.stroke(i); }
  reject() { this.live.classList.add("bad"); this.live.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-in" }).onfinish = () => { if (!this.points) this.live.setAttribute("d", ""); this.live.classList.remove("bad"); }; }
  hint(i) { this.cue(i); const p = this.stroke(i, "now"), gone = () => p.remove(); this.draw(p, 500, this.pace(i)).onfinish = () => { p.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 400, duration: 300, fill: "forwards" }).onfinish = gone; }; }
}
