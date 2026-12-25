// 教材資料：單字、歌曲、詞義。要增加內建教材，改這個檔案就好。

// 單字：英文|音標|日文|假名|中文|英文例句|日文例句（漢字[讀音]）|中文例句
export const THEMES = [
["animal","動物",`
dog|dɔːɡ|犬|いぬ|狗|The dog is running in the park.|犬[いぬ]が公園[こうえん]を走[はし]っています。|狗在公園裡跑。
cat|kæt|猫|ねこ|貓|The cat sleeps on my bed.|猫[ねこ]が私[わたし]のベッドで寝[ね]ています。|貓睡在我的床上。
bird|bɝːd|鳥|とり|鳥|A bird is singing outside.|外[そと]で鳥[とり]が鳴[な]いています。|外面有隻鳥在叫。
fish|fɪʃ|魚|さかな|魚|This fish lives in the river.|この魚[さかな]は川[かわ]にいます。|這種魚住在河裡。
rabbit|ˈræbɪt|うさぎ|うさぎ|兔子|The rabbit eats carrots.|うさぎはにんじんを食[た]べます。|兔子吃紅蘿蔔。
horse|hɔːrs|馬|うま|馬|I want to ride a horse.|馬[うま]に乗[の]りたいです。|我想騎馬。
elephant|ˈelɪfənt|象|ぞう|大象|An elephant has a long trunk.|象[ぞう]は鼻[はな]が長[なが]いです。|大象的鼻子很長。
bear|ber|熊|くま|熊|Bears like honey.|熊[くま]は蜂蜜[はちみつ]が好[す]きです。|熊喜歡蜂蜜。`],
["food","食物",`
rice|raɪs|ご飯|ごはん|米飯|I eat rice every day.|毎日[まいにち]ご飯[はん]を食[た]べます。|我每天都吃米飯。
bread|bred|パン|パン|麵包|I bought fresh bread.|焼[や]きたてのパンを買[か]いました。|我買了剛出爐的麵包。
egg|eɡ|卵|たまご|蛋|I boiled two eggs.|卵[たまご]を二[ふた]つゆでました。|我煮了兩顆蛋。
apple|ˈæpəl|りんご|りんご|蘋果|This apple is sweet.|このりんごは甘[あま]いです。|這顆蘋果很甜。
water|ˈwɔːtər|水|みず|水|Some water, please.|お水[みず]をください。|請給我水。
tea|tiː|お茶|おちゃ|茶|Would you like some tea?|お茶[ちゃ]はいかがですか。|要喝點茶嗎？
noodles|ˈnuːdəlz|麺|めん|麵|These noodles are hot.|この麺[めん]は熱[あつ]いです。|這碗麵很燙。
dessert|dɪˈzɝːt|デザート|デザート|甜點|Let's order dessert.|デザートを頼[たの]みましょう。|我們點甜點吧。`],
["travel","旅行",`
station|ˈsteɪʃən|駅|えき|車站|Where is the station?|駅[えき]はどこですか。|車站在哪裡？
ticket|ˈtɪkɪt|切符|きっぷ|車票|I lost my ticket.|切符[きっぷ]をなくしました。|我把車票弄丟了。
airport|ˈerpɔːrt|空港|くうこう|機場|We arrived at the airport.|空港[くうこう]に着[つ]きました。|我們到機場了。
map|mæp|地図|ちず|地圖|Look at this map.|この地図[ちず]を見[み]てください。|請看這張地圖。
hotel|hoʊˈtel|ホテル|ホテル|飯店|The hotel is near the sea.|ホテルは海[うみ]の近[ちか]くです。|飯店在海邊附近。
suitcase|ˈsuːtkeɪs|スーツケース|スーツケース|行李箱|My suitcase is heavy.|スーツケースが重[おも]いです。|我的行李箱很重。
passport|ˈpæspɔːrt|パスポート|パスポート|護照|Please show your passport.|パスポートを見[み]せてください。|請出示護照。
seat|siːt|席|せき|座位|Is this seat free?|この席[せき]は空[あ]いていますか。|這個座位是空的嗎？`],
["weather","天氣與季節",`
rain|reɪn|雨|あめ|雨|It started to rain.|雨[あめ]が降[ふ]り始[はじ]めました。|開始下雨了。
snow|snoʊ|雪|ゆき|雪|Snow covered the mountain.|山[やま]は雪[ゆき]で覆[おお]われました。|雪覆蓋了整座山。
wind|wɪnd|風|かぜ|風|The wind is strong today.|今日[きょう]は風[かぜ]が強[つよ]いです。|今天風很大。
cloud|klaʊd|雲|くも|雲|There isn't a cloud in the sky.|空[そら]に雲[くも]が一[ひと]つもありません。|天空一朵雲都沒有。
spring|sprɪŋ|春|はる|春天|Flowers bloom in spring.|春[はる]に花[はな]が咲[さ]きます。|春天花會開。
summer|ˈsʌmər|夏|なつ|夏天|We swim in summer.|夏[なつ]に泳[およ]ぎます。|我們夏天游泳。
autumn|ˈɔːtəm|秋|あき|秋天|Leaves turn red in autumn.|秋[あき]に葉[は]が赤[あか]くなります。|秋天葉子會變紅。
winter|ˈwɪntər|冬|ふゆ|冬天|Winter here is very cold.|ここの冬[ふゆ]はとても寒[さむ]いです。|這裡的冬天很冷。`],
["feeling","心情",`
happy|ˈhæpi|嬉しい|うれしい|開心|I'm happy to see you.|会[あ]えて嬉[うれ]しいです。|很高興見到你。
sad|sæd|悲しい|かなしい|難過|The ending was sad.|悲[かな]しい結末[けつまつ]でした。|結局很悲傷。
tired|ˈtaɪərd|疲れた|つかれた|累|I'm tired today.|今日[きょう]は疲[つか]れました。|我今天很累。
scary|ˈskeri|怖い|こわい|可怕|That movie was scary.|あの映画[えいが]は怖[こわ]かったです。|那部電影很可怕。
fun|fʌn|楽しい|たのしい|好玩|The party was fun.|パーティーは楽[たの]しかったです。|派對很好玩。
lonely|ˈloʊnli|寂しい|さびしい|寂寞|I feel lonely at night.|夜[よる]は寂[さび]しいです。|晚上我覺得寂寞。
busy|ˈbɪzi|忙しい|いそがしい|忙碌|She is busy this week.|彼女[かのじょ]は今週[こんしゅう]忙[いそが]しいです。|她這週很忙。
kind|kaɪnd|優しい|やさしい|親切|My teacher is kind.|私[わたし]の先生[せんせい]は優[やさ]しいです。|我的老師很親切。`],
["home","家裡",`
door|dɔːr|ドア|ドア|門|Please close the door.|ドアを閉[し]めてください。|請關門。
window|ˈwɪndoʊ|窓|まど|窗戶|Open the window, please.|窓[まど]を開[あ]けてください。|請打開窗戶。
chair|tʃer|椅子|いす|椅子|This chair is comfortable.|この椅子[いす]は座[すわ]りやすいです。|這張椅子很好坐。
desk|desk|机|つくえ|書桌|My phone is on the desk.|携帯[けいたい]は机[つくえ]の上[うえ]にあります。|我的手機在書桌上。
kitchen|ˈkɪtʃən|台所|だいどころ|廚房|Mom is in the kitchen.|母[はは]は台所[だいどころ]にいます。|媽媽在廚房。
bath|bæθ|お風呂|おふろ|泡澡|I take a bath every night.|毎晩[まいばん]お風呂[ふろ]に入[はい]ります。|我每晚泡澡。
key|kiː|鍵|かぎ|鑰匙|I can't find my key.|鍵[かぎ]が見[み]つかりません。|我找不到鑰匙。
clock|klɑːk|時計|とけい|時鐘|The clock is five minutes fast.|この時計[とけい]は五分[ごふん]進[すす]んでいます。|這個時鐘快了五分鐘。`],
["action","動作",`
eat|iːt|食べる|たべる|吃|Let's eat together.|一緒[いっしょ]に食[た]べましょう。|一起吃吧。
drink|drɪŋk|飲む|のむ|喝|I drink coffee in the morning.|朝[あさ]、コーヒーを飲[の]みます。|我早上喝咖啡。
read|riːd|読む|よむ|讀|I read before bed.|寝[ね]る前[まえ]に本[ほん]を読[よ]みます。|我睡前看書。
write|raɪt|書く|かく|寫|Write your name here.|ここに名前[なまえ]を書[か]いてください。|請在這裡寫名字。
listen|ˈlɪsən|聞く|きく|聽|I listen to music on the train.|電車[でんしゃ]で音楽[おんがく]を聞[き]きます。|我在電車上聽音樂。
speak|spiːk|話す|はなす|說話|Please speak slowly.|ゆっくり話[はな]してください。|請說慢一點。
sing|sɪŋ|歌う|うたう|唱歌|She sings very well.|彼女[かのじょ]はとても上手[じょうず]に歌[うた]います。|她唱得很好。
walk|wɔːk|歩く|あるく|走路|I walk to school.|歩[ある]いて学校[がっこう]へ行[い]きます。|我走路上學。`],
["music","音樂",`
song|sɔːŋ|歌|うた|歌曲|I love this song.|この歌[うた]が大好[だいす]きです。|我很愛這首歌。
voice|vɔɪs|声|こえ|（人的）聲音|You have a nice voice.|いい声[こえ]ですね。|你的聲音真好聽。
guitar|ɡɪˈtɑːr|ギター|ギター|吉他|He plays the guitar.|彼[かれ]はギターを弾[ひ]きます。|他會彈吉他。
piano|piˈænoʊ|ピアノ|ピアノ|鋼琴|I practice the piano every day.|毎日[まいにち]ピアノを練習[れんしゅう]します。|我每天練鋼琴。
drum|drʌm|太鼓|たいこ|鼓|I can hear the drums.|太鼓[たいこ]の音[おと]が聞[き]こえます。|我聽得到鼓聲。
dance|dæns|踊る|おどる|跳舞|Let's dance!|踊[おど]りましょう！|來跳舞吧！
concert|ˈkɑːnsərt|コンサート|コンサート|演唱會|The concert starts at seven.|コンサートは七時[しちじ]に始[はじ]まります。|演唱會七點開始。
lyrics|ˈlɪrɪks|歌詞|かし|歌詞|I remember all the lyrics.|歌詞[かし]を全部[ぜんぶ]覚[おぼ]えています。|我記得全部的歌詞。`]
];

// 音節切法（沒列出的字由程式推測）
export const SYL = Object.fromEntries(("el·e·phant rab·bit ap·ple wa·ter noo·dles des·sert sta·tion tick·et air·port ho·tel suit·case pass·port sum·mer au·tumn win·ter hap·py scar·y lone·ly bus·y win·dow kitch·en lis·ten gui·tar pi·an·o con·cert lyr·ics ev·ery ev·ery·thing ev·ery·one ev·ery·bod·y ev·ery·day ev·ery·where some·thing some·times some·one some·bod·y some·where some·day some·how may·be for·ev·er love·ly birth·day na·ked wick·ed sa·cred ha·tred be·lov·ed crook·ed rug·ged rag·ged wretch·ed care·ful ware·house re·spec·tive·ly pro·pri·e·tar·y pro·cure·ment ca·ve·at fi·du·ci·ar·y pur·su·ant sup·pli·er em·ploy·ee ex·pe·ri·enced u·su·al·ly li·a·ble ré·su·mé im·me·di·ate·ly fore·see·a·ble").split(" ").map(s => [s.replace(/·/g, ""), s.split("·")]));

// 歌曲：每行 [歌詞, 中文, 音符]。音符寫法 音名:拍數，省略拍數就是半拍；每行共 8 拍。
// 英文用 · 分音節；日文用 漢字[讀音]，空白分詞。ch 是每 2 拍一個和弦。
export const SONGS = [
{ id:"sun", scene:"sun", bpm:104, zh:"早安，太陽", ch:["C C F G","C C F G","F F C G","C C G C"],
  en:{ t:"Good morning, sun", l:[
    ["Good morn·ing, good morn·ing, sun","早安，早安，太陽","G4:1 C5:1 G4:1 A4:1 C5:1 A4:1 G4:2"],
    ["The sky is blue, the day has be·gun","天空很藍，一天開始了","G4 E4:1 F4 G4:2 A4 G4:1 F4 E4 D4:1.5"],
    ["I wash my face and eat my bread","我洗臉，吃麵包","A4 C5:1 A4 F4:2 G4 C5:1 B4 G4:2"],
    ["Good morn·ing, good morn·ing, let's go","早安，早安，出發吧","G4:1 C5:1 G4:1 E4:1 F4:1 D4:1 D4 C4:1.5"]]},
  ja:{ t:"おはよう、太陽", l:[
    ["おはよう、 おはよう、 太陽[たいよう]","早安，早安，太陽","G4 G4 C5 G4 G4 G4 C5 G4 A4:1 C5:1 A4 G4:1.5"],
    ["空[そら] は 青い[あおい]、 一日[いちにち] が 始まる[はじまる]","天空很藍，一天開始了","G4 E4 E4 F4 G4 G4 A4 A4 A4 G4 F4 F4 E4 D4 D4:1"],
    ["顔[かお] を 洗って[あらって]、 パン を 食べる[たべる]","洗臉，吃麵包","A4 A4 C5:1 C5 A4 A4 F4 G4 G4 C5:1 B4 B4 G4:1"],
    ["おはよう、 おはよう、 いってきます","早安，早安，我出門了","G4 G4 C5 G4 G4 G4 C5 G4 F4 F4 F4 D4 D4 C4:1.5"]]}},
{ id:"rain", scene:"rain", bpm:88, zh:"雨天的路", ch:["Am F C C","Am F G G","F F G C","Am C G C"],
  en:{ t:"Rain on the street", l:[
    ["Rain is fall·ing on the street","雨落在街上","A4:1.5 A4 C5:1 A4:1 G4 G4 E4:3"],
    ["Drops are danc·ing at my feet","雨滴在我腳邊跳舞","A4:1.5 A4 C5:1 D5:1 B4 B4 G4:3"],
    ["O·pen your um·brel·la wide","把你的傘大大撐開","C5:1 A4 A4 A4 C5:1.5 D5:2 C5:2"],
    ["Come and walk here by my side","來我身邊一起走","A4:1 G4:1 E4:1 G4:1 D4:1 D4:1 C4:2"]]},
  ja:{ t:"雨の日の道", l:[
    ["雨[あめ] が 降る[ふる]、 静かな[しずかな] 道[みち]","下雨了，安靜的路","A4 A4 A4:1 C5:1 A4:1 G4 G4 G4 E4 E4 E4:1.5"],
    ["しずく が 足元[あしもと] で 踊る[おどる]","水滴在腳邊跳舞","A4 A4 C5 A4 C5 C5 D5 C5 B4 B4 B4:1 G4:2"],
    ["傘[かさ] を 大きく[おおきく] 広げて[ひろげて]","把傘大大撐開","C5 A4 A4:1 C5 C5 A4 A4 B4 B4 D5:1 C5:2"],
    ["隣[となり] を 一緒に[いっしょに] 歩こう[あるこう]","在身邊一起走吧","A4 A4 G4 G4 E4 E4 G4 G4 D4 D4 D4:1 C4:2"]]}},
{ id:"train", scene:"train", bpm:112, zh:"末班車", ch:["F G C C","F G Am Am","F G C Am","F G C C"],
  en:{ t:"Last train tonight", l:[
    ["Cit·y lights are shin·ing bright","城市的燈光閃閃發亮","A4:1 C5:1 B4:1 G4:1 E4:1 G4:1 G4:2"],
    ["We catch the last train to·night","我們趕上今晚的末班車","A4 A4:1 C5 D5:1 B4:1 A4:1 C5:3"],
    ["From the win·dow, I can see","從窗戶望出去，我能看見","A4 A4 C5:1 B4:2 G4 C5 E5:3"],
    ["My home·town is wait·ing for me","我的家鄉正在等我","A4 C5:1 A4 B4:1 D5:1 C5 D5 C5:3"]]},
  ja:{ t:"今夜の終電", l:[
    ["街[まち] の 明かり[あかり] が 光る[ひかる]","街上的燈光亮著","A4 A4 C5:1 B4 B4 G4 G4 E4:1 G4:1 G4:2"],
    ["今夜[こんや] の 終電[しゅうでん] に 乗る[のる]","搭上今晚的末班車","A4 A4 C5 C5 D5 D5 B4 B4 A4:1 C5:1 C5:2"],
    ["窓[まど] の 外[そと] を 見ている[みている]","我看著窗外","A4 A4 C5:1 B4 B4 D5:1 G4 C5 E5:1 E5:2"],
    ["ふるさと が 待っている[まっている]","故鄉正在等著","A4 A4 C5 C5 B4:1 D5:1 C5 C5 D5:1 C5:2"]]}},
{ id:"lunch", scene:"lunch", bpm:120, zh:"午餐吃什麼", ch:["C Am Dm G","C Am Dm G","C Am Dm G","C Am G C"],
  en:{ t:"What's for lunch?", l:[
    ["I'm so hun·gry, what's for lunch?","我好餓，午餐吃什麼？","G4:1 G4:1 A4:1 E4:1 F4:1 A4:1 G4:2"],
    ["Rice and eggs, I eat so much","米飯和蛋，我吃好多","G4:1 E4:1 A4:2 F4 A4:1 A4 B4:2"],
    ["Hot green tea and ap·ple pie","熱綠茶和蘋果派","C5:1 C5:1 A4:1 A4:1 F4:1 A4:1 G4:2"],
    ["Thank you, that was ver·y nice","謝謝，真的很好吃","G4:1 E4:1 A4:1 A4:1 B4:1 B4:1 C5:2"]]},
  ja:{ t:"お昼ご飯は何？", l:[
    ["お腹[おなか] が すいた、 昼ご飯[ひるごはん] は 何[なに]？","肚子餓了，午餐是什麼？","G4 G4 G4 E4 A4 A4 A4:1 F4 F4 A4 A4 G4 G4 B4 G4"],
    ["ご飯[ごはん] と 卵[たまご] を たくさん 食べる[たべる]","吃好多飯和蛋","G4 G4 G4 E4 A4 A4 C5 A4 F4 F4 A4 A4 B4 B4 G4:1"],
    ["熱い[あつい] お茶[おちゃ] と りんご の パイ","熱茶和蘋果派","C5 C5 G4:1 A4 A4 C5:1 F4 F4 A4 A4 B4:1 G4:1"],
    ["ごちそうさま、 おいしかった","謝謝招待，很好吃","G4 G4 E4 E4 A4:1 A4:1 B4 B4 D5 B4 C5 C5:1.5"]]}}
];

// 歌裡每個字的意思
export const GLOSS = {
en:`good=好的;morning=早晨;sun=太陽;the=這、那（定冠詞）;sky=天空;is=是；接形容詞時常不用翻，接 V-ing 表示「正在…」;blue=藍色的;day=一天;has=有；後面接過去分詞時是完成式「已經…」;begun=開始（begin 的過去分詞）;i=我;wash=洗;my=我的;face=臉;and=和;eat=吃;bread=麵包;let's=我們來…吧;go=去、出發;rain=雨;falling=落下（fall 的進行式）;on=在…上;street=街道;drops=水滴;are=是；接形容詞時常不用翻，接 V-ing 表示「正在…」;dancing=跳舞（dance 的進行式）;at=在;feet=腳（foot 的複數）;open=打開;your=你的;umbrella=雨傘;wide=大大地（張開）；寬的;come=來;walk=走路;here=這裡;by=在…旁邊;side=旁邊;city=城市;lights=燈光;shining=閃耀（shine 的進行式）;bright=明亮地;we=我們;catch=趕上、抓住;last=最後的;train=火車、列車;tonight=今晚;from=從;window=窗戶;can=能夠;see=看見;hometown=家鄉;waiting=等待（wait 的進行式）;for=給、為了；接在 wait 後面表示等的對象，接三餐表示「當作」;me=我（受格）;i'm=我（I am 的縮寫，接形容詞或 V-ing 時不翻成「是」）;so=非常;hungry=餓的;what's=是什麼（what is）;lunch=午餐;rice=米飯;eggs=蛋（複數）;much=很多;hot=熱的;green=綠色的;tea=茶;apple=蘋果;pie=派;thank=感謝;you=你;that=那個;was=是（過去式）;very=非常;nice=很棒的`,
ja:`おはよう=早安;太陽=太陽;空=天空;は=主題助詞，讀作 wa;青い=藍色的;一日=一天;が=主格助詞;始まる=開始;顔=臉;を=助詞，讀作 o：標示受詞，或走路、跑步等移動時經過的地方;洗って=洗（洗う 的て形）;パン=麵包;食べる=吃;いってきます=我出門了;雨=雨;降る=下（雨、雪）;静かな=安靜的;道=路;しずく=水滴;足元=腳邊;で=助詞：在…（動作地點），或「用、搭」（工具、方法）;踊る=跳舞;傘=雨傘;大きく=大大地;広げて=張開（広げる 的て形）;隣=旁邊;一緒に=一起;歩こう=走吧（歩く 的意向形）;街=街道、城市;の=的;明かり=燈光;光る=發光;今夜=今晚;終電=末班車;に=助詞：標示對象、目的地、時間或存在的地點;乗る=搭乘;窓=窗戶;外=外面;見ている=正在看（見る）;ふるさと=故鄉;待っている=正在等（待つ）;お腹=肚子;すいた=餓了（すく 的過去式）;昼ご飯=午餐;何=什麼;ご飯=飯;と=助詞：和、跟；也用來引出說的話或想法;卵=蛋;たくさん=很多;熱い=熱的、燙的;お茶=茶;りんご=蘋果;パイ=派;ごちそうさま=謝謝招待（吃完時說）;おいしかった=很好吃（過去式）`
};
for (const k in GLOSS) GLOSS[k] = Object.fromEntries(GLOSS[k].split(";").map(s => { const i = s.indexOf("="); return [s.slice(0, i), s.slice(i + 1)]; }));
export const STOP = new Set("the is a an and i my are at on by for me can has so was we you your that i'm to of in it は が を の に で と も へ や".split(" "));
// 查表用：去掉 Object 內建的屬性，歌詞裡出現 constructor 這種字才不會查到程式碼
for (const o of [SYL, GLOSS.en, GLOSS.ja]) Object.setPrototypeOf(o, null);
