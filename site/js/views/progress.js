// View：學習紀錄與使用說明
import { esc, bar, badge } from "./ui.js";

const day = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()}`; };
export function progress({ days, total, solid, kana, kanaDue, week, ladders, tests, empty }) {
  const most = Math.max(1, ...week.map(w => w.n));
  return `<section class="band yellow"><div class="in"><h1>學習紀錄</h1>${empty ? `<p class="lead">還沒有紀錄。做一次<a href="#daily">今天的練習</a>，這裡就會開始累積。</p>` : ""}<div class="figures"><div><b>${days}</b><span>天連續練習</span></div><div><b>${total}</b><span>個單字學過</span></div><div><b>${solid}</b><span>個單字記牢了</span></div>${kana ? `<div><b>${kana}</b><span>個假名學過</span></div>` : ""}</div></div></section>
  <section class="band"><div class="in split"><div><h2>各級完成度</h2>${ladders.map(g => `<h3>${g.title}</h3><ul class="rows">${(g.kana || []).map(k => `<li><a href="#${k.id}"><span class="badge" style="--lv:#9fdfcd" lang="ja">${k.mark}</span><span>${k.name}</span></a>${bar(k.percent, k.name)}<b>${k.percent}%</b></li>`).join("")}${g.rows.map(({ level: l, progress: p }) => `<li><a href="#${l.id}">${badge(l.id)}<span>${esc(l.name)}</span></a>${p ? bar(p.total, l.name) : ""}<b>${p ? p.total : 0}%</b></li>`).join("")}</ul>`).join("")}</div>
  <div><h2>未來七天要複習的單字</h2>${kana ? `<p class="note">假名分開算，${kanaDue ? `今天該複習 ${kanaDue} 個，到<a href="#kana">五十音</a>頁複習` : "今天沒有要複習的"}。</p>` : ""}<ol class="week">${week.map(w => `<li><b>${w.n || ""}</b><i style="height:${w.n / most * 130}px"></i><span>${w.label}</span></li>`).join("")}</ol>
  <h2>最近的測驗</h2>${tests.length ? `<ul class="rows tests">${tests.slice(0, 10).map(t => `<li><span>${day(t.at)}</span><span>${esc(t.title)}</span><b>${t.right}／${t.total}</b></li>`).join("")}</ul>` : `<p class="note">還沒有測驗成績。</p>`}</div></div></section>`;
}

export const guide = () => `<section class="band yellow"><div class="in"><h1>使用說明</h1></div></section><section class="band"><div class="in guide">
  <h2>等級是怎麼分的</h2><p>日文照日本語能力試驗（日檢）的 N5 到 N1，N5 最簡單，N1 最難。英文照多益證書的五個顏色：橘色 10–215、棕色 220–465、綠色 470–725、藍色 730–855、金色 860–990。</p>
  <p>日檢從 2010 年改制後就沒有公布官方單字表，多益也沒有各分數的官方字表，所以這裡的單字和文法是參考分級，適合拿來循序練習，不等於考試範圍。</p>
  <h2>五十音頁怎麼用</h2><p>在表格裡點一個假名，會唸出讀音，並示範筆順。按「自己寫」可以用手指或滑鼠照著寫，網站會檢查每一筆的順序、方向和位置。按「學 あ行」會先看寫法，再考讀音。假名的進度和單字分開算，到期的假名在五十音頁複習。</p><p>筆順照日本小學教科書的寫法。印刷字和手寫字有些地方不一樣，例如「き」和「さ」的下半部，手寫時會分開。</p>
  <h2>每天怎麼用</h2><p>打開首頁按「開始今天的練習」。網站會從你目前的等級拿 5 個新單字，再加上最多 10 個今天到期的字，大約 10 分鐘做完。到期的字比較多時，可以到「測驗」頁選「今天該複習」，再把題數調多，一次最多考 40 題。</p>
  <h2>複習的時間怎麼算</h2><p>每個字有 0 到 5 的熟悉度。答對升一級，分別隔 1、2、4、7、15 天再出現；答錯降一級，當天就會再考。升到 3 以上算「記牢了」。</p>
  <h2>歌曲頁怎麼用</h2><p>播放的是旋律和伴奏，沒有人聲。勾選「朗讀歌詞」，每一句開始時會唸出歌詞；「循環」可以重複一句或整首；點歌詞裡的單字會出現讀音和意思；「填歌詞」會挖掉幾個字，讓你聽著填回去。</p>
  <h2>自己的歌和音檔</h2><p>在「製作」頁貼上歌詞就能做成教材。音檔只留在你選檔的那個瀏覽器，不會上傳，換裝置要再選一次。自己貼的歌詞只有你看得到。</p>
  <h2>和朋友一起用</h2><p>每個人的進度和自製教材都是分開的，互相看不到。如果頁面最下方寫著「不能存到雲端」，代表那個人沒有雲端儲存權限，還是可以正常學習，只是換裝置會從頭開始。</p>
  <h2>聽不到發音</h2><p>發音優先使用裝置或瀏覽器的語音。電腦沒有日文語音時，可以改用 Edge 或 Chrome 開啟，或在 Windows 的語言設定加裝日文語音。</p><p>iPhone 或 iPad 聽不到歌曲旋律時，先確認沒有開靜音模式。</p>
  <p class="note">TOEIC 是 ETS 的註冊商標，日本語能力試驗由國際交流基金與日本國際教育支援協會主辦。本站是個人學習用途，與這些單位無關，題目都是原創，不是考古題。</p></div></section>`;
