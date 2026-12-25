// View：歌曲庫、歌曲頁、舞台（音符與小鳥）
import { $, esc, poster, crumbs, art, inkOf, ICON, seg, badge } from "./ui.js";
import { lookup, levelOf } from "../models/catalog.js";
import { headword, vocabulary, lineText, romaOf } from "../models/score.js";

export const library = ({ songs, filter, lang }) => `<section class="band yellow"><div class="in"><h1>歌曲</h1><p class="lead">內建的歌都是原創作品，用該等級的單字和文法寫成。播放的是旋律和伴奏，沒有人聲；在歌曲頁勾選「朗讀歌詞」，每一句開始時會唸出歌詞。</p>
  ${seg("歌曲語言", [["", "全部"], ["ja", "日文"], ["en", "英文"], ["mine", "我的歌"]], filter, "filter")}</div></section>
  <section class="band"><div class="in">${songs.length ? `<div class="posters">${songs.map(poster).join("")}</div>` : `<p>還沒有自己的歌。</p><p><a class="btn pri" href="#make-song">用歌詞做一首</a></p>`}</div></section>`;

/** 歌詞下面那一行：一般歌曲是中文翻譯，五十音之歌是讀音，兩個設定分開記 */
export const under = B => B.kana ? "kanaRead" : "zh";
export function page({ score: B, opt, read, prev, next }) {
  const l = B.level && levelOf(B.level), step = (s, text, icon) => s ? `<a class="btn" href="#${esc(s.id)}">${text}</a>` : "";
  return `<section class="band yellow songband"><div class="in">${crumbs(l ? [["首頁", "#home"], ["分級課程", "#levels"], [l.name, "#" + l.id], ["歌曲"]] : B.mix ? [["首頁", "#home"], ["單字", "#words"], [B.title]] : [["首頁", "#home"], ["歌曲", "#songs"], [B.title]])}
    <div id="stage" style="--st:${inkOf(B.scene)}">${art(B.scene)}<div id="st-title">${l ? badge(l.id) : ""}<h1 lang="${B.mix || B.own ? "zh-Hant" : B.lang}">${esc(B.title)}</h1><p>${esc(B.sub)}</p></div>
      <svg id="notes" role="img" aria-label="旋律與歌詞音節"></svg><p id="big" hidden></p><div id="cap"><p id="cap-t"></p><p id="cap-z"></p></div></div>
    <div class="transport"><button id="play" class="pri" data-a="play"></button><button data-a="rewind">從頭</button>
      <label>速度 <select id="rate" data-c="rate">${[[".6", "慢 0.6"], [".8", "稍慢 0.8"], ["1", "原速"], ["1.2", "快 1.2"]].map(([v, t]) => `<option value="${v}" ${v === opt.rate ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label>循環 <select id="loop" data-c="loop">${[["off", "不循環"], ["line", "這一句"], ["all", "整首"]].map(([v, t]) => `<option value="${v}" ${v === opt.loop ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="chk"><input type="checkbox" id="guide" data-c="guide" ${opt.guide ? "checked" : ""}>導唱旋律</label><label class="chk"><input type="checkbox" id="read" data-c="read" ${read ? "checked" : ""}>朗讀歌詞</label></div>${B.kana ? `<p class="songtip">播放的是旋律，沒有人聲。「朗讀歌詞」打勾時，每一行開始會唸出假名。</p>` : ""}
    <div id="audio-row" hidden></div></div></section>
  <section class="band"><div class="in${B.kana ? "" : " cols"}"><div><div class="hd"><h2>歌詞</h2><div id="modes"></div></div>
    <div class="opts">${!B.kana && (B.lang === "ja" || B.mix) ? `<label class="chk"><input type="checkbox" id="ruby" data-c="ruby" ${opt.ruby ? "checked" : ""}>假名</label><label class="chk"><input type="checkbox" id="roma" data-c="roma" ${opt.roma ? "checked" : ""}>羅馬拼音</label>` : ""}<label class="chk"><input type="checkbox" id="zh" data-c="${under(B)}" ${opt[under(B)] ? "checked" : ""}>${B.kana ? "讀音" : "中文"}</label></div>
    <p id="told" class="vh" role="status"></p><div id="fillbox" hidden></div><ol id="lyrics"></ol></div>
    ${B.kana ? "" : `<aside><div class="hd"><h2>歌裡的單字</h2><button id="keepall" data-a="keepall">全部收藏</button></div><ul id="songwords" class="wl"></ul></aside>`}</div>
    <div class="in after row">${step(prev, "上一首")}${step(next, "下一首")}${l ? `<a class="btn pri" href="#${l.id}-test">做小測驗</a>` : B.kana ? `<a class="btn pri" href="#kana">看五十音表</a><a class="btn" href="#kana-test">練習</a>` : ""}</div></section>`;
}
export const modes = fill => seg("歌詞模式", [["read", "看歌詞"], ["fill", "填歌詞"]], fill ? "fill" : "read", "mode");
export const playButton = on => { const b = $("play"); if (b) b.innerHTML = on ? ICON.pause + "暫停" : ICON.play + "播放"; };

const sound = w => w.l === "ja" ? [w.r, romaOf(w)].filter(Boolean).join("　") : lookup(w.t, "en")?.ipa ? `/${lookup(w.t, "en").ipa}/` : "";
function word(w, li, wi, opt, fill) {
  const g = fill ? fill.gaps.findIndex(x => x.li === li && x.wi === wi) : -1;
  if (g >= 0 && !fill.gaps[g].ok) return `<button class="wd gap${fill.now === g ? " now" : ""}" data-a="gap" data-x="${g}" data-w="${wi}" aria-label="第 ${g + 1} 個空格${fill.now === g ? "，目前要填的" : ""}">？</button>`;
  return `<button class="wd${g >= 0 ? " gap ok" : ""}" data-a="word" data-i="${li}" data-w="${wi}" aria-expanded="false" lang="${w.l}">${w.r && opt.ruby ? `<small lang="ja">${esc(w.r)}</small>` : ""}<span>${esc(w.t)}</span>${opt.roma && !w.ro && romaOf(w) ? `<i lang="en">${esc(romaOf(w))}</i>` : ""}</button>`;
}
export const lyrics = (B, opt, fill, now) => B.lines.map((L, i) => `<li class="ln${i === now ? " on" : ""}"><button class="ic" data-a="line" data-x="${i}" aria-label="從第 ${i + 1} 句播放">${ICON.play}</button><div><div class="lw">${L.words.map((w, k) => w.p ? `<span class="wp">${word(w, i, k, opt, fill)}<span class="p">${esc(w.p)}</span></span>` : word(w, i, k, opt, fill)).join("")}</div>${opt[under(B)] && L.zh ? `<p class="zh">${esc(L.zh)}</p>` : ""}</div><button class="ic" data-a="sayline" data-x="${i}" aria-label="唸第 ${i + 1} 句">${ICON.say}</button></li>`).join("");
export const detail = (w, i, k, kept) => `<div class="det"><b lang="${w.l}">${esc(w.t)}</b><span lang="${w.l}">${esc(sound(w))}</span><span class="wide">${esc(w.z || "還沒有解釋")}</span><button class="ic" data-a="sayword" data-i="${i}" data-w="${k}" aria-label="聽發音">${ICON.say}</button>${w.say ? "" : `<button data-a="keepword" data-i="${i}" data-w="${k}" ${kept ? "disabled" : ""}>${kept ? "已收藏" : "收藏"}</button>`}</div>`;
export const songWords = (B, isKept) => vocabulary(B).map((w, i) => { const k = isKept(w); return `<li><div><b lang="${w.l}">${esc(headword(w))}</b><span class="rd">${esc(sound(w))}</span><p>${esc(w.z)}</p></div><button class="ic" data-a="sayvoc" data-x="${i}" aria-label="唸 ${esc(w.t)}">${ICON.say}</button><button class="ic" data-a="keepvoc" data-x="${i}" aria-label="${k ? "已收藏" : "收藏"} ${esc(w.t)}" ${k ? "disabled" : ""}>${k ? ICON.ok : ICON.add}</button></li>`; }).join("");
export function fillBox(F) {
  const left = F.gaps.filter(g => !g.ok).length;
  return left ? `<p><b>還有 ${left} 個空格。</b>播放歌曲，或按每句右邊的喇叭，選出紅框裡的字。</p><div class="row">${F.bank.map((b, i) => F.used.includes(i) ? "" : `<button data-a="fillin" data-x="${i}" lang="${b.l}">${esc(b.t)}</button>`).join("")}</div>`
    : `<p><b>全部填對了${F.miss ? `，中間選錯 ${F.miss} 次` : "，一次都沒錯"}。</b></p><div class="row"><button class="pri" data-a="refill">換一批空格</button><button data-a="mode" data-x="read">回到看歌詞</button></div>`;
}
export function audioRow(B, { loaded, timing }) {
  const m = B.song, pick = `<input type="file" id="late-audio" data-c="audio" accept="audio/*,.mp3,.wav,.m4a,.ogg">`;
  if (timing) { const L = B.lines[timing.i]; return `<p>聽到這一句開始唱，就按一下按鈕（或空白鍵）：</p><p class="lw" lang="${B.lang}">${esc(L ? lineText(L.words, B.lang) : "")}</p><div class="row"><button class="pri" data-a="mark">這一句開始了</button><button data-a="unmark" ${timing.i ? "" : "disabled"}>退回上一句</button><button data-a="cancel">取消</button><span>第 ${timing.i + 1} 句，共 ${B.lines.length} 句</span></div>`; }
  if (loaded) return `<div class="row"><p class="wide">${m.times?.length ? "歌詞會跟著你的音檔走。" : "音檔已載入。對好每一句的時間，歌詞就會跟著走。"}</p><button class="${m.times?.length ? "" : "pri"}" data-a="timing">${m.times?.length ? "重新對時間" : "開始對時間"}</button></div><div class="row"><label>換一個音檔：${pick}</label><button data-a="dropfile">移除音檔</button></div>`;
  return `<label>${m.audio ? "這個瀏覽器裡沒有這首歌的音檔，請再選一次：" : "加上這首歌的音檔（不會上傳）："}${pick}</label>`;
}

// ── 舞台 ──
export const pageSize = width => width < 620 ? 4 : 8;
/** 畫出一頁音符，回傳座標換算供小鳥使用 */
export function drawNotes(svg, B, li, pg, { width: w, height: h, top = .42, bottom = 118, hide = () => false, bird = true }) {
  const per = pageSize(w), L = B.lines[li], pad = w < 620 ? 14 : 30, u = (w - pad * 2) / per, b0 = L.b + pg * per, H = 36;
  const all = B.lines.flatMap(l => l.notes.map(n => n.m)), lo = Math.min(...all), hi = Math.max(...all), y0 = h * top, y1 = h - bottom;
  const X = b => pad + (b - b0) * u, Y = m => y1 - (m - lo) / Math.max(1, hi - lo) * (y1 - y0);
  const ns = L.notes.filter(n => n.b >= b0 - 1e-6 && n.b < b0 + per - 1e-6);
  svg.innerHTML = `<polyline class="thread" points="${ns.map(n => `${X(n.b) + Math.min(n.d * u, w - X(n.b)) / 2},${Y(n.m)}`).join(" ")}"/>` + ns.map((n, i) => {
    const x = X(n.b) + 1.5, ww = Math.max(10, Math.min(n.d * u - 3, w - x - 4)), s = hide(li, n.wi) ? "？" : n.s, wide = [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : .58), 0), fs = Math.max(9, Math.min(20, (ww - 6) / wide));   // 手機上短音符很窄，字縮小才不會被下一格蓋住；下方字幕有大字
    return `<g class="n" data-n="${i}"><rect x="${x}" y="${Y(n.m) - H / 2}" width="${ww}" height="${H}" rx="${Math.min(H, ww) / 2}"/><text x="${x + ww / 2}" y="${Y(n.m) - .5}" font-size="${fs}" lang="${L.words[n.wi].l}">${esc(s)}</text></g>`; }).join("") + (bird ? `<g class="bird"><use href="#bird-art"/></g>` : "");
  return { per, X, Y, H, u, w, ns };
}
export function placeBird(svg, G, c, b, still) {
  const bird = svg.querySelector(".bird"); if (!bird || !G.ns.length) return;
  const n = G.ns[Math.max(0, c)], nx = G.ns[c + 1], cx = k => G.X(k.b) + Math.min(26, k.d * G.u / 2), top = k => G.Y(k.m) - G.H / 2 - 42;
  const f = c < 0 ? 0 : Math.max(0, Math.min(1, (b - n.b) / ((nx ? nx.b : n.b + n.d) - n.b))), e = still || !nx ? 0 : f, x = cx(n) + ((nx ? cx(nx) : 0) - cx(n)) * e, y = top(n) + ((nx ? top(nx) : 0) - top(n)) * e - (e ? Math.sin(Math.PI * f) * 30 : 0);
  bird.setAttribute("transform", `translate(${x - 28} ${y})`);
}
