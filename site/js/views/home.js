// View：首頁
import { esc, poster, art, bar, ICON } from "./ui.js";
import { LANG_NAME } from "../models/language.js";

const stairs = (levels, mine) => `<ol class="stairs">${levels.map(({ level: l, progress }, i) => `<li style="--lv:${l.color};--h:${i}"><a href="#${l.id}" ${l.id === mine ? 'aria-current="true"' : ""}><b>${l.mark}</b><span>${esc(l.step)}</span><small>${l.range || (progress ? `${progress.words.total} 個單字` : "")}</small><em>${progress ? `${progress.total}%` : ""}</em></a></li>`).join("")}</ol>`;

const kanaLine = k => k.h || k.k ? `五十音：平假名學過 ${k.h}／${k.total}，片假名學過 ${k.k}／${k.total}${k.due ? `，今天該複習 ${k.due} 個` : ""}` : "還不認得假名，先學五十音";
/** 假名不在「今天的練習」裡，所以在按鈕下面另外提醒 */
const kanaTip = k => !k.any ? `還不認得假名？<a href="#kana">先學五十音</a>` : k.due ? `今天該複習 ${k.due} 個假名，<a href="#kana">去複習</a>` : k.h && k.h < k.total ? `平假名學過 ${k.h}／${k.total}，<a href="#kana">繼續學五十音</a>` : "";
export function home({ lang, level, progress, plan, days, done, song, ladders, songs, themes, kana }) {
  const tip = kana && kanaTip(kana);
  return `<section class="band yellow hero"><div class="in">
    <div class="pitch"><h1>學日文和英文，從你的程度開始</h1>
      <p>日文照日檢 N5 到 N1，英文照多益的五個分數區間。每一級都有單字、文法、歌曲和小測驗。</p>
      <div class="row"><a class="btn pri" href="#daily">${done ? "今天練完了，再練一回" : "開始今天的練習"}</a><a class="btn" href="#placement">測我的程度</a></div>${tip ? `<p class="first">${tip}</p>` : ""}
    </div>
    ${song ? `<a class="stagecard" href="#${esc(song.id)}">${art(song.scene)}<svg id="hero-notes" aria-hidden="true"></svg><span class="cap"><b lang="${song.lang}">${esc(song.title)}</b><span>${esc(song.zh)}</span><i>${ICON.play}</i></span></a>` : `<div class="stagecard">${art("sun")}</div>`}
  </div></section>
  <section class="band today"><div class="in">
    <div><b>${plan.dueTotal}</b><span>個單字今天該複習</span></div><div><b>${plan.fresh.length}</b><span>個新單字</span></div><div><b>${days}</b><span>天連續練習</span></div>
    <a href="#${level.id}" style="--lv:${level.color}"><b>${level.mark}</b><span>${LANG_NAME[lang]}目前等級${progress ? `，完成 ${progress.total}%` : ""}</span>${progress ? bar(progress.total, "完成度") : ""}</a>
  </div></section>
  <section class="band"><div class="in"><h2>選一個等級</h2><div class="ladders">
    ${ladders.map(x => `<div><h3>${x.title}</h3>${stairs(x.levels, x.mine)}${x.kana ? `<p class="base"><a href="#kana"><b lang="ja">あ</b><span>${kanaLine(x.kana)}</span></a></p>` : ""}</div>`).join("")}</div></div></section>
  <section class="band lilac"><div class="in"><div class="hd"><h2>先聽一首歌</h2><a class="btn" href="#songs">全部歌曲</a></div><div class="posters">${songs.map(poster).join("")}</div></div></section>
  <section class="band"><div class="in"><h2>一個等級怎麼學</h2><ol class="path">
    <li><b>單字</b><p>一課 10 個字，先看字卡，再聽發音。</p></li><li><b>文法</b><p>8 個重點，每個都有接法、例句和容易弄錯的地方。</p></li>
    <li><b>歌曲</b><p>用這一級的單字和文法寫成的歌，可以放慢、循環、填歌詞。</p></li><li><b>小測驗</b><p>12 題單字和文法題，每題都有解說。</p></li></ol>
    <p class="note">答對的字會隔 1、2、4、7、15 天再出現，答錯的當天就會再考一次。</p></div></section>
  <section class="band pink"><div class="in split"><div><h2>想學的歌、課本的單字，都能變成教材</h2><p>貼上歌詞或單字，網站會拆成可以點、可以唱、可以考的教材。</p><a class="btn pri" href="#make">製作教材</a></div>
    <div><h3>生活主題單字</h3><div class="chips">${themes.map(d => `<a href="#deck-${d.id}">${esc(d.name)}</a>`).join("")}</div></div></div></section>`;
}
