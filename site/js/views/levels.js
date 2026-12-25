// View：分級課程列表、單一等級的總覽與文法
import { esc, bar, crumbs, sentence, ICON } from "./ui.js";

const row = ({ level: l, progress: p, mine }) => `<li style="--lv:${l.color}"><a class="mark" href="#${l.id}" tabindex="-1" aria-hidden="true">${l.mark}</a>
  <div><h3><a href="#${l.id}">${esc(l.name)}${l.range ? ` ${l.range}` : ""}</a>${mine ? `<span class="tag">目前等級</span>` : ""}</h3><p>${esc(l.can)}</p></div>
  <div class="meter">${p ? `${bar(p.total, "完成度")}<span>完成 ${p.total}%，學過 ${p.words.seen}／${p.words.total} 個字</span>` : `<span>沒有載入成功，點進去可以重新載入</span>`}</div><a class="btn" href="#${l.id}">進入課程</a></li>`;

const kanaRow = k => `<li style="--lv:#9fdfcd"><a class="mark" href="#kana" tabindex="-1" aria-hidden="true" lang="ja">あ</a>
  <div><h3><a href="#kana">五十音</a></h3><p>平假名和片假名的表格、發音、筆順和練習。還不認得假名的話，從這裡開始。</p></div>
  <div class="meter">${bar(k.percent, "完成度")}<span>學過 ${k.seen}／${k.total} 個假名</span></div><a class="btn" href="#kana">學五十音</a></li>`;

export const levels = groups => `<section class="band yellow"><div class="in"><h1>分級課程</h1><p class="lead">不確定從哪裡開始，可以先做<a href="#placement">程度檢測</a>，大約 5 分鐘。</p></div></section>
  ${groups.map(g => `<section class="band"><div class="in"><h2>${g.title}</h2><p class="note">${g.note}</p><ol class="levels">${g.kana ? kanaRow(g.kana) : ""}${g.rows.map(row).join("")}</ol></div></section>`).join("")}`;

const TABS = [["", "總覽"], ["-words", "單字"], ["-grammar", "文法"], ["-song", "歌曲"], ["-test", "小測驗"]];
export const levelHead = (l, tab, { title, extra = "" } = {}) => `<section class="band lvband" style="--lv:${l.color}"><div class="in">
  ${crumbs([["首頁", "#home"], ["分級課程", "#levels"], ...(tab ? [[l.name, "#" + l.id], [TABS.find(t => t[0] === tab)[1]]] : [[l.name]])])}
  <div class="lvtop"><span class="mark" aria-hidden="true">${l.mark}</span><div><h1>${esc(title || `${l.name}${l.range ? ` ${l.range}` : ""}`)}</h1>${tab ? "" : `<p>${esc(l.can)}</p>`}</div>${extra}</div>
  <nav class="tabs scroll" aria-label="${esc(l.name)}課程">${TABS.map(([t, text]) => `<a href="#${l.id}${t}" ${t === tab ? 'aria-current="page"' : ""}>${text}</a>`).join("")}</nav></div></section>`;

export function level({ level: l, data, progress: p, mine, next }) {
  const step = (href, name, text, percent, label) => `<li><a href="#${href}"><b>${name}</b><span>${esc(text)}</span>${bar(percent, name)}<small>${label}</small></a></li>`;
  return levelHead(l, "", { extra: mine ? `<span class="tag">目前等級</span>` : `<button data-a="setlevel" data-x="${l.id}">設為目前等級</button>` }) +
    `<section class="band"><div class="in"><div class="hd"><h2>完成 ${p.total}%</h2>${mine ? `<a class="btn pri" href="#daily">開始今天的練習</a>` : ""}</div>${bar(p.total, "整體完成度")}${l.id === "ja-n5" ? `<p class="lead">還不認得假名的話，先學<a href="#kana">五十音</a>。</p>` : ""}
    <ol class="steps">${p.units.map((u, i) => step(`${l.id}-words-${i + 1}`, `單字 第 ${i + 1} 課`, data.words.slice(i * 10, i * 10 + 4).map(w => w[l.lang]).join("、") + "…", u.percent, `學過 ${u.seen}／${u.total} 個字`)).join("")}
    ${step(`${l.id}-grammar`, "文法", data.grammar.slice(0, 3).map(g => g.p).join("、") + "…", p.grammar, `看懂 ${p.read}／${data.grammar.length} 個`)}
    ${step(`${l.id}-song`, "歌曲", `${data.song.title}（${data.song.zh}）`, 0, "跟唱、填歌詞").replace(/<div class="bar"[\s\S]*?<\/div>/, "")}
    ${step(`${l.id}-test`, "小測驗", `${data.questions.length} 題單字和文法`, Math.max(0, p.best), p.best < 0 ? "還沒考過" : `最高 ${p.best} 分`)}</ol>
    ${next ? `<p class="after">學完這一級，接著是 <a href="#${next.id}">${esc(next.name)}</a>。</p>` : ""}</div></section>`;
}

export const grammar = ({ level: l, data, read }) => levelHead(l, "-grammar", { title: `${l.name} 文法` }) + `<section class="band"><div class="in"><ol class="grammar">${data.grammar.map((g, i) => `<li id="g${i + 1}">
  <div><h2 lang="${l.lang}">${esc(g.p)}</h2><p class="m">${esc(g.zh)}</p><p class="how"><b>接法</b>${esc(g.how)}</p><p>${esc(g.note)}</p><label class="chk"><input type="checkbox" id="read-${i}" data-c="read" data-x="${i}" ${read[i] ? "checked" : ""}>看懂了</label></div>
  <ul>${g.ex.map(([t, zh], k) => `<li><button class="ic" data-a="sayex" data-x="${i},${k}" aria-label="唸例句">${ICON.say}</button><div><p class="ex" lang="${l.lang}">${sentence(t, l.lang)}</p><p class="note">${esc(zh)}</p></div></li>`).join("")}</ul></li>`).join("")}</ol>
  <p class="after"><a class="btn pri" href="#${l.id}-song">接著聽歌</a> <a class="btn" href="#${l.id}-test">做小測驗</a></p></div></section>`;
