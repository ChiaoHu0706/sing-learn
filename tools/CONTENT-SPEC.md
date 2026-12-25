# 分級教材格式（data/<level>.json）

Teaching material for a site where Taiwanese adults learn Japanese by JLPT level and English by TOEIC score band.
All Chinese is Traditional Chinese as used in Taiwan. All material is ORIGINAL: do not copy sentences, questions or lists from real JLPT or TOEIC tests, textbooks, songs or websites.

## Levels

| id | level | meaning |
|---|---|---|
| ja-n5 … ja-n1 | JLPT N5 (easiest) to N1 | choose words and grammar that are commonly taught for exactly that level |
| en-orange | TOEIC 10–215 | first everyday and workplace words, very short sentences |
| en-brown | TOEIC 220–465 | simple office, shopping, travel, schedules |
| en-green | TOEIC 470–725 | normal business: meetings, orders, hiring, shipping, email |
| en-blue | TOEIC 730–855 | contracts, budgets, policy, marketing, logistics, formal email |
| en-gold | TOEIC 860–990 | precise, formal and nuanced business vocabulary, collocations |

The levels must feel clearly different: a N5 sentence uses only N5 grammar, a N1 sentence uses real N1 vocabulary and grammar.

## File: one JSON object, UTF-8, one word / grammar point / question / song line per text line

```
{
"id": "ja-n5",
"lang": "ja",
"words": [
{"w":"新しい","r":"あたらしい","pos":"い形容詞","zh":"新的","ex":"新[あたら]しい靴[くつ]を買[か]いました。","exZh":"我買了新鞋子。"}
],
"grammar": [
{"p":"〜てください","zh":"請…","how":"動詞て形＋ください","note":"用來客氣地請對方做某件事。","ex":[["ここに座[すわ]ってください。","請坐這裡。"],["ゆっくり話[はな]してください。","請慢慢說。"]]}
],
"questions": [
{"k":"grammar","q":"暑[あつ]いですね。窓[まど]を＿＿ください。","opts":["開けて","開けた","開ける","開け"],"a":0,"zh":"好熱喔。請打開窗戶。","why":"「〜てください」前面要接動詞て形。"}
],
"song": {
"id":"ja-n5-song","title":"…","zh":"中文歌名","scene":"cafe","bpm":100,
"lines":[
{"t":"空[そら] は 青い[あおい]、 一日[いちにち] が 始まる[はじまる]","zh":"天空很藍，一天開始了","n":"G4 E4 E4 F4 G4 G4 A4 A4 A4 G4 F4 F4 E4 D4 D4:1","ch":"C C F G"}
],
"gloss":{"空":"天空","は":"主題助詞，讀作 wa","青い":"藍色的","一日":"一天","が":"主格助詞","始まる":"開始"}
}
}
```

### Counts per level
words exactly 40, grammar exactly 8, questions exactly 12 (6 with "k":"vocab", 6 with "k":"grammar"), song exactly 1 with exactly 6 lines.

### words
- Japanese: `w` normal spelling, `r` full kana reading (hiragana; katakana for loanwords), dictionary form. `ex` is one natural sentence that uses the word at the level; EVERY kanji run in `ex` is followed at once by its hiragana reading in square brackets, and the bracket holds the reading of exactly that run, with okurigana outside: `食[た]べる`, `図書館[としょかん]`. No kanji without a bracket.
- English: `w` base form (lowercase unless a proper noun; short collocations allowed at blue and gold), `r` General American IPA without slashes, `ex` one natural sentence, 6–20 words depending on level, no brackets.
- `pos`: 名詞, 動詞, い形容詞, な形容詞, 副詞, 接續詞, 慣用語, 外來語 … for Japanese; 名詞, 動詞, 形容詞, 副詞, 片語, 介系詞 … for English.
- `zh`: short meaning, at most 12 characters, matching the use in `ex`. `exZh`: natural translation.
- Mix parts of speech. No duplicates inside a file or with another level of the same language. Do not use these words, which the site already teaches as themes: 犬 猫 鳥 魚 うさぎ 馬 象 熊 ご飯 パン 卵 りんご 水 お茶 麺 デザート 駅 切符 空港 地図 ホテル スーツケース パスポート 席 雨 雪 風 雲 春 夏 秋 冬 嬉しい 悲しい 疲れた 怖い 楽しい 寂しい 忙しい 優しい ドア 窓 椅子 机 台所 お風呂 鍵 時計 食べる 飲む 読む 書く 聞く 話す 歌う 歩く 歌 声 ギター ピアノ 太鼓 踊る コンサート 歌詞 / dog cat bird fish rabbit horse elephant bear rice bread egg apple water tea noodles dessert station ticket airport map hotel suitcase passport seat rain snow wind cloud spring summer autumn winter happy sad tired scary fun lonely busy kind door window chair desk kitchen bath key clock eat drink read write listen speak sing walk song voice guitar piano drum dance concert lyrics. (They may appear inside sentences.)

### grammar
- `p` pattern, `zh` meaning, `how` how to build it, `note` one sentence on nuance or a common mistake Taiwanese learners make, `ex` exactly two [sentence, Chinese] pairs. Japanese sentences use the bracket readings.
- English levels: grammar and usage tested at that score (tenses, prepositions, word families, relative clauses, participles, subjunctive, inversion, collocation …).

### questions
- One blank written `＿＿` (two full-width low lines) in `q`. Exactly four different `opts`, exactly ONE correct; `a` is its index 0–3. Spread the answers over 0, 1, 2 and 3. The wrong options must be clearly wrong to a teacher, but tempting.
- Japanese `q` uses bracket readings. `opts` have no brackets. A vocab question must not give the answer away in `q`.
- `zh` is the translation of the completed sentence. `why` explains in one or two sentences why the answer is right (and the main trap).

### song
- An original lyric in the level's vocabulary and grammar, about something ordinary (work, commute, weather, friends, travel, a goal). 6 lines, a small story, natural when read aloud. Original melody, not a known tune.
- `scene` is one of: sun, rain, train, lunch, sea, office, cafe, autumn, snow, airport. Pick the best fit.
- `t`: tokens separated by one normal space. Japanese: one word or particle per token, `漢字[よみ]` where the bracket is the reading of the WHOLE token (`青い[あおい]`, not `青[あお]い`). English: syllables of a word separated by `·` (`meet·ing`). Punctuation is attached to the end of a token.
- `n`: one note per Japanese mora (small ゃゅょぁぃぅぇぉ join the kana before them; っ ん ー each count as one) or per English syllable, in order, separated by one space. A note is `NAME` + octave + optional `:beats`; without `:beats` it lasts 0.5. Notes only from C4 D4 E4 F4 G4 A4 B4 C5 D5 E5. Beats are multiples of 0.5.
- Each line lasts EXACTLY 8 beats in total, so a line has at most 15 notes. End lines on a longer note. Put chord tones on beats 0, 2, 4 and 6, move mostly by step, repeat a short motif, end the last line on C.
- `ch`: exactly four chords, one per two beats, from C F G Am Dm Em.
- `bpm` 80–120.
- `gloss`: every different token (without punctuation and without `·`; English in lowercase) mapped to a short Traditional Chinese explanation; for inflected forms add the dictionary form, for particles say which particle.

## Check

Run this and fix everything it reports, until it prints OK:

powershell -NoProfile -ExecutionPolicy Bypass -File <tools folder>\check.ps1 <level id>
