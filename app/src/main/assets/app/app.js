'use strict';
/* ザ・バスケ — 1on1 バスケットボール
   Web試作版（バスケ1on1試作）のロジック・描画・操作感をそのまま移植。
   論理コート 420x600、ジョイスティック式ドラッグ、check/dead の攻守交代、
   パーティクル・ポーズ描画まで試作と同じ。Android版の追加は
   遊び方・設定／フィードバック／更新のお知らせ／広告表示判定。 */
const APP_VERSION = '4.6';
const APP_VERSION_CODE = 37;

/* ---------- 言語（日本語／英語） ----------
   既定は端末言語（日本語→日本語、それ以外→英語）。設定画面で
   自動／日本語／English を選んで保存できる。対戦の同期データには
   表示文言を入れず、キー（bigKey等）や既定名のパターンで渡し、
   各端末が自分の言語で表示する（旧版相手の文言も読める）。 */
var LANG_KEY='the-basketball-lang';
var langPref='auto';
try{ var savedLang=localStorage.getItem(LANG_KEY);
  if(savedLang==='ja'||savedLang==='en'||savedLang==='auto') langPref=savedLang;
}catch(e){ /* 保存できない環境では自動 */ }
function resolveLang(){
  if(langPref==='ja'||langPref==='en') return langPref;
  var nav=(navigator.language||'').toLowerCase();
  return nav.indexOf('ja')===0?'ja':'en';
}
var LANG=resolveLang();
var STRINGS={
ja:{
  title:'ザ・バスケ', subtitle:'1on1 バスケットボール',
  howIntro:'指で動かしてシュート。ゴール近くではダンク！',
  diff_easy:'やさしい', diff_normal:'ふつう', diff_hard:'つよい',
  goalBtn:'{n}点先取', target:'{n}点先取',
  charEntry:'{name}', charTapHint:'タップでキャラクター変更', start:'試合開始', helpBtn:'遊び方',
  settingsBtn:'設定', settingsTitle:'設定',
  diffLabel:'難易度', goalLabel:'点数', versusLabel:'対戦（2〜3人）',
  btEntry:'Bluetooth', onlineEntry:'オンライン', menuBtn:'メニューへ戻る',
  exitApp:'アプリを終了', exitConfirm:'アプリを終了しますか？',
  version:'バージョン {v}',
  charSub:'キャラクターを選ぼう', charNote:'対戦相手にも、この姿で見えます',
  charClose:'決定', charBack:'戻る', charPrev:'前のキャラクター', charNext:'次のキャラクター', charAgain:'あとからいつでも変えられます',
  charAria:'{name} 背番号{num}', charNameNum:'{name} {num}',
  again:'もう一回', win:'勝利！', lose:'敗北…',
  overStats:'あなた <b>{you}</b> − <b>{cpu}</b> CPU<br>ダンク {dunk}回 ・ アンクルブレイク {ankle}回<br>ブロック {block}回 ・ スティール {steal}回',
  mpWin:'{name}の勝利', mpOverHost:'<br>もう一試合はホストが始めます',
  mpOverGuest:'<br>ホストがもう一試合を始めるのを待っています',
  helpTitle:'遊び方', langTitle:'言語 / Language',
  helpItems:[
    '<b>移動</b>：下のコントローラー左のジョイスティックをドラッグ（コートを指でドラッグしても動きます）',
    '<b>攻撃</b>：「シュート」でジャンプシュート、ゴール近くではダンクになります。「フェイク」で相手を跳ばせると入りやすくなります',
    '<b>ドリブル</b>：コントローラー中央のクロス／レッグ／背後／スピンのボタンで技を出します。技ごとに腕・体の動きも変わります。相手が近いときにタイミングよく決まると<b>アンクルブレイク</b>！相手が転んでフリーになれます',
    '<b>守備</b>：選手は手を広げて守ります。「ブロック」は相手のシュートに合わせて、「スティール」は近づいてボールを狙います',
    '得点・ミス・ブロック・スティールで攻守が交代します',
    '14秒以内にシュートしないと交代。先取点数は開始画面で5点・7点・11点から選べます（選んだ点数は次回も覚えます）。Bluetooth対戦・オンライン対戦では、部屋を作った人の点数設定で試合します',
    '<b>得点</b>：通常のシュート2点、3ポイントラインの外から3点、ダンク2点。ただし<b>5点先取のときは、通常1点、ダンクとスリーが2点</b>になります',
    '<b>Bluetooth対戦</b>：近くのスマホ2〜3台で対戦できます。1台が「部屋を作る」、他の人は「部屋に参加する」でそのスマホを選んでください。オフェンス1人に対してディフェンスは最大2人です',
    '<b>オンライン対戦</b>：離れた人とも2〜3人で対戦できます。1人が「オンラインの部屋を作る」で6桁の部屋コードを出し、他の人はそのコードを入力して参加してください。集まったら部屋を作った人が「対戦を始める」を押します。インターネット接続が必要です',
    '<b>BGM</b>：試合中は音楽が流れます。どちらかが先取まであと1点（リーチ）になると曲が変わり、両者リーチではさらに激しくなります。「音 OFF」（試合画面・設定画面）で効果音と一緒に止まります',
    '<b>キャラクター</b>：開始画面のキャラクター表示をタップして、りょうた 7・マーカス 23・ルーカス 1・ゾルグ 99・チャーリー 36から選べます。選んだ姿は覚えていて、Bluetooth対戦・オンライン対戦でも相手にその姿で見えます',
    '<b>終了・メニュー</b>：開始画面と試合終了画面の「アプリを終了」で確認のあと終了します。試合終了画面の「メニューへ戻る」で開始画面に戻れます',
    '<b>広告</b>：開始画面と試合終了画面の下にバナー広告が表示されます。ゲーム中は表示されません。地域によっては、広告に関する同意の確認が表示されます。同意の変更は設定画面の「広告のプライバシー設定」からできます',
    '<b>対戦の交代</b>（Bluetooth・オンライン共通）：ブロックやスティールで止めた人が次のオフェンス。それ以外（得点・ミス・時間切れ）は次の順番の人がオフェンスになります（2人対戦だけは、得点した人が次もオフェンス）',
    '<b>名前</b>：対戦ロビー（オンライン／Bluetooth）の先頭で名前（10文字まで）を入れられます。対戦相手にもその名前で表示されます。未入力ならキャラクター名になります',
    '<b>設定・アプリ情報</b>：開始画面の「設定」で音のON/OFF、言語（自動／日本語／English）、広告のプライバシー設定を変えられます。バージョン、遊び方、プライバシーポリシー、フィードバック、更新の確認は「アプリ情報」にまとまっています'
  ],
  nameLabel:'名前', namePlaceholder:'未入力ならキャラ名',
  feedback:'フィードバックを送る', privacy:'プライバシーポリシー', privacyOptions:'広告のプライバシー設定', close:'閉じる',
  you:'あなた', cpu:'CPU', offense:'● オフェンス', defense:'ディフェンス',
  controller:'コントローラー', joyLabel:'ドラッグで移動', dribbleTitle:'ドリブル',
  moveBtn_crossover:'クロス', moveBtn_legs:'レッグ', moveBtn_behind:'背後', moveBtn_spin:'スピン',
  moveNote_crossover:'切り返し', moveNote_legs:'股下', moveNote_behind:'ビハインド', moveNote_spin:'回って抜く',
  pause:'一時停止', resume:'再開', reset:'リセット', soundOn:'音 ON', soundOff:'音 OFF', quit:'やめる',
  shoot:'シュート', dunkBtn:'ダンク！', dunkNote:'飛び込んで{n}ポイント', pointsNote:'{n}ポイント',
  fake:'フェイク', fakeNote:'跳ばせる', block:'ブロック', blockNote:'跳んで止める',
  steal:'スティール', stealNote:'ボールを奪う', paused:'一時停止中',
  yourOffense:'あなたのオフェンス', cpuOffense:'CPUのオフェンス',
  blockedCpuOff:'ブロック！ CPUのオフェンス', blockSuccessYourOff:'ブロック成功！ あなたのオフェンス',
  scoredCpuOff:'得点！ 交代してCPUのオフェンス', scoredOnYou:'得点された… あなたのオフェンス',
  missCpuOff:'ミス… CPUのオフェンス', missYourOff:'ミス！ あなたのオフェンス',
  dunkCpuOff:'ダンク決まった！ CPUのオフェンス', dunkedOnYou:'ダンクされた… あなたのオフェンス',
  stealSuccess:'スティール成功！ あなたのオフェンス', stolenOff:'スティールされた… CPUのオフェンス',
  clockViolation:'ショットクロック違反… CPUのオフェンス', clockStop:'守り切った！ あなたのオフェンス',
  matchStart:'試合開始！ あなたのオフェンス',
  blockedBig:'ブロックされた！', pointsBig:'{n}ポイント！', niceShot:'ナイスシュート！',
  missed:'はずれた！', stolenBig:'取られた！', beaten:'かわされた！', fakeJumped:'フェイクに跳んだ！',
  ankleChance:'アンクルブレイク！今がチャンス', tripped:'転ばされた！', ankleBroken:'アンクルブレイクされた…',
  shook:'かわした！', moveBanner:'{move}！', moveBannerCpu:'CPUの{move}！', timeUp:'時間切れ！',
  move_crossover:'クロスオーバー', move_legs:'レッグスルー',
  move_behind:'ビハインド・ザ・バック', move_spin:'スピンムーブ',
  host:'ホスト', opponentN:'相手{n}', opponent:'相手', opponents2:'相手2人',
  scoredNext:'{name}が得点！次もオフェンス', scoredNextOther:'{name}が得点！次は{next}のオフェンス',
  offenseOf:'{name}のオフェンス', player1:'プレイヤー1', onlineOpponent:'オンラインの相手{n}',
  linkInputLost:'相手の操作が届いていません…', linkLost:'相手との通信が止まっています…',
  matchStartBanner:'対戦開始！', hostStartsRematch:'もう一試合はホストが始めます',
  leftMatch:'対戦をやめました', peerLeftMatch:'相手との接続が切れました',
  btTitle:'Bluetooth対戦', onlineTitle:'オンライン対戦',
  btHost:'部屋を作る', btJoin:'部屋に参加する', onlineHost:'オンラインの部屋を作る',
  roomCodeLabel:'部屋コード（6桁）', onlineJoin:'コードで参加する',
  playersHead:'参加している人', btClose:'キャンセルして戻る',
  btSteps:['1台が「部屋を作る」','他は「部屋に参加する」で選ぶ','集まったらホストが開始'],
  onlineSteps:['1人が「オンラインの部屋を作る」','部屋コードを相手に伝える','相手はコードを入力して参加'],
  roomCodeBigLabel:'部屋コード', copyCode:'コードをコピー', shareCode:'コードを共有',
  copied:'部屋コードをコピーしました。相手に伝えてください。',
  copyFail:'コピーできませんでした。上のコードを相手に伝えてください。',
  shareText:'ザ・バスケ オンライン対戦の部屋コード: {code}',
  btGoal:'オフェンス1人・ディフェンス最大2人／{n}点先取', hostSetting:'（ホストの設定）',
  waitingPlayers:'参加者を待っています', startCount:'対戦を始める（{n}人）',
  hostSuffix:'（ホスト）', unnamedPhone:'名前のないスマホ', connectTo:'{name} につなぐ',
  connecting:'つないでいます… 相手の画面で許可が出たら押してください。',
  btUnavailable:'この端末ではBluetooth対戦を使えません。1人プレイはそのまま遊べます。',
  creatingRoom:'部屋を作っています… 参加する人に、このスマホを選んでもらってください。',
  searching:'近くのスマホを探しています… 部屋を作った人のスマホを選んでください。',
  gatheredMore:'{n}人集まりました。もう1人待つか、「対戦を始める」を押してください。',
  gathered:'{n}人集まりました。「対戦を始める」を押してください。',
  connectedWaitHost:'つながりました。ホストが始めるのを待っています…',
  peerLeftWait:'参加者が退出しました。参加を待っています…',
  disconnectedRetry:'接続が切れました。もう一度試してください。',
  joinedRoomWait:'部屋に入りました。ホストが始めるのを待っています…',
  connectFail:'つなげませんでした。もう一度試してください。',
  btPermNeeded:'Bluetoothの許可が必要です。許可しなくても1人プレイは遊べます。',
  btUnavailableDevice:'この端末ではBluetoothを使えません。1人プレイはそのまま遊べます。',
  btOff:'Bluetoothがオフです。オンにしてから、もう一度試してください。',
  roomCreated:'部屋を作りました。参加する人に、このスマホを選んでもらってください。',
  roomCreateFailBt:'部屋を作れませんでした。もう一度試してください。',
  scanFail:'近くのスマホを探せませんでした。Bluetoothの許可を確認してください。',
  connectFailBt:'つなげませんでした。相手が「部屋を作る」を押しているか確認して、もう一度試してください。',
  onlineUnstable:'オンライン接続が不安定です。通信環境を確認してください。',
  onlineConnectFail:'オンライン対戦に接続できませんでした。',
  creatingCode:'部屋コードを作成しています…',
  codeIs:'部屋コードは {code} です。相手（最大2人）に伝えて、入力してもらってください。',
  roomCreateFail:'部屋を作れませんでした。通信環境を確認して、もう一度試してください。',
  joiningRoom:'部屋 {code} につないでいます…',
  roomFull:'その部屋は満員です（3人まで）。別の部屋コードを入力してください。',
  roomNotFound:'その部屋コードが見つかりません。コードを確認して、もう一度試してください。',
  codeDigits:'部屋コードは6桁の数字です。',
  updateMsg:'新しいバージョン {v} があります。更新しますか？', updateBtn:'Playで更新',
  appInfo:'アプリ情報', versionLabel:'バージョン', checkUpdate:'更新を確認する',
  checkingUpdate:'更新を確認しています…',
  updateLatest:'最新版です（バージョン {v}）。',
  updateAvailableStatus:'新しい版 {v} があります。',
  updateCheckFail:'更新を確認できませんでした。',
  updateCheckFailNet:'更新を確認できませんでした。通信環境をご確認ください。',
  infoNote:'リンクはブラウザで開きます。感想・不具合・ご要望は「フィードバックを送る」からどうぞ。'
},
en:{
  title:'The Basketball', subtitle:'1-on-1 Basketball',
  howIntro:'Move and shoot — dunk up close!',
  diff_easy:'Easy', diff_normal:'Normal', diff_hard:'Hard',
  goalBtn:'First to {n}', target:'First to {n}',
  charEntry:'{name}', charTapHint:'Tap to change character', start:'Play', helpBtn:'How to play',
  settingsBtn:'Settings', settingsTitle:'Settings',
  diffLabel:'Difficulty', goalLabel:'Points', versusLabel:'Versus (2–3 players)',
  btEntry:'Bluetooth', onlineEntry:'Online', menuBtn:'Menu',
  exitApp:'Exit', exitConfirm:'Exit the app?',
  version:'Version {v}',
  charSub:'Choose your character', charNote:'Opponents will see you like this',
  charClose:'OK', charBack:'Back', charPrev:'Previous character', charNext:'Next character', charAgain:'You can change anytime',
  charAria:'{name}, No. {num}', charNameNum:'{name} No. {num}',
  again:'Play again', win:'You win!', lose:'You lose…',
  overStats:'You <b>{you}</b> − <b>{cpu}</b> CPU<br>Dunks {dunk} · Ankle breaks {ankle}<br>Blocks {block} · Steals {steal}',
  mpWin:'{name} wins', mpOverHost:'<br>The host starts the next match',
  mpOverGuest:'<br>Waiting for the host to start the next match',
  helpTitle:'How to play', langTitle:'言語 / Language',
  helpItems:[
    '<b>Move</b>: Drag the joystick at the bottom left (or drag on the court).',
    '<b>Offense</b>: Tap “Shoot” for a jump shot — up close it becomes a dunk. “Fake” can make your defender jump.',
    '<b>Dribble moves</b>: Use Cross / Legs / Behind / Spin in the middle of the controller. Time one well up close for an <b>ankle break</b> — your defender falls and you are free!',
    '<b>Defense</b>: Your player guards with arms spread. Time “Block” with the shot, and get close to “Steal”.',
    'Possession changes after a score, miss, block, or steal.',
    'Shoot within 14 seconds. First to 5, 7, or 11 points (saved for next time). In Bluetooth / online matches, the host’s point setting is used.',
    '<b>Scoring</b>: Normal shot 2, three-pointer 3, dunk 2. In a <b>first-to-5 game, normal shots are 1 and dunks/threes are 2</b>.',
    '<b>Bluetooth</b>: Play on 2–3 nearby phones. One player creates a room, the others join and pick that phone. One offense vs up to two defense.',
    '<b>Online</b>: Play 2–3 people from anywhere. One player creates a room and shares the 6-digit code; the others enter it to join. The host taps “Start match”. Internet required.',
    '<b>BGM</b>: Music plays during matches and changes at match point, and again when both are at match point. “Sound OFF” stops it with the effects.',
    '<b>Characters</b>: Tap the character on the start screen to choose Ryota No. 7, Marcus No. 23, Lucas No. 1, Zolg No. 99, or Charlie No. 36. Your choice is saved and shown to opponents.',
    '<b>Exit / Menu</b>: Tap “Exit” on the start or game-over screen and confirm to close the app. “Menu” on the game-over screen returns to the start screen.',
    '<b>Ads</b>: A banner ad appears below the start and game-over screens only, never during play. Depending on your region, you may be asked for consent about ads. You can change your choice anytime from “Ad privacy options” in Settings.',
    '<b>Possession in matches</b> (Bluetooth / online): A block or steal gives the ball to that defender. Otherwise the next player in order gets it (in 2-player games, the scorer keeps it).',
    '<b>Name</b>: Enter your name (up to 10 characters) at the top of the versus lobby (online/Bluetooth). Opponents see that name. Leave it blank to use your character name.',
    '<b>Settings / App info</b>: Sound on/off, language (Auto / 日本語 / English) and ad privacy options are in “Settings” on the start screen. Version, How to play, Privacy policy, Send feedback and Check for updates are grouped under “App info”.'
  ],
  nameLabel:'Name', namePlaceholder:'Blank = character name',
  feedback:'Send feedback', privacy:'Privacy policy', privacyOptions:'Ad privacy options', close:'Close',
  you:'You', cpu:'CPU', offense:'● Offense', defense:'Defense',
  controller:'Controller', joyLabel:'Drag to move', dribbleTitle:'Dribble',
  moveBtn_crossover:'Cross', moveBtn_legs:'Legs', moveBtn_behind:'Behind', moveBtn_spin:'Spin',
  moveNote_crossover:'Cut back', moveNote_legs:'Through', moveNote_behind:'Behind', moveNote_spin:'Spin past',
  pause:'Pause', resume:'Resume', reset:'Reset', soundOn:'Sound ON', soundOff:'Sound OFF', quit:'Quit',
  shoot:'Shoot', dunkBtn:'Dunk!', dunkNote:'Dunk: {n} pts', pointsNote:'{n} points',
  fake:'Fake', fakeNote:'Bait jump', block:'Block', blockNote:'Jump & stop',
  steal:'Steal', stealNote:'Steal it', paused:'Paused',
  yourOffense:'Your offense', cpuOffense:'CPU offense',
  blockedCpuOff:'Blocked! CPU offense', blockSuccessYourOff:'Block! Your offense',
  scoredCpuOff:'Score! CPU offense', scoredOnYou:'Scored on… Your offense',
  missCpuOff:'Miss… CPU offense', missYourOff:'Miss! Your offense',
  dunkCpuOff:'Dunk! CPU offense', dunkedOnYou:'Dunked on… Your offense',
  stealSuccess:'Steal! Your offense', stolenOff:'Stolen… CPU offense',
  clockViolation:'Shot clock violation… CPU offense', clockStop:'Great defense! Your offense',
  matchStart:'Match start! Your offense',
  blockedBig:'Blocked!', pointsBig:'{n} points!', niceShot:'Nice shot!',
  missed:'Missed!', stolenBig:'Stolen!', beaten:'Beaten!', fakeJumped:'They jumped!',
  ankleChance:'Ankle break! Now is your chance', tripped:'Tripped!', ankleBroken:'Ankle broken…',
  shook:'Shook him!', moveBanner:'{move}!', moveBannerCpu:'CPU {move}!', timeUp:'Time up!',
  move_crossover:'Crossover', move_legs:'Between the legs',
  move_behind:'Behind the back', move_spin:'Spin move',
  host:'Host', opponentN:'Rival {n}', opponent:'Rival', opponents2:'2 rivals',
  scoredNext:'{name} scores! Still on offense', scoredNextOther:'{name} scores! {next} on offense',
  offenseOf:'{name} on offense', player1:'Player 1', onlineOpponent:'Online rival {n}',
  linkInputLost:'Opponent’s input is not arriving…', linkLost:'Connection to opponent stopped…',
  matchStartBanner:'Match start!', hostStartsRematch:'The host starts the next match',
  leftMatch:'You left the match', peerLeftMatch:'Opponent disconnected',
  btTitle:'Bluetooth match', onlineTitle:'Online match',
  btHost:'Create room', btJoin:'Join room', onlineHost:'Create online room',
  roomCodeLabel:'Room code (6 digits)', onlineJoin:'Join with code',
  playersHead:'Players', btClose:'Cancel and go back',
  btSteps:['One phone: “Create room”','Others: “Join room”, pick that phone','Host starts when everyone is in'],
  onlineSteps:['One player: “Create online room”','Share the room code','Others enter the code to join'],
  roomCodeBigLabel:'Room code', copyCode:'Copy code', shareCode:'Share code',
  copied:'Room code copied. Send it to the other players.',
  copyFail:'Copy failed. Please tell the other players the code above.',
  shareText:'The Basketball online room code: {code}',
  btGoal:'1 offense vs up to 2 defense / First to {n}', hostSetting:' (host setting)',
  waitingPlayers:'Waiting for players', startCount:'Start match ({n} players)',
  hostSuffix:' (host)', unnamedPhone:'Unnamed phone', connectTo:'Connect to {name}',
  connecting:'Connecting… Tap allow on the other phone if asked.',
  btUnavailable:'Bluetooth matches are not available on this device. Solo play still works.',
  creatingRoom:'Creating room… Ask the other players to pick this phone.',
  searching:'Searching nearby… Pick the phone that created the room.',
  gatheredMore:'{n} players here. Wait for one more, or tap “Start match”.',
  gathered:'{n} players here. Tap “Start match”.',
  connectedWaitHost:'Connected. Waiting for the host to start…',
  peerLeftWait:'A player left. Waiting for players…',
  disconnectedRetry:'Disconnected. Please try again.',
  joinedRoomWait:'Joined the room. Waiting for the host to start…',
  connectFail:'Could not connect. Please try again.',
  btPermNeeded:'Bluetooth permission is needed. Solo play works without it.',
  btUnavailableDevice:'Bluetooth is not available on this device. Solo play still works.',
  btOff:'Bluetooth is off. Turn it on and try again.',
  roomCreated:'Room created. Ask the other players to pick this phone.',
  roomCreateFailBt:'Could not create the room. Please try again.',
  scanFail:'Could not search nearby. Check Bluetooth permission.',
  connectFailBt:'Could not connect. Check the other player tapped “Create room”, then try again.',
  onlineUnstable:'Online connection is unstable. Check your network.',
  onlineConnectFail:'Could not connect to online match.',
  creatingCode:'Creating room code…',
  codeIs:'Room code is {code}. Tell the other players (up to 2) to enter it.',
  roomCreateFail:'Could not create the room. Check your network and try again.',
  joiningRoom:'Connecting to room {code}…',
  roomFull:'That room is full (3 max). Enter another room code.',
  roomNotFound:'Room code not found. Check the code and try again.',
  codeDigits:'Room code is 6 digits.',
  updateMsg:'Version {v} is available. Update now?', updateBtn:'Update on Play',
  appInfo:'App info', versionLabel:'Version', checkUpdate:'Check for updates',
  checkingUpdate:'Checking for updates…',
  updateLatest:'You are up to date (version {v}).',
  updateAvailableStatus:'Version {v} is available.',
  updateCheckFail:'Could not check for updates.',
  updateCheckFailNet:'Could not check for updates. Please check your connection.',
  infoNote:'Links open in your browser. Send comments, bugs and requests via “Send feedback”.'
}};
function tIn(lang,key,vars){
  var s=(STRINGS[lang]&&STRINGS[lang][key])||STRINGS.ja[key]||key;
  if(vars) for(var k in vars) s=s.split('{'+k+'}').join(vars[k]);
  return s;
}
function t(key,vars){ return tIn(LANG,key,vars); }
/* 同期で来た既定名（日本語表記）を自分の言語で表示する。
   端末名などの固有名はそのまま。 */
function displayName(n){
  if(!n) return n;
  if(n==='プレイヤー1'||n==='Player 1') return t('player1');
  var m=/^(?:オンラインの相手|Online rival )(\d)$/.exec(n);
  if(m) return t('onlineOpponent',{n:m[1]});
  m=/^(?:相手|Rival )(\d)$/.exec(n);
  if(m) return t('opponentN',{n:m[1]});
  if(n==='あなた'||n==='You') return t('you');
  return n;
}


var cv=document.getElementById('court'), ctx=cv.getContext('2d');
var stage=document.getElementById('stage');
var W=420,H=600;                       // logical court size
var RIM={x:210,y:112};
var COURT={x:22,y:30,w:376,h:544};
var CLOCK=14;
/* 点数設定（v2.1）: 先取点数を5/7/11点から選択（初期値11、保存して次回も覚える）。
   GOALは「今の試合の先取点数」。1人プレイとホストは自分の設定、
   Bluetooth対戦のゲストは部屋を出した人（ホスト）の設定を使う
   （ゲスト自身の設定は上書きしない）。 */
var GOAL_OPTIONS=[5,7,11];
var GOAL_KEY='the-basketball-goal';
function validGoal(v){ v=parseInt(v,10); return GOAL_OPTIONS.indexOf(v)>=0?v:null; }
var goalSetting=11;
try{ goalSetting=validGoal(localStorage.getItem(GOAL_KEY))||11; }catch(e){ /* 保存できない環境では初期値 */ }
var GOAL=goalSetting;
function syncGoalUI(){
  var tt=document.getElementById('targetText');
  if(tt) tt.textContent=t('target',{n:GOAL});
  var bt=document.getElementById('btGoalText');
  if(bt) bt.textContent=t('btGoal',{n:GOAL})+
    (MP.active&&MP.role==='guest'?t('hostSetting'):'');
  document.querySelectorAll('.goal button').forEach(function(b){
    var sel=parseInt(b.getAttribute('data-goal'),10)===goalSetting;
    b.setAttribute('aria-pressed',sel?'true':'false');
    b.classList.toggle('sel',sel);
  });
}
function setGoalSetting(v){
  var g=validGoal(v); if(!g) return;
  goalSetting=g;
  try{ localStorage.setItem(GOAL_KEY,String(g)); }catch(e){ /* ignore */ }
  if(!MP.active||MP.role==='host') GOAL=g;
  syncGoalUI();
}
function applyHostGoal(v){
  var g=validGoal(v); if(!g) return;
  GOAL=g; syncGoalUI();
}
/* 得点ルール（v2.2）: 5点先取のときだけ通常1点・ダンクと
   3ポイントラインの外からのシュート（スリー）が2点。
   7点・11点先取は通常2点・スリー3点・ダンク2点の従来どおり。
   Bluetooth対戦でもGOAL（ホスト設定）で判定するので同じルールになる。 */
function scoreRule(){ return GOAL===5?{normal:1,three:2,dunk:2}:{normal:2,three:3,dunk:2}; }
function isThreeRange(p){ return distXY(p.x,p.y,RIM)>238; }
function shotPoints(p){ var r=scoreRule(); return isThreeRange(p)?r.three:r.normal; }
function dunkPoints(){ return scoreRule().dunk; }
/* シュートボタンの補足表示（今の位置で入れたら何点か） */
function shotNote(p){ return t('pointsNote',{n:shotPoints(p)}); }

var DIFF={
  easy:  {cpuSpeed:150, defSpeed:168, block:0.45, steal:0.30, shot:0.82, react:0.30},
  normal:{cpuSpeed:182, defSpeed:198, block:0.68, steal:0.50, shot:1.00, react:0.20},
  hard:  {cpuSpeed:212, defSpeed:228, block:0.88, steal:0.68, shot:1.14, react:0.12}
};
var diffKey='normal';


/* キャラクター選択（v3.0）: 動き・ポーズ・体型は既存のまま、
   顔・肌・髪・ユニフォーム色・背番号だけを変える。
   実在チームのロゴ・名前は使わず、色の雰囲気だけ寄せている。 */
var CHARACTERS=[
  {id:'usual', nameJa:'りょうた', nameEn:'Ryota', skin:'#f2c79b', hair:'#26221f',
   color:'#2f7bff', dark:'#1750b8', trim:'rgba(255,255,255,0.85)',
   num:'7', numColor:'rgba(255,255,255,0.92)', stripe:'#2f7bff',
   ring:'rgba(47,123,255,0.9)'},
  {id:'black', nameJa:'マーカス', nameEn:'Marcus', skin:'#6e3b21', hair:null,
   color:'#d81f2a', dark:'#191919', trim:'#ffffff',
   num:'23', numColor:'#ffffff', stripe:'#d81f2a',
   ring:'rgba(216,31,42,0.9)'},
  {id:'white', nameJa:'ルーカス', nameEn:'Lucas', skin:'#ffe0bd', hair:'#f2c94c',
   color:'#552583', dark:'#3d1a63', trim:'#fdb927',
   num:'1', numColor:'#fdb927', stripe:'#552583',
   ring:'rgba(140,80,210,0.95)'},
  {id:'alien', nameJa:'ゾルグ', nameEn:'Zolg', skin:'#7ac74f', hair:null, alien:true,
   color:'#cfd8dc', dark:'#90a4ae', trim:'#19b5c9',
   num:'99', numColor:'#0d5c6b', stripe:'#19b5c9',
   ring:'rgba(25,181,201,0.95)'},
  {id:'monkey', nameJa:'チャーリー', nameEn:'Charlie', skin:'#8a5a33', hair:'#6e4525', monkey:true,
   color:'#f5c518', dark:'#d9a40f', trim:'#6e4525',
   num:'36', numColor:'#5a3a1a', stripe:'#d9a40f',
   ring:'rgba(245,197,24,0.95)'}
];
var CHAR_KEY='the-basketball-character';
function charName(c){ return LANG==='en'?c.nameEn:c.nameJa; }
function charNameNum(c){ return t('charNameNum',{name:charName(c),num:c.num}); }
function charById(id){
  for(var i=0;i<CHARACTERS.length;i++) if(CHARACTERS[i].id===id) return CHARACTERS[i];
  return CHARACTERS[0];   // 不明な値は「りょうた」（旧バージョン相手でも壊れない）
}
function validCharId(id){ return charById(id).id; }
var myCharId='usual';
try{ myCharId=validCharId(localStorage.getItem(CHAR_KEY)); }catch(e){ /* 保存できない環境では初期値 */ }
/* プレイヤー名（v3.8、v3.9でロビーにも入力欄）: 対戦ロビー（オンライン／Bluetooth）の先頭で入力。未入力ならキャラクター名。
   対戦では名前を同期し、旧バージョン相手（名前なし）でも壊れない。 */
var NAME_KEY='the-basketball-player-name';
function cleanPlayerName(v){
  return Array.from(String(v||'').replace(/[<>&"'`\u0000-\u001f]/g,'').trim()).slice(0,10).join('');
}
var playerName='';
try{ playerName=cleanPlayerName(localStorage.getItem(NAME_KEY)); }catch(e){ /* 保存できない環境では未入力 */ }
function myDisplayName(){ return playerName||charName(charById(myCharId)); }
function syncNameUI(){
  var inp=document.getElementById('lobbyPlayerName');
  if(inp&&document.activeElement!==inp) inp.value=playerName;
  var ny=document.getElementById('nameYou');
  if(ny) ny.textContent=myDisplayName();
}
function setPlayerName(v){
  playerName=cleanPlayerName(v);
  try{ localStorage.setItem(NAME_KEY,playerName); }catch(e){ /* ignore */ }
  syncNameUI();
  if(typeof MP!=='undefined'&&MP.active){
    MP.names[MP.myId]=myDisplayName(); btRenderPlayers();
    if(MP.role==='host'){ mpSend({t:'chars',chars:MP.chars,names:MP.names,count:MP.count}); if(MP.started) mpSendState(true); }
    else mpSend({t:'hello',char:myCharId,name:myDisplayName()});
  }
}
function applyCharacter(p,id){
  var c=charById(id);
  p.charId=c.id; p.char=c;
  p.color=c.color; p.dark=c.dark; p.num=c.num;
  p.skin=c.skin; p.hair=c.hair;
  return p;
}
function syncCharDots(){
  var dy=document.querySelector('#cardYou .dot');
  var dc=document.querySelector('#cardCpu .dot');
  if(dy) dy.style.background=you.char.color;
  if(dc) dc.style.background=(typeof MP!=='undefined'&&MP.active&&MP.players[MP.myId===0?1:0])
    ? MP.players[MP.myId===0?1:0].char.color : cpu.char.color;
}
function pickCpuCharacter(){
  var others=CHARACTERS.filter(function(c){ return c.id!==myCharId; });
  applyCharacter(cpu,others[(Math.random()*others.length)|0].id);
  syncCharDots();
}
function setMyCharacter(id){
  myCharId=validCharId(id);
  try{ localStorage.setItem(CHAR_KEY,myCharId); }catch(e){ /* ignore */ }
  applyCharacter(you,myCharId);
  if(cpu.charId===myCharId) pickCpuCharacter();
  syncCharDots(); syncCharUI();
  if(MP.active){
    MP.chars[MP.myId]=myCharId; applyMpChars(); btRenderPlayers();
    MP.names[MP.myId]=myDisplayName();
    if(MP.role==='host'){ mpSend({t:'chars',chars:MP.chars,names:MP.names,count:MP.count}); mpSendState(true); }
    else mpSend({t:'hello',char:myCharId,name:myDisplayName()});
  }
}

function mkPlayer(charId){
  var p0={x:210,y:430,vx:0,vy:0,z:0,vz:0,face:1,run:0,pose:'dribble',poseT:0,
          stumble:0,cool:0,lunge:0,
          fallen:0,moveT:0,moveDur:0,moveType:null,moveCool:0,dashVx:0,dashVy:0,dashCurve:0,chain:0,chainT:0};
  return applyCharacter(p0,charId);
}
var you=mkPlayer(myCharId);
var cpu=mkPlayer();
pickCpuCharacter();
var ball={x:210,y:430,z:0,state:'dribble',t:0,dur:1,fx:0,fy:0,tx:0,ty:0,make:false,pts:2,three:false,shooter:null,blocked:false,spin:0};
var G=null;
function newGame(){
  return {mode:'menu', poss:'you', score:{you:0,cpu:0}, clock:CLOCK, timer:0,
          paused:false, shake:0, net:0, rimShake:0, big:'', bigT:0,
          stats:{block:0,steal:0,dunk:0,ankle:0},
          cpuPlan:null, cpuPlanT:0, cpuWindup:0, cpuStealT:2.2, cpuMoveT:3.0,
          pendingBlock:0, winner:null, started:false};
}
G=newGame();
var MP={active:false}; /* Bluetooth対戦の状態（詳細は末尾） */

var particles=[];
var lastMove='';
function moveKey(t){ return t==='crossover'?'cross':t; }
function burst(x,y,n,colors,pow){
  if(particles.length>420) particles.splice(0,particles.length-420);
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2, s=(0.3+Math.random()*0.7)*(pow||160);
    particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-70,life:0.7+Math.random()*0.6,t:0,
      c:colors[(Math.random()*colors.length)|0],r:2.5+Math.random()*3.5});
  }
}

/* ---------- audio ---------- */
var AC=null, soundOn=true;
function audio(){
  if(!soundOn) return null;
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
  if(AC.state==='suspended'){ try{ var rp=AC.resume(); if(rp&&rp.catch) rp.catch(function(){}); }catch(e){} }
  return AC;
}
function tone(f0,f1,dur,type,vol){
  var ac=audio(); if(!ac) return;
  try{ toneInner(ac,f0,f1,dur,type,vol); }catch(e){ /* 音が出なくても試合は止めない */ }
}
function toneInner(ac,f0,f1,dur,type,vol){
  var o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime;
  o.type=type||'sine'; o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(vol||0.12,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur,vol,freq){
  var ac=audio(); if(!ac) return;
  try{ noiseInner(ac,dur,vol,freq); }catch(e){ /* 音が出なくても試合は止めない */ }
}
/* ノイズ用バッファは1秒分を一度だけ作って使い回す（v4.2）。
   以前は効果音のたびに最大約150KBのバッファを生成していた。
   減衰はゲインのエンベロープで付ける（聞こえ方は従来どおり）。 */
var noiseBuf=null;
function noiseInner(ac,dur,vol,freq){
  if(!noiseBuf){
    var n=ac.sampleRate, d;
    noiseBuf=ac.createBuffer(1,n,ac.sampleRate);
    d=noiseBuf.getChannelData(0);
    for(var i=0;i<n;i++) d[i]=Math.random()*2-1;
  }
  var src=ac.createBufferSource(); src.buffer=noiseBuf; src.loop=true;
  var f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq||1200;
  var g=ac.createGain(), t=ac.currentTime;
  g.gain.setValueAtTime(vol||0.15,t);
  g.gain.linearRampToValueAtTime(0.001,t+dur);
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start(t,Math.random()*0.5); src.stop(t+dur+0.02);
}
var SFX={
  bounce:function(){ tone(150,70,0.09,'sine',0.05); },
  shoot:function(){ noise(0.18,0.05,2400); },
  swish:function(){ noise(0.32,0.22,1600); tone(660,990,0.22,'triangle',0.07); },
  rim:function(){ tone(420,380,0.28,'square',0.045); tone(1240,1100,0.18,'sine',0.05); },
  dunk:function(){ tone(180,45,0.35,'sine',0.30); noise(0.25,0.18,500); },
  block:function(){ tone(300,90,0.16,'square',0.10); noise(0.14,0.16,900); },
  steal:function(){ noise(0.12,0.16,3000); tone(880,1320,0.14,'triangle',0.08); },
  whistle:function(){ tone(2300,2300,0.32,'square',0.05); },
  buzzer:function(){ tone(180,180,0.7,'square',0.10); },
  squeak:function(){ tone(2100,1500,0.09,'sine',0.045); noise(0.07,0.05,4200); },
  fall:function(){ tone(140,45,0.28,'sine',0.26); noise(0.2,0.16,420); },
  cheer:function(){ noise(0.75,0.13,950); tone(523,784,0.4,'triangle',0.06); setTimeout(function(){tone(659,988,0.4,'triangle',0.06);},130); }
};

/* ---------- BGM（v1.9） ----------
   通常はヒップホップ、どちらかが先取まであと1点（リーチ）で疾走感ロック、
   両者リーチで同じリフを速く熱くした版。声はなし。切り替えはクロスフェード。
   開始画面では鳴らさず、試合中だけ。音OFF・一時停止・試合終了で止まる。
   Bluetooth対戦でも各端末が自分のスコア表示から判定して鳴らす（同期不要）。 */
var BGM_TRACKS=[
  {src:'bgm/bgm-normal.mp3', vol:0.30},  // 通常
  {src:'bgm/bgm-reach.mp3',  vol:0.34},  // リーチ（先取まであと1点）
  {src:'bgm/bgm-final.mp3',  vol:0.38}   // 両者リーチ
];
var bgm={els:[], current:-1, desired:-1};
function bgmLevelForScores(scores){
  var reach=0;
  for(var i=0;i<scores.length;i++){
    if(scores[i]>=GOAL) return -1;  // 決着後は鳴らさない
    if(scores[i]>=GOAL-1) reach++;
  }
  return reach>=2?2:(reach===1?1:0);
}
function bgmDesiredLevel(){
  if(!soundOn) return -1;
  if(MP.active){
    if(!MP.started||MP.paused||MP.mode==='lobby'||MP.mode==='over') return -1;
    return bgmLevelForScores(MP.scores.slice(0,MP.count||MP.scores.length));
  }
  if(!G.started||G.paused||G.mode==='menu'||G.mode==='over') return -1;
  return bgmLevelForScores([G.score.you,G.score.cpu]);
}
/* BGMは鳴らす曲だけ作る（v4.2。以前は起動直後に3曲とも
   preload='auto' で読み込んでいた）。切り替え時はフェード中に
   読み込まれる。 */
function bgmEnsureTrack(i){
  if(!bgm.els.length) bgm.els=[null,null,null];
  if(!bgm.els[i]){
    var a=new Audio(BGM_TRACKS[i].src);
    a.loop=true; a.preload='auto'; a.volume=0;
    bgm.els[i]=a;
  }
  return bgm.els[i];
}
function bgmFade(el,target,ms,done){
  if(el._bgmFade) clearInterval(el._bgmFade);
  var from=el.volume, t0=performance.now();
  el._bgmFade=setInterval(function(){
    var k=ms>0?Math.min(1,(performance.now()-t0)/ms):1;
    try{ el.volume=clamp(from+(target-from)*k,0,1); }catch(e){ k=1; }
    if(k>=1){
      clearInterval(el._bgmFade); el._bgmFade=0;
      if(done) done();
    }
  },40);
}
/* 停止は一度だけ・例外で止まらないようにする（v4.4）。
   試合終了時はBGM停止・広告表示・画面リサイズが重なるため、
   停止処理を繰り返し走らせない。再生位置の巻き戻し
   （シーク）はWebViewのメディア処理を
   詰まらせることがあるので行わない（次回は続きから鳴る）。 */
function bgmStop(el){
  if(!el||el.paused||el._bgmStopping) return;
  el._bgmStopping=true;
  try{ el.pause(); }catch(e){ /* 音で試合を止めない */ }
  el._bgmStopping=false;
}
function bgmFadeStop(el,ms){
  if(!el||el.paused||el._bgmFadingOut) return;
  el._bgmFadingOut=true;
  bgmFade(el,0,ms,function(){ el._bgmFadingOut=false; bgmStop(el); });
}
function bgmPlay(el,target,ms){
  var p;
  try{ p=el.play(); }catch(e){ p=null; }
  if(p&&p.catch) p.catch(function(){ /* 自動再生不可なら次の操作で再試行 */ });
  bgmFade(el,target,ms);
}
function bgmRefresh(){
  var desired=bgmDesiredLevel();
  if(desired<0){
    // 音OFFは即めに、終了・一時停止は少しフェードして止める（位置は保持）
    bgm.els.forEach(function(el){ bgmFadeStop(el,soundOn?500:150); });
    bgm.desired=-1;
    return;
  }
  bgm.desired=desired;
  var el=bgmEnsureTrack(desired), target=BGM_TRACKS[desired].vol;
  el._bgmFadingOut=false;
  if(bgm.current!==desired){
    bgm.els.forEach(function(other,i){
      if(other&&i!==desired) bgmFadeStop(other,900);
    });
    bgm.current=desired;
    el.volume=0;
    bgmPlay(el,target,900);
  }else if(el.paused){
    bgmPlay(el,target,500);
  }else if(!el._bgmFade&&Math.abs(el.volume-target)>0.01){
    bgmFade(el,target,400);
  }
}
document.addEventListener('visibilitychange',function(){
  if(document.hidden){
    bgm.els.forEach(function(el){ bgmStop(el); });
  }else bgmRefresh();
});
window.__bgm={
  levelForScores:bgmLevelForScores,
  refresh:bgmRefresh,
  state:function(){
    return {desired:bgm.desired,current:bgm.current,soundOn:soundOn,
      tracks:BGM_TRACKS.map(function(t,i){ var el=bgm.els[i];
        return el?{created:true,paused:el.paused,
          volume:Math.round(el.volume*100)/100,src:el.getAttribute('src')}
          :{created:false,paused:true,volume:0,src:t.src}; })};
  }
};

/* ---------- helpers ---------- */
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function dist(a,b){ var dx=a.x-b.x, dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy); }
function distXY(x,y,b){ var dx=x-b.x, dy=y-b.y; return Math.sqrt(dx*dx+dy*dy); }
function off(){ return G.poss==='you'?you:cpu; }
function def(){ return G.poss==='you'?cpu:you; }
function isDunkRange(p){ return distXY(p.x,p.y,RIM)<118; }

var bannerEl=document.getElementById('message'), bannerTimer=0;
function banner(text,ms){
  bannerEl.textContent=text; bannerEl.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(function(){ bannerEl.classList.remove('show'); }, ms||1300);
}
function bigText(t){ G.big=t; G.bigT=1.05; bannerEl.textContent=t; }

/* ---------- flow ---------- */
function resetPositions(){
  var o=off(), d=def();
  o.x=210; o.y=438; o.vx=o.vy=0; o.z=0; o.vz=0; o.pose='dribble'; o.stumble=0; o.lunge=0;
  d.x=210; d.y=352; d.vx=d.vy=0; d.z=0; d.vz=0; d.pose='defense'; d.stumble=0; d.lunge=0;
  [o,d].forEach(function(p){ p.fallen=0; p.moveT=0; p.moveType=null; p.moveCool=0; p.chain=0; p.chainT=0; });
  you.face=1; cpu.face=-1;
  ball.state='dribble'; ball.shooter=null; ball.blocked=false;
  G.clock=CLOCK; G.cpuWindup=0; G.cpuPlan=null; G.cpuPlanT=0; G.cpuStealT=2.4; G.cpuMoveT=3.0;
  updateBallDribble(0);
}
function startPossession(poss,reason){
  G.poss=poss;
  resetPositions();
  G.mode='check'; G.timer=0.95;
  if(reason) banner(reason,1150);
  syncHUD();
}
function swapPossession(reason){
  var next=(G.poss==='you')?'cpu':'you';
  startPossession(next, reason || t(next==='you'?'yourOffense':'cpuOffense'));
}
function checkWin(){
  if(G.mode==='over') return true;   // 終了処理は一度だけ（v4.4）
  if(G.score.you>=GOAL||G.score.cpu>=GOAL){
    G.mode='over'; G.winner=G.score.you>=GOAL?'you':'cpu';
    bgmRefresh();
    SFX.buzzer();
    document.getElementById('overTitle').textContent = t(G.winner==='you'?'win':'lose');
    document.getElementById('overText').innerHTML = t('overStats',
      {you:G.score.you,cpu:G.score.cpu,dunk:G.stats.dunk,ankle:G.stats.ankle,
       block:G.stats.block,steal:G.stats.steal});
    document.getElementById('over').hidden=false;
    adRefresh();
    if(G.winner==='you') burst(210,240,90,['#ffb020','#2f7bff','#ffffff','#ff4757'],260);
    return true;
  }
  return false;
}
function endPossession(reason,delay){
  G.mode='dead'; G.timer=delay||1.05; G.nextReason=reason;
}
function scorePoints(shooterIsYou,pts,isDunk){
  if(shooterIsYou) G.score.you+=pts; else G.score.cpu+=pts;
  G.net=1; G.rimShake=1;
  burst(RIM.x,RIM.y, isDunk?46:30, ['#ffb020','#ffffff','#ff8a3d'], isDunk?230:170);
  syncHUD();
}

/* ---------- shooting ---------- */
function jump(p,power){ if(p.z<=0){ p.vz=power||430; } }
function startShot(shooterIsYou){
  var o=off(), d=def();
  o.moveT=0; o.moveType=null;
  var dunk=isDunkRange(o) && dist(o,d)>34;
  ball.shooter=shooterIsYou?'you':'cpu';
  ball.pts=shotPoints(o); ball.three=isThreeRange(o);
  ball.blocked=false;
  if(dunk){
    G.mode='dunk'; G.timer=0.62;
    o.pose='dunk'; o.poseT=0.62;
    ball.state='held';
    G.dunkFrom={x:o.x,y:o.y};
    if(shooterIsYou) G.stats.dunk++;
    bigText('DUNK!');
  }else{
    G.mode='shot'; G.timer=0;
    o.pose='shoot'; o.poseT=0.55;
    jump(o,400);
    ball.state='held';
    ball.x=o.x+o.face*8; ball.y=o.y-52; ball.z=58;
    // make probability
    var dd=distXY(o.x,o.y,RIM);
    var p = dd<120?0.80 : dd<190?0.66 : dd<=238?0.56 : 0.44;
    var contest=dist(o,d);
    if(d.fallen>0) p+=0.20;                       // wide open after an ankle break
    else if(contest<95) p-=(95-contest)/95*0.30;
    if(o.stumble>0) p-=0.15;
    if(!shooterIsYou) p*=DIFF[diffKey].shot;
    ball.make=Math.random()<clamp(p,0.06,0.93);
    ball.fx=o.x+o.face*10; ball.fy=o.y-58;
    if(ball.make){ ball.tx=RIM.x; ball.ty=RIM.y; }
    else{
      var a=Math.random()*Math.PI*2;
      ball.tx=RIM.x+Math.cos(a)*17; ball.ty=RIM.y+Math.sin(a)*10-4;
    }
    ball.dur=clamp(0.55+dd/520,0.62,1.05);
    G.pendingBlock=0.34; // check moment after release
    // CPU defender reaction
    if(shooterIsYou && dist(o,d)<110){
      G.cpuBlockAt=DIFF[diffKey].react+Math.random()*0.10;
    }else G.cpuBlockAt=-1;
    SFX.shoot();
  }
  syncHUD();
}
function releaseBall(){
  ball.state='flight'; ball.t=0;
  ball.x=ball.fx; ball.y=ball.fy; ball.z=64;
}
function tryBlockCheck(){
  // called once shortly after release
  var d=def(), o=off();
  if(ball.blocked||ball.state!=='flight') return;
  if(d.fallen<=0 && d.z>16 && dist(d,o)<78){
    var chance=clamp(1.0-dist(d,o)/78,0.08,0.9);
    if(G.poss==='you') chance*=DIFF[diffKey].block+0.25; // cpu blocking you
    else chance*=1.6; // your well-timed block
    if(Math.random()<chance){
      ball.blocked=true; ball.state='loose'; ball.t=0;
      ball.fx=ball.x; ball.fy=ball.y;
      var dir=(ball.x<210?-1:1);
      ball.tx=clamp(ball.x+dir*(90+Math.random()*70),40,380);
      ball.ty=clamp(ball.y+70+Math.random()*60,60,540);
      d.pose='block'; d.poseT=0.5;
      G.shake=Math.max(G.shake,5);
      SFX.block();
      if(G.poss==='cpu'){ G.stats.block++; bigText('BLOCK!'); }
      else bigText(t('blockedBig'));
      burst(ball.x,ball.y-30,16,['#ffffff','#9fd0ff'],150);
      endPossession(t(G.poss==='you'?'blockedCpuOff':'blockSuccessYourOff'),1.15);
    }
  }
}
function finishShot(){
  var shooterIsYou=(ball.shooter==='you');
  if(ball.make){
    scorePoints(shooterIsYou,ball.pts,false);
    SFX.swish();
    bigText(ball.three?t('pointsBig',{n:ball.pts}):t('niceShot'));
    ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+6;
    ball.tx=RIM.x+(Math.random()*40-20); ball.ty=RIM.y+66;
    if(checkWin()) return;
    endPossession(t(shooterIsYou?'scoredCpuOff':'scoredOnYou'),1.15);
  }else{
    SFX.rim(); G.rimShake=1;
    bigText(t('missed'));
    ball.state='loose'; ball.t=0; ball.fx=ball.tx; ball.fy=ball.ty;
    ball.tx=clamp(ball.tx+(Math.random()*170-85),45,375);
    ball.ty=clamp(ball.ty+90+Math.random()*90,80,545);
    endPossession(t(shooterIsYou?'missCpuOff':'missYourOff'),1.15);
  }
}
function finishDunk(){
  var shooterIsYou=(ball.shooter==='you');
  var d=def(), o=off();
  // block chance at the rim
  var blockChance=0;
  if(d.fallen<=0 && d.z>20 && dist(d,o)<72) blockChance=clamp(0.85-dist(d,o)/90,0.1,0.7);
  if(shooterIsYou) blockChance*=DIFF[diffKey].block;
  if(Math.random()<blockChance){
    ball.blocked=true; ball.state='loose'; ball.t=0;
    ball.fx=RIM.x; ball.fy=RIM.y;
    ball.tx=clamp(RIM.x+(Math.random()<0.5?-130:130),45,375); ball.ty=RIM.y+150;
    d.pose='block'; d.poseT=0.5;
    SFX.block(); G.shake=6;
    if(!shooterIsYou){ G.stats.block++; bigText('BLOCK!'); } else bigText(t('blockedBig'));
    endPossession(t(shooterIsYou?'blockedCpuOff':'blockSuccessYourOff'),1.2);
    return;
  }
  o.x=RIM.x+(o.x<RIM.x?-16:16); o.y=RIM.y+34;
  scorePoints(shooterIsYou,dunkPoints(),true);
  SFX.dunk(); G.shake=8;
  ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+8;
  ball.tx=RIM.x+(Math.random()*50-25); ball.ty=RIM.y+78;
  if(checkWin()) return;
  endPossession(t(shooterIsYou?'dunkCpuOff':'dunkedOnYou'),1.25);
}

/* ---------- steal / fake / block inputs ---------- */
function attemptSteal(byYou){
  var d=def(), o=off();
  if(d.cool>0||d.stumble>0||d.fallen>0) return;
  d.cool=0.95; d.pose='steal'; d.poseT=0.38; d.lunge=0.28;
  var dd=dist(d,o);
  var chance=0;
  if(dd<80) chance=clamp(1.05-dd/82,0.08,0.82);
  if(o.moveT>0) chance*=(o.moveType==='legs'||o.moveType==='behind')?0.30:0.55; // ball protected mid-move
  if(byYou){ chance*=0.95; }
  else chance*=DIFF[diffKey].steal+0.25;
  if(G.cpuWindup>0 && byYou) chance+=0.18; // stealing during windup
  if(Math.random()<chance){
    SFX.steal();
    if(byYou){ G.stats.steal++; bigText('STEAL!'); }
    else bigText(t('stolenBig'));
    burst(o.x,o.y-20,14,['#ffffff','#ffb020'],130);
    G.cpuWindup=0;
    endPossession(t(byYou?'stealSuccess':'stolenOff'),1.0);
  }else{
    d.stumble=0.55; // beaten by the dribble
    if(byYou) banner(t('beaten'),700);
  }
}
function pumpFake(){
  var o=you;
  if(o.cool>0||G.mode!=='play'||G.poss!=='you') return;
  o.cool=0.8; o.pose='fake'; o.poseT=0.42;
  var d=cpu;
  if(d.fallen<=0 && dist(o,d)<105 && Math.random()<0.72){
    jump(d,430); d.pose='block'; d.poseT=0.55;
    banner(t('fakeJumped'),800);
  }
}
function userBlockJump(){
  if(you.z>0||you.stumble>0||you.fallen>0) return;
  jump(you,460); you.pose='block'; you.poseT=0.55;
  noise(0.1,0.04,1800);
}

/* ---------- dribble moves & ankle break ---------- */
var MOVES={
  cross: {       speed:445, dur:0.30, ankle:0.34, cool:0.95},
  legs:  {         speed:400, dur:0.32, ankle:0.27, cool:0.95},
  behind:{speed:375, dur:0.32, ankle:0.20, cool:0.95},
  spin:  {         speed:425, dur:0.38, ankle:0.26, cool:1.05}
};
function ankleBreak(d,attackerIsYou){
  d.fallen=attackerIsYou?1.5:1.15;
  d.pose='fallen'; d.poseT=d.fallen; d.vx=0; d.vy=0; d.lunge=0; d.stumble=0;
  G.shake=Math.max(G.shake,7);
  SFX.fall(); SFX.cheer();
  burst(d.x,d.y+10,24,['#ffffff','#ffb020','#ffd76a'],180);
  if(attackerIsYou){
    G.stats.ankle++;
    bigText('ANKLE BREAK!');
    banner(t('ankleChance'),1500);
  }else{
    bigText(t('tripped'));
    banner(t('ankleBroken'),1300);
  }
  syncHUD();
}
function doDribbleMove(isYou,type){
  if(MP.active){ if(isYou) mpLocalAction('move:'+type); return true; }
  if(!G.started||G.paused||G.mode!=='play') return false;
  if(G.poss!==(isYou?'you':'cpu')) return false;
  var o=isYou?you:cpu, d=isYou?cpu:you, M=MOVES[type];
  if(!M||o.fallen>0||o.moveCool>0||o.z>0) return false;
  // direction: stick input if any, otherwise a sensible default per move
  var iv=isYou?inputVector():{x:0,y:0,mag:0};
  var rx=RIM.x-o.x, ry=RIM.y-o.y, rm=Math.sqrt(rx*rx+ry*ry)||1;
  var dx,dy;
  if(iv.mag>0.1){ dx=iv.x; dy=iv.y; }
  else if(type==='cross'){ dx=-o.face; dy=-0.30; }
  else if(type==='behind'){ dx=o.face*0.85; dy=0.55; }        // step back-side to make space
  else { dx=rx/rm; dy=ry/rm; }                                  // legs / spin: attack the rim
  if(type==='cross'&&Math.abs(dx)<0.55){ dx=(dx<0?-1:1)*0.85; } // crossover must cut sideways
  var dm=Math.sqrt(dx*dx+dy*dy)||1; dx/=dm; dy/=dm;
  o.dashVx=dx*M.speed; o.dashVy=dy*M.speed;
  o.dashCurve=(type==='spin')?((o.x<210?-1:1)*2.4):0;           // spin arcs around the defender
  o.moveT=o.moveDur=M.dur; o.moveType=type; o.moveCool=M.cool;
  if(isYou) lastMove=type;
  o.pose='move'; o.poseT=M.dur;
  if(type==='cross'||type==='behind') o.face=dx>=0?1:-1;         // ball changes hands
  SFX.squeak();
  burst(o.x,o.y+24,8,['rgba(255,255,255,0.9)'],90);
  // spam guard: chaining moves back-to-back makes the break rarer
  if(o.chainT>0) o.chain++; else o.chain=0;
  o.chainT=2.4;
  // does the defender's ankle survive?
  var dd=dist(o,d), broke=false, shook=false;
  if(dd<104&&d.fallen<=0&&d.z<=0){
    var chance=M.ankle+(104-dd)/104*0.18;
    if(d.lunge>0) chance+=0.34;                                  // lunging at the ball: fatal
    var ds=Math.sqrt(d.vx*d.vx+d.vy*d.vy);
    if(ds>60){
      var dot=(d.vx*dx+d.vy*dy)/ds;
      if(dot<-0.35) chance+=0.20;                                // weight going the wrong way
      else if(dot>0.6) chance-=0.10;
    }
    if(isYou) chance*=(diffKey==='easy'?1.3:diffKey==='hard'?0.8:1.05);
    else chance*=(diffKey==='easy'?0.38:diffKey==='hard'?0.8:0.58);
    chance*=Math.pow(0.6,Math.min(o.chain,3));
    if(Math.random()<clamp(chance,0,0.88)){ ankleBreak(d,isYou); broke=true; }
    else if(dd<80&&Math.random()<0.45){ d.stumble=Math.max(d.stumble,0.38); shook=true; }
  }
  if(!broke){
    if(shook&&isYou) banner(t('shook'),650);
    else banner(t(isYou?'moveBanner':'moveBannerCpu',{move:t('move_'+type)}),650);
  }
  refreshButtons(true);
  return true;
}
function applyDash(p,dt){
  if(p.dashCurve){
    var a=p.dashCurve*dt, cs=Math.cos(a), sn=Math.sin(a);
    var nvx=p.dashVx*cs-p.dashVy*sn;
    p.dashVy=p.dashVx*sn+p.dashVy*cs; p.dashVx=nvx;
  }
  var decay=0.72+0.28*clamp(p.moveT/Math.max(p.moveDur,0.01),0,1);
  p.vx=p.dashVx*decay; p.vy=p.dashVy*decay;
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  if(Math.abs(p.vx)>14) p.face=p.vx>0?1:-1;
  if(Math.random()<0.75)
    particles.push({x:p.x-p.vx*0.05,y:p.y+16+Math.random()*16,vx:-p.vx*0.35,vy:24,
      life:0.3,t:0,c:'rgba(255,255,255,0.85)',r:2});
}

/* ---------- input ---------- */
var keys={}, joy=null, padJoy=null;
var joypad=document.getElementById('joypad'), joyknob=document.getElementById('joyknob');
window.addEventListener('keydown',function(e){
  keys[e.key.toLowerCase()]=true;
  if(e.key===' '){ e.preventDefault(); mainAction(); }
  if(e.key.toLowerCase()==='shift'||e.key.toLowerCase()==='x') subAction();
  var moveKeys={'1':'cross','2':'legs','3':'behind','4':'spin'};
  if(moveKeys[e.key]){ audio(); doDribbleMove(true,moveKeys[e.key]); }
});
window.addEventListener('keyup',function(e){ keys[e.key.toLowerCase()]=false; });

function canvasPos(e){
  var r=cv.getBoundingClientRect();
  var sx=(e.clientX-r.left), sy=(e.clientY-r.top);
  var s=Math.min(r.width/W,r.height/H);
  var ox=(r.width-W*s)/2, oy=(r.height-H*s)/2;
  return {x:(sx-ox)/s, y:(sy-oy)/s};
}
/* ポインタ取得は端末・WebViewによっては例外になることがある
   （指が既に離れている等）。失敗しても入力自体は続け、試合を止めない。 */
function safeCapture(el,id){
  try{ if(el.setPointerCapture) el.setPointerCapture(id); }catch(e){ /* 取得できなくても動かす */ }
}
function resetInputs(){
  joy=null; padJoy=null; keys={}; setPadKnob(0,0);
}
cv.addEventListener('pointerdown',function(e){
  e.preventDefault();
  if(joy) return;   // 2本目の指で操作中の指を上書きしない
  audio();
  var p=canvasPos(e);
  if(!isFinite(p.x)||!isFinite(p.y)) return;
  joy={id:e.pointerId,ox:p.x,oy:p.y,x:p.x,y:p.y};
  safeCapture(cv,e.pointerId);
});
cv.addEventListener('pointermove',function(e){
  if(joy&&e.pointerId===joy.id){
    var p=canvasPos(e);
    if(isFinite(p.x)&&isFinite(p.y)){ joy.x=p.x; joy.y=p.y; }
  }
});
function joyEnd(e){ if(joy&&e.pointerId===joy.id) joy=null; }
cv.addEventListener('pointerup',joyEnd);
cv.addEventListener('pointercancel',joyEnd);
cv.addEventListener('lostpointercapture',joyEnd);

function setPadKnob(dx,dy){
  if(joyknob) joyknob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
}
function padVector(e){
  var r=joypad.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
  var dx=e.clientX-cx, dy=e.clientY-cy, d=Math.sqrt(dx*dx+dy*dy), max=Math.max(1,r.width*0.31);
  if(!isFinite(d)) return {x:0,y:0,mag:0};
  var cd=Math.min(d,max), ux=d>0.01?dx/d:0, uy=d>0.01?dy/d:0;
  setPadKnob(ux*cd,uy*cd);
  return {x:ux,y:uy,mag:d>7?clamp(d/max,0.25,1):0};
}
if(joypad){
  joypad.addEventListener('pointerdown',function(e){
    e.preventDefault();
    if(padJoy) return;   // 2本目の指で操作中の指を上書きしない
    audio(); padJoy={id:e.pointerId,vec:padVector(e)};
    safeCapture(joypad,e.pointerId);
  });
  joypad.addEventListener('pointermove',function(e){
    if(padJoy&&e.pointerId===padJoy.id) padJoy.vec=padVector(e);
  });
  var padEnd=function(e){
    if(padJoy&&e.pointerId===padJoy.id){ padJoy=null; setPadKnob(0,0); }
  };
  joypad.addEventListener('pointerup',padEnd);
  joypad.addEventListener('pointercancel',padEnd);
  joypad.addEventListener('lostpointercapture',padEnd);
}
/* 画面を離れた・長押しメニュー等で入力が残らないようにする */
window.addEventListener('blur',resetInputs);
document.addEventListener('visibilitychange',function(){
  if(document.hidden) resetInputs();
});
document.addEventListener('contextmenu',function(e){ e.preventDefault(); });
/* 入力ベクトルは再利用オブジェクトで返す（毎サブステップの生成回避 v4.2）。
   呼び出し側は値をその場で読むこと（保持しても次回呼び出しで上書きされる）。 */
var inputVec={x:0,y:0,mag:0};
function inputVector(){
  var x=0,y=0;
  if(keys['arrowleft']||keys['a'])x-=1;
  if(keys['arrowright']||keys['d'])x+=1;
  if(keys['arrowup']||keys['w'])y-=1;
  if(keys['arrowdown']||keys['s'])y+=1;
  if(x||y){ var m=Math.sqrt(x*x+y*y);
    inputVec.x=x/m; inputVec.y=y/m; inputVec.mag=1; return inputVec; }
  if(padJoy&&padJoy.vec&&padJoy.vec.mag>0&&isFinite(padJoy.vec.x)&&isFinite(padJoy.vec.y))
    return padJoy.vec;
  if(joy){
    var dx=joy.x-joy.ox, dy=joy.y-joy.oy;
    var d=Math.sqrt(dx*dx+dy*dy);
    if(isFinite(d)&&d>7){
      inputVec.x=dx/d; inputVec.y=dy/d; inputVec.mag=clamp(d/58,0.25,1);
      return inputVec;
    }
  }
  inputVec.x=0; inputVec.y=0; inputVec.mag=0; return inputVec;
}

function mainAction(){
  audio();
  if(MP.active){ mpLocalAction('main'); return; }
  if(!G.started||G.paused||G.mode==='menu'||G.mode==='over') return;
  if(G.mode!=='play') {
    // allow block jump while cpu shot is in the air
    if(G.mode==='shot'&&G.poss==='cpu') userBlockJump();
    return;
  }
  if(G.poss==='you'){
    if(you.stumble>0) return;
    startShot(true);
  }else{
    userBlockJump();
  }
}
function subAction(){
  audio();
  if(MP.active){ mpLocalAction('sub'); return; }
  if(!G.started||G.paused||G.mode!=='play') return;
  if(G.poss==='you') pumpFake();
  else attemptSteal(true);
}
document.getElementById('btnShoot').addEventListener('pointerdown',function(e){ e.preventDefault(); mainAction(); });
document.getElementById('btnFake').addEventListener('pointerdown',function(e){ e.preventDefault(); subAction(); });
document.querySelectorAll('#moves button').forEach(function(b){
  b.addEventListener('pointerdown',function(e){
    e.preventDefault(); audio();
    doDribbleMove(true,moveKey(b.getAttribute('data-move')));
  });
});

/* ---------- movement & AI ---------- */
function movePlayer(p,tx,ty,speed,dt){
  var dx=tx-p.x, dy=ty-p.y, d=Math.sqrt(dx*dx+dy*dy);
  if(d<3){ p.vx*=0.7; p.vy*=0.7; return d; }
  var sp=Math.min(speed, d/Math.max(dt,0.001));
  p.vx=dx/d*sp; p.vy=dy/d*sp;
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  if(Math.abs(p.vx)>12) p.face=p.vx>0?1:-1;
  return d;
}
function clampCourt(p){
  p.x=clamp(p.x,COURT.x+20,COURT.x+COURT.w-20);
  p.y=clamp(p.y,COURT.y+52,COURT.y+COURT.h-16);
}
function separate(){
  if(you.fallen>0||cpu.fallen>0) return;   // step over a fallen defender
  var d=dist(you,cpu);
  if(d<46&&d>0.01){
    var push=(46-d)/2, dx=(cpu.x-you.x)/d, dy=(cpu.y-you.y)/d;
    you.x-=dx*push; you.y-=dy*push;
    cpu.x+=dx*push; cpu.y+=dy*push;
    clampCourt(you); clampCourt(cpu);
  }
}
function physics(p,dt,offensePlayer){
  if(p.z>0||p.vz>0){
    p.z+=p.vz*dt; p.vz-=1150*dt;
    if(p.z<=0){ p.z=0; p.vz=0; }
  }
  if(p.poseT>0){ p.poseT-=dt; if(p.poseT<=0&&p.fallen<=0) p.pose=(p===(offensePlayer||off())?'dribble':'defense'); }
  if(p.fallen>0){ p.fallen-=dt; if(p.fallen<=0){ p.fallen=0; p.pose=(p===(offensePlayer||off())?'dribble':'defense'); p.stumble=Math.max(p.stumble,0.3); } }
  if(p.moveT>0){ p.moveT-=dt; if(p.moveT<=0){ p.moveT=0; p.moveType=null; } }
  if(p.moveCool>0)p.moveCool-=dt;
  if(p.chainT>0){ p.chainT-=dt; if(p.chainT<=0)p.chain=0; }
  if(p.cool>0)p.cool-=dt;
  if(p.stumble>0)p.stumble-=dt;
  if(p.lunge>0)p.lunge-=dt;
  var sp=Math.sqrt(p.vx*p.vx+p.vy*p.vy);
  p.run+=dt*(4+sp/16);
}
var dribblePhase=0, lastBounce=0;
/* ドリブル技の進行度とボール位置は、通常対戦・オンライン対戦・
   キャラクターの腕の追従で共通に使う（技ごとの見た目を揃えるため）。 */
function moveProgress(p){
  return (p&&p.moveDur>0)?1-clamp(p.moveT/p.moveDur,0,1):0;
}
function dribbleBallOffset(type,face,pr){
  if(type==='cross')  return {dx:face*(-24+48*pr), dy:18, z:5+Math.sin(pr*Math.PI)*9};
  if(type==='legs')   return {dx:Math.sin(pr*Math.PI*2)*8, dy:14,
                              z:Math.abs(Math.sin(pr*Math.PI*2))*15};
  if(type==='behind') return {dx:-face*20, dy:10, z:16+Math.sin(pr*Math.PI)*14};
  var ang=pr*Math.PI*2;   // spin: ball orbits the body
  return {dx:Math.cos(ang)*26, dy:8+Math.sin(ang)*10, z:22};
}
function placeMoveBall(o){
  var b=dribbleBallOffset(o.moveType,o.face,moveProgress(o));
  ball.x=o.x+b.dx; ball.y=o.y+b.dy; ball.z=b.z;
}
/* holdFake: シュートの溜め中はボールを抱える（1人プレイのCPUのみ）。
   mode: バウンド音を出すのは play 中だけ。 */
function ballDribble(dt,o,holdFake,mode){
  if(holdFake||o.pose==='fake'){
    ball.x=o.x+o.face*6; ball.y=o.y-36; ball.z=40;
    return;
  }
  if(o.moveT>0&&o.moveType){ placeMoveBall(o); return; }
  dribblePhase+=dt*7.2;
  var bounce=Math.abs(Math.sin(dribblePhase));
  ball.x=o.x+o.face*24;
  ball.y=o.y+16;
  ball.z=bounce*30;
  if(bounce<0.12&&performance.now()-lastBounce>260&&mode==='play'){
    lastBounce=performance.now(); SFX.bounce();
  }
}
function updateBallDribble(dt){ ballDribble(dt,off(),G.cpuWindup>0,G.mode); }

function cpuOffense(dt){
  var o=cpu, d=you, D=DIFF[diffKey];
  if(G.cpuWindup>0){
    G.cpuWindup-=dt; o.vx*=0.8; o.vy*=0.8; o.pose='fake';
    if(G.cpuWindup<=0) startShot(false);
    return;
  }
  if(o.moveT>0){ applyDash(o,dt); return; }
  G.cpuMoveT-=dt;
  if(G.cpuMoveT<=0){
    var rimNow=distXY(o.x,o.y,RIM);
    if(dist(o,d)<125&&rimNow>105&&G.clock>3.5&&o.z===0&&Math.random()<0.8){
      var bag=['cross','cross','legs','spin','behind'];
      if(doDribbleMove(false,bag[(Math.random()*bag.length)|0])){
        G.cpuPlan=null;
        G.cpuMoveT=(2.8+Math.random()*2.2)*(diffKey==='hard'?0.75:1);
        return;
      }
    }
    G.cpuMoveT=0.7;
  }
  G.cpuPlanT-=dt;
  var dd=dist(o,d), rimD=distXY(o.x,o.y,RIM);
  if(!G.cpuPlan||G.cpuPlanT<=0){
    var r=Math.random();
    if(rimD<150&&r<0.55) G.cpuPlan={x:RIM.x+(Math.random()<0.5?-34:34),y:RIM.y+52};       // drive to rim
    else if(r<0.45) G.cpuPlan={x:clamp(o.x+(Math.random()<0.5?-1:1)*(90+Math.random()*90),60,360),
                               y:clamp(o.y-40-Math.random()*70,120,520)};                 // crossover drive
    else if(r<0.72) G.cpuPlan={x:clamp(210+(Math.random()*260-130),55,365),y:330+Math.random()*130}; // pull back
    else G.cpuPlan={x:clamp(o.x+(Math.random()*160-80),55,365),y:clamp(o.y+(Math.random()*90-60),140,540)};
    G.cpuPlanT=0.85+Math.random()*0.7;
  }
  var sp=D.cpuSpeed*(o.stumble>0?0.4:1);
  movePlayer(o,G.cpuPlan.x,G.cpuPlan.y,sp,dt);
  // decide to shoot
  var open=dd>92, veryOpen=dd>128;
  var want=false;
  if(G.clock<2.6) want=true;
  else if(rimD<118&&dd>52&&Math.random()<dt*2.2) want=true;                    // dunk chance
  else if(veryOpen&&G.clock<11&&Math.random()<dt*1.5) want=true;
  else if(open&&rimD<230&&G.clock<8&&Math.random()<dt*1.1) want=true;
  else if(G.clock<5&&Math.random()<dt*1.6) want=true;
  if(want&&o.z===0){
    G.cpuWindup=0.48;   // telegraph: user can block / steal
    o.pose='fake'; o.poseT=0.48;
  }
}
function cpuDefense(dt){
  var d=cpu, o=you, D=DIFF[diffKey];
  if(d.fallen>0){ d.vx=0; d.vy=0; return; }
  // stand between you and the rim
  var dx=RIM.x-o.x, dy=RIM.y-o.y, m=Math.sqrt(dx*dx+dy*dy)||1;
  var tx=o.x+dx/m*66, ty=o.y+dy/m*66;
  // if you are already close to rim, guard the rim side tighter
  var sp=D.defSpeed*(d.stumble>0?0.35:1)*(d.z>0?0.25:1);
  movePlayer(d,tx,ty,sp,dt);
  if(d.poseT<=0) d.pose='defense';
  // steal attempts: when you linger close
  G.cpuStealT-=dt;
  if(G.cpuStealT<=0){
    if(dist(d,o)<76&&d.z===0){
      attemptSteal(false);
      G.cpuStealT=2.6+Math.random()*2.2;
    }else G.cpuStealT=0.5;
  }
}

/* 画面の揺れ・ネット・パーティクル（1人プレイ／対戦共通） */
function updateFx(dt){
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*26);
  if(G.net>0)G.net=Math.max(0,G.net-dt*2.2);
  if(G.rimShake>0)G.rimShake=Math.max(0,G.rimShake-dt*3);
  for(var i=particles.length-1;i>=0;i--){
    var pt=particles[i]; pt.t+=dt;
    pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=340*dt;
    if(pt.t>pt.life){ // 末尾と入れ替えて消す（spliceの詰め直し回避）
      particles[i]=particles[particles.length-1]; particles.pop();
    }
  }
}
function update(dt){
  updateFx(dt);
  if(G.bigT>0)G.bigT-=dt;
  if(G.paused||G.mode==='menu'||G.mode==='over') return;

  physics(you,dt); physics(cpu,dt);

  if(G.mode==='check'){
    G.timer-=dt;
    updateBallDribble(dt);
    if(G.timer<=0){ G.mode='play'; SFX.whistle(); syncHUD(); }
    return;
  }
  if(G.mode==='dead'){
    G.timer-=dt;
    if(ball.state==='loose') updateLoose(dt);
    if(G.timer<=0) swapPossession(G.nextReason);
    return;
  }
  if(G.mode==='dunk'){
    var o=off(), d=def();
    G.timer-=dt;
    var t=1-clamp(G.timer/0.62,0,1);
    var ease=t*t*(3-2*t);
    o.x=G.dunkFrom.x+(RIM.x+(G.dunkFrom.x<RIM.x?-16:16)-G.dunkFrom.x)*ease;
    o.y=G.dunkFrom.y+(RIM.y+34-G.dunkFrom.y)*ease;
    o.z=Math.sin(t*Math.PI)*74;
    o.vz=Math.cos(t*Math.PI)*Math.PI*74/0.62;
    o.vx=(RIM.x+(G.dunkFrom.x<RIM.x?-16:16)-G.dunkFrom.x)*6*t*(1-t)/0.62;
    o.face=RIM.x>=G.dunkFrom.x?1:-1;
    ball.x=o.x+o.face*16; ball.y=o.y-66-o.z*0.4; ball.z=o.z+70;
    // defender jumps to contest
    if(G.poss==='you'&&d.fallen<=0&&d.z===0&&t>0.25&&dist(d,o)<120) { jump(d,450); d.pose='block'; d.poseT=0.6; }
    if(G.timer<=0){ o.z=0; finishDunk(); }
    return;
  }
  if(G.mode==='shot'){
    var oo=off();
    G.timer+=dt;
    if(ball.state==='held'){
      ball.x=oo.x+oo.face*8; ball.y=oo.y-52; ball.z=58+oo.z;
      if(G.timer>=0.20) releaseBall();
    }
    if(ball.state==='flight'){
      ball.t+=dt/ball.dur;
      var tt=clamp(ball.t,0,1);
      ball.x=ball.fx+(ball.tx-ball.fx)*tt;
      ball.y=ball.fy+(ball.ty-ball.fy)*tt;
      ball.z=64+Math.sin(tt*Math.PI)*(120+distXY(ball.fx,ball.fy,RIM)*0.22)-tt*64;
      ball.spin+=dt*9;
      if(G.cpuBlockAt>0){
        G.cpuBlockAt-=dt;
        if(G.cpuBlockAt<=0&&cpu.fallen<=0){ jump(cpu,460); cpu.pose='block'; cpu.poseT=0.55; }
      }
      if(G.pendingBlock>0){
        G.pendingBlock-=dt;
        if(G.pendingBlock<=0) tryBlockCheck();
      }
      if(ball.t>=1&&G.mode==='shot') finishShot();
    }
    return;
  }

  /* play */
  G.clock-=dt;
  if(G.clock<=0){
    G.clock=0; SFX.buzzer(); bigText(t('timeUp'));
    endPossession(t(G.poss==='you'?'clockViolation':'clockStop'),1.1);
    syncHUD(); return;
  }
  // user movement
  var iv=inputVector();
  if(you.fallen>0){ you.vx=0; you.vy=0; }
  else if(you.moveT>0){ applyDash(you,dt); }
  else{
    var uSpeed=you.stumble>0?80:(you.z>0?60:224);
    you.vx=iv.x*iv.mag*uSpeed; you.vy=iv.y*iv.mag*uSpeed;
    you.x+=you.vx*dt; you.y+=you.vy*dt;
    if(Math.abs(you.vx)>14) you.face=you.vx>0?1:-1;
  }
  if(you.poseT<=0&&you.fallen<=0) you.pose=(G.poss==='you'?'dribble':'defense');
  clampCourt(you);

  if(G.poss==='you') cpuDefense(dt); else cpuOffense(dt);
  clampCourt(cpu);
  separate();
  updateBallDribble(dt);
  syncClock();
}
function updateLoose(dt){
  ball.t+=dt*1.6;
  var t=clamp(ball.t,0,1);
  ball.x=ball.fx+(ball.tx-ball.fx)*t;
  ball.y=ball.fy+(ball.ty-ball.fy)*t;
  ball.z=Math.abs(Math.sin(t*Math.PI*2.2))*(1-t)*46;
  ball.spin+=dt*7;
}

/* ---------- drawing ---------- */
var view={s:1,ox:0,oy:0,w:0,h:0};
var playarea=document.getElementById('playarea');
/* コート枠そのものを420:600の比率で置く（縦に伸ばさない）。
   操作ボタンは下のコントローラーへ移したので、コートは画面幅いっぱいまで広げる。 */
function layoutCourt(){
  var pr=playarea.getBoundingClientRect();
  if(pr.width<10||pr.height<10) return;
  var availW=pr.width-16, availH=pr.height-10;
  var stageH=Math.min(availH,availW*H/W);
  var stageW=stageH*W/H;
  stage.style.width=Math.round(stageW)+'px';
  stage.style.height=Math.round(stageH)+'px';
}
function resizeNow(){
  layoutCourt();
  var r=stage.getBoundingClientRect();
  if(!isFinite(r.width)||!isFinite(r.height)||r.width<10||r.height<10) return;
  var dpr=Math.min(window.devicePixelRatio||1,2);
  if(!isFinite(dpr)||dpr<=0) dpr=1;
  // 同じ大きさ・同じDPRなら作り直さない（cv.width代入は
  // バッキングストアの再確保になるため v4.2）
  if(cv.width===Math.round(r.width*dpr)&&cv.height===Math.round(r.height*dpr)
     &&view.dpr===dpr) return;
  cv.style.width=Math.round(r.width)+'px'; cv.style.height=Math.round(r.height)+'px';
  cv.width=Math.round(r.width*dpr); cv.height=Math.round(r.height*dpr);
  view.w=r.width; view.h=r.height;
  view.s=Math.min(r.width/W,r.height/H);
  view.ox=(r.width-W*view.s)/2; view.oy=(r.height-H*view.s)/2;
  view.dpr=dpr;
  releaseCourtLayer(); // 拡大率が変わったら静的コートを作り直す
}
/* 広告の表示切り替え等でリサイズが連続しても、1フレームに
   1回だけ処理する（v4.4。キャンバス再確保とコート再描画の
   繰り返しでメインスレッドを塞がない）。 */
var resizeQueued=false;
function resize(){
  if(resizeQueued) return;
  resizeQueued=true;
  requestAnimationFrame(function(){ resizeQueued=false; resizeNow(); });
}
window.addEventListener('resize',resize);

var grain=[];
(function(){
  var seed=7;
  function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  for(var i=0;i<130;i++) grain.push({x:rnd()*W,y:rnd()*H,l:30+rnd()*90,a:0.04+rnd()*0.07});
})();

function drawCourt(){
  // wood floor
  var plankW=47;
  for(var x=0,i=0;x<W;x+=plankW,i++){
    ctx.fillStyle=i%2?'#c98d4e':'#d29a58';
    ctx.fillRect(x,0,plankW,H);
    ctx.fillStyle='rgba(120,72,30,0.35)';
    ctx.fillRect(x,0,1.5,H);
  }
  ctx.strokeStyle='rgba(140,90,40,0.5)'; ctx.lineWidth=1;
  grain.forEach(function(g){
    ctx.globalAlpha=g.a*2.2;
    ctx.beginPath(); ctx.moveTo(g.x,g.y);
    ctx.quadraticCurveTo(g.x+3,g.y+g.l/2,g.x,g.y+g.l); ctx.stroke();
  });
  ctx.globalAlpha=1;
  // painted key
  ctx.fillStyle='rgba(23,64,120,0.82)';
  ctx.fillRect(150,COURT.y,120,196);
  ctx.fillStyle='rgba(23,64,120,0.35)';
  ctx.beginPath(); ctx.arc(210,COURT.y+196,60,0,Math.PI); ctx.fill();
  // lines
  ctx.strokeStyle='#ffffff'; ctx.lineWidth=3;
  ctx.strokeRect(COURT.x,COURT.y,COURT.w,COURT.h);
  ctx.strokeRect(150,COURT.y,120,196);
  ctx.beginPath(); ctx.arc(210,COURT.y+196,60,0,Math.PI*2); ctx.stroke();
  // 3pt: corner lines + arc (arc bulges toward half court)
  ctx.beginPath();
  ctx.moveTo(48,COURT.y); ctx.lineTo(48,286);
  ctx.arc(RIM.x,RIM.y,238,Math.atan2(286-RIM.y,48-RIM.x),Math.atan2(286-RIM.y,372-RIM.x),true);
  ctx.lineTo(372,COURT.y);
  ctx.stroke();
  // restricted arc
  ctx.beginPath(); ctx.arc(RIM.x,RIM.y,44,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
  // center circle (bottom, half court line)
  ctx.beginPath(); ctx.arc(210,COURT.y+COURT.h,74,Math.PI,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(COURT.x,COURT.y+COURT.h); ctx.lineTo(COURT.x+COURT.w,COURT.y+COURT.h); ctx.stroke();
  // check-ball spot
  ctx.fillStyle='rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(210,438,4,0,Math.PI*2); ctx.fill();
}
function drawHoopBack(){
  // support + backboard
  ctx.fillStyle='#33415c';
  ctx.fillRect(204,COURT.y-2,12,34);
  ctx.fillStyle='rgba(240,246,255,0.94)';
  ctx.strokeStyle='#22304d'; ctx.lineWidth=2.5;
  roundRect(162,52,96,58,5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='#f2760a'; ctx.lineWidth=3;
  ctx.strokeRect(192,72,36,28);
}
function drawHoopFront(){
  var shx=G.rimShake>0?Math.sin(performance.now()/28)*2.2*G.rimShake:0;
  // net
  var sway=G.net>0?Math.sin(performance.now()/70)*7*G.net:0;
  ctx.strokeStyle='rgba(255,255,255,0.92)'; ctx.lineWidth=1.8;
  var topW=17,botW=10,topY=RIM.y+3,botY=RIM.y+34;
  for(var i=-2;i<=2;i++){
    ctx.beginPath();
    ctx.moveTo(RIM.x+shx+i*(topW/2),topY);
    ctx.quadraticCurveTo(RIM.x+shx+i*(botW/2)+sway*0.4,(topY+botY)/2,RIM.x+shx+i*(botW/2)+sway,botY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(RIM.x+shx+i*(topW/2),topY);
    ctx.lineTo(RIM.x+shx+(i+(i<2?1:0))*(botW/2)+sway,botY-8);
    ctx.stroke();
  }
  // rim
  ctx.strokeStyle='#e85d04'; ctx.lineWidth=4.5;
  ctx.beginPath(); ctx.ellipse(RIM.x+shx,RIM.y,19,6.5,0,0,Math.PI*2); ctx.stroke();
}
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function limb(x1,y1,x2,y2,x3,y3,w,color){
  ctx.strokeStyle=color; ctx.lineWidth=w; ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.stroke();
}
/* 質感のあるボール（v3.0）: 革の粒感と陰影を付けた下地を一度だけ作って
   使い回す。大きさ・動き・回転（継ぎ目の向き）は従来どおり。 */
var ballSprite=null;
function makeBallSprite(){
  var S=128, c=document.createElement('canvas'); c.width=c.height=S;
  var g2=c.getContext('2d'), cx=S/2, cy=S/2, r=S/2-2;
  var g=g2.createRadialGradient(cx-r*0.38,cy-r*0.42,r*0.12,cx,cy,r);
  g.addColorStop(0,'#ffc07d'); g.addColorStop(0.35,'#f98d2e');
  g.addColorStop(0.72,'#e86a08'); g.addColorStop(1,'#a84302');
  g2.fillStyle=g;
  g2.beginPath(); g2.arc(cx,cy,r,0,Math.PI*2); g2.fill();
  // 革の粒感（決定的な疑似乱数で毎回同じ模様）
  g2.save();
  g2.beginPath(); g2.arc(cx,cy,r,0,Math.PI*2); g2.clip();
  var seed=1234567;
  function rnd(){ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; }
  for(var i=0;i<900;i++){
    var a=rnd()*Math.PI*2, d=Math.sqrt(rnd())*r;
    var px=cx+Math.cos(a)*d, py=cy+Math.sin(a)*d;
    var light=(px-cx)/r*-0.5+(py-cy)/r*-0.5;   // 左上ほど明るく
    g2.fillStyle=rnd()<0.5
      ? 'rgba(120,48,4,'+(0.10+0.10*Math.max(0,-light))+')'
      : 'rgba(255,190,120,'+(0.08+0.12*Math.max(0,light))+')';
    g2.beginPath(); g2.arc(px,py,0.9+rnd()*1.3,0,Math.PI*2); g2.fill();
  }
  // 右下の落ち影と左上のハイライト
  var sh=g2.createRadialGradient(cx+r*0.55,cy+r*0.6,r*0.2,cx+r*0.55,cy+r*0.6,r*1.25);
  sh.addColorStop(0,'rgba(80,30,0,0.42)'); sh.addColorStop(1,'rgba(80,30,0,0)');
  g2.fillStyle=sh; g2.fillRect(0,0,S,S);
  var hl=g2.createRadialGradient(cx-r*0.42,cy-r*0.48,1,cx-r*0.42,cy-r*0.48,r*0.55);
  hl.addColorStop(0,'rgba(255,240,220,0.55)'); hl.addColorStop(1,'rgba(255,240,220,0)');
  g2.fillStyle=hl; g2.fillRect(0,0,S,S);
  g2.restore();
  return c;
}
function drawBall(x,y,z,scale){
  var r=13*(scale||1)*(1+z/260);
  var by=y-z;
  ctx.fillStyle='rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x,y+16,r*0.85,r*0.32,0,0,Math.PI*2); ctx.fill();
  if(!ballSprite) ballSprite=makeBallSprite();
  ctx.drawImage(ballSprite,x-r,by-r,r*2,r*2);
  // 継ぎ目（溝の影＋すぐ下の明るい縁で立体感）
  var seamW=Math.max(1.2,r*0.11);
  function seam(path){
    ctx.strokeStyle='rgba(255,180,110,0.5)'; ctx.lineWidth=seamW*0.7;
    ctx.save(); ctx.translate(0,seamW*0.55); path(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle='rgba(70,30,4,0.85)'; ctx.lineWidth=seamW;
    path(); ctx.stroke();
  }
  seam(function(){ ctx.beginPath(); ctx.arc(x,by,r-seamW*0.5,0,Math.PI*2); });
  /* 継ぎ目は本物のバスケットボールの配置（v3.1）:
     横一直線＋縦の線＋左右の曲線。縦・左右は球面の経線として描くので、
     spin=0 では真ん中が縦一直線、左右が外へ膨らむ曲線になり、
     回転すると線が横へ流れて端で消え、次の線が入ってくる。 */
  ctx.save();
  ctx.beginPath(); ctx.arc(x,by,r-seamW*0.4,0,Math.PI*2); ctx.clip();
  seam(function(){ ctx.beginPath();
    ctx.moveTo(x-r,by); ctx.lineTo(x+r,by); });   // 横一直線
  ballSeamMeridians(ball.spin).forEach(function(m){
    seam(function(){
      ctx.beginPath();
      for(var i=0;i<=24;i++){
        var u=-Math.PI/2+Math.PI*i/24;
        var px=x+r*Math.cos(u)*m.bulge, py=by+r*Math.sin(u);
        if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
    });
  });
  ctx.restore();
}
/* 見えている経線（縦の線・左右の曲線）の位置。bulge は中心での横ずれ（半径比）。
   経線は約49度間隔で、正面を向いたものだけが見える。 */
/* 戻り値は再利用配列（次の呼び出しで上書きされる） */
var seamMeridians=[];
for(var smi=0;smi<9;smi++) seamMeridians.push({bulge:0});
function ballSeamMeridians(spin){
  var n=0;
  for(var k=-4;k<=4;k++){
    var lambda=spin+k*0.85;
    if(Math.cos(lambda)>0.08){
      if(!seamMeridians[n]) seamMeridians[n]={bulge:0};
      seamMeridians[n++].bulge=Math.sin(lambda);
    }
  }
  seamMeridians.length=n;
  return seamMeridians;
}

/* 頭部（キャラクターで顔だけ変わる。位置・大きさは全員同じ） */
function drawHead(p,headY,f,fallen){
  var c=p.char, skin=p.skin;
  if(c.monkey){   // 丸い耳
    [-12,12].forEach(function(ex){
      ctx.fillStyle=skin;
      ctx.beginPath(); ctx.arc(ex,headY,5.6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#f0c8a0';
      ctx.beginPath(); ctx.arc(ex,headY,3,0,Math.PI*2); ctx.fill();
    });
  }
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(0,headY,12.5,0,Math.PI*2); ctx.fill();
  if(p.hair){     // スキンヘッド・ゾルグは髪なし
    ctx.fillStyle=p.hair;
    ctx.beginPath(); ctx.arc(0,headY-2.5,12.5,Math.PI*1.02,Math.PI*1.98); ctx.fill();
  }
  if(!c.alien){   // ヘッドバンド（ゾルグは触角）
    ctx.fillStyle=p.color;
    ctx.fillRect(-12.5,headY-7,25,5);
  }else{
    ctx.strokeStyle='#4e8f35'; ctx.lineWidth=2.4; ctx.lineCap='round';
    [-5,5].forEach(function(ex){
      ctx.beginPath(); ctx.moveTo(ex,headY-10);
      ctx.quadraticCurveTo(ex*1.5,headY-18,ex*1.9,headY-23); ctx.stroke();
      ctx.fillStyle='#f2760a';
      ctx.beginPath(); ctx.arc(ex*1.9,headY-24.5,3.4,0,Math.PI*2); ctx.fill();
    });
  }
  if(c.monkey){   // 薄茶の口元
    ctx.fillStyle='#f0c8a0';
    ctx.beginPath(); ctx.ellipse(f*1.5,headY+5.5,7,5.4,0,0,Math.PI*2); ctx.fill();
  }
  if(fallen){
    ctx.strokeStyle='#26221f'; ctx.lineWidth=1.8; ctx.lineCap='round';
    [-4.5,4.5].forEach(function(ex){          // X X eyes
      ctx.beginPath();
      ctx.moveTo(ex-2.4,headY-0.4); ctx.lineTo(ex+2.4,headY+4.4);
      ctx.moveTo(ex+2.4,headY-0.4); ctx.lineTo(ex-2.4,headY+4.4);
      ctx.stroke();
    });
    ctx.beginPath(); ctx.arc(0,headY+8.5,2.6,0,Math.PI*2); ctx.stroke();
    return;
  }
  if(c.alien){    // 大きな黒目
    [-4.5,4.5].forEach(function(ex){
      ctx.fillStyle='#101418';
      ctx.beginPath(); ctx.ellipse(ex+f*1.5,headY+1.5,3.1,3.9,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(ex+f*1.5-1,headY+0.2,1.1,0,Math.PI*2); ctx.fill();
    });
  }else{
    ctx.fillStyle='#26221f';
    ctx.beginPath(); ctx.arc(-4.5+f*1.5,headY+2,1.7,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(4.5+f*1.5,headY+2,1.7,0,Math.PI*2); ctx.fill();
  }
  ctx.strokeStyle=c.monkey?'#8a5a33':'#8a5a3a'; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.arc(f*1.5,headY+6,3.6,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
}

function drawFallen(p,label){
  // sitting on the court, stars circling — the ankle-break payoff
  ctx.save();
  ctx.translate(p.x,p.y+4);
  var skin=p.skin;
  limb(-8,12,-24,28,-31,42,8.5,skin);
  limb(8,12,24,28,31,42,8.5,skin);
  ctx.fillStyle='#ffffff';
  roundRect(-39,38,16,7,3); ctx.fill();
  roundRect(23,38,16,7,3); ctx.fill();
  limb(-13,-24,-27,-6,-31,12,7.5,skin);   // arms braced behind
  limb(13,-24,27,-6,31,12,7.5,skin);
  ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(-31,12,4.6,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(31,12,4.6,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=p.dark;
  roundRect(-15,0,30,16,5); ctx.fill();
  ctx.rotate(-0.07);
  ctx.fillStyle=p.color;
  roundRect(-15,-36,30,38,8); ctx.fill();
  ctx.fillStyle=p.char.trim;
  ctx.fillRect(-15,-6,30,3);
  ctx.fillStyle=p.char.numColor;
  ctx.font='900 15px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(p.num,0,-18);
  var headY=-50;
  drawHead(p,headY,1,true);
  ctx.fillStyle='#ffb020';
  ctx.font='900 14px system-ui,sans-serif';
  for(var i=0;i<3;i++){
    var a=performance.now()/240+i*(Math.PI*2/3);
    ctx.fillText('✦',Math.cos(a)*21,headY-13+Math.sin(a)*6);
  }
  ctx.restore();
  ctx.font='800 11px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='rgba(10,15,30,0.55)';
  var tw=labelWidth(label);
  roundRect(p.x-tw/2,p.y-92,tw,17,8); ctx.fill();
  ctx.fillStyle='#fff'; ctx.textBaseline='middle';
  ctx.fillText(label,p.x,p.y-83);
}
function shoe(x,y,stripe){ roundRect(x-7,y-4,15,7,3); ctx.fill();
  ctx.fillStyle=stripe; ctx.fillRect(x-7,y+1,15,2.5); ctx.fillStyle='#ffffff'; }
function handDot(x,y,skin){ ctx.fillStyle=skin;
  ctx.beginPath(); ctx.arc(x,y,4.6,0,Math.PI*2); ctx.fill(); }
function drawPlayer(p,label,opts){
  var z=p.z;
  var bob=(p.z===0&&Math.sqrt(p.vx*p.vx+p.vy*p.vy)>24)?Math.abs(Math.sin(p.run))*3:0;
  var movePr=(p.pose==='move')?moveProgress(p):0;
  var moveEnv=Math.sin(movePr*Math.PI);   // 技の真ん中で一番大きく動く
  var moveLean=0;
  if(p.pose==='move'){
    if(p.moveType==='cross') moveLean=p.face*(0.10+0.14*moveEnv);       // 切り返し方向へ倒れ込む
    else if(p.moveType==='legs') moveLean=p.face*0.06*moveEnv;          // 低く前へ
    else if(p.moveType==='behind') moveLean=-p.face*0.10*moveEnv;       // 背中側へひねる
    else moveLean=p.face*0.12*moveEnv;                                  // spin
  }
  var lean=clamp(p.vx/900,-0.16,0.16)+moveLean+(p.lunge>0?p.face*0.22:0)+(p.stumble>0?Math.sin(performance.now()/60)*0.08:0);
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(p.x,p.y+30,21-z*0.08,7.5,0,0,Math.PI*2); ctx.fill();
  // possession ring
  var hasBall = opts ? opts.hasBall
    : (off()===p&&(G.mode==='play'||G.mode==='check'));
  if(hasBall){
    ctx.strokeStyle=(opts&&opts.ring)||p.char.ring;
    ctx.lineWidth=3;
    ctx.beginPath(); ctx.ellipse(p.x,p.y+30,27,10,0,0,Math.PI*2); ctx.stroke();
  }
  if(p.fallen>0){ drawFallen(p,label); return; }
  ctx.save();
  ctx.translate(p.x,p.y-z-bob);
  ctx.rotate(lean);
  if(p.pose==='move'&&p.moveType==='spin'&&p.moveDur>0){
    var sx=Math.cos(movePr*Math.PI*2);
    ctx.scale(Math.max(0.28,Math.abs(sx))*(sx<0?-1:1),1);   // body whirls around
  }
  var f=p.face;
  var runPh=p.run;
  var moving=Math.sqrt(p.vx*p.vx+p.vy*p.vy)>24&&p.z===0;
  var legSwing=moving?Math.sin(runPh)*13:0;
  var crouch=(p.pose==='defense')?5:(p.pose==='fake'?7:0);
  if(p.pose==='move'){   // 技ごとに沈み込みを変える
    crouch+=moveEnv*(p.moveType==='legs'?8:(p.moveType==='cross'?5:(p.moveType==='behind'?3:4)));
  }
  var hipY=8+crouch, shoulderY=-24+crouch;
  var skin=p.skin;
  if(p.char.monkey){   // しっぽ（体の後ろ）
    ctx.strokeStyle='#6e4525'; ctx.lineWidth=4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-10,hipY+2);
    ctx.quadraticCurveTo(-26,hipY+10,-24,hipY+26); ctx.stroke();
  }
  // legs
  if(p.z>6){
    limb(-7,hipY,-13,hipY+16,-9,hipY+30,8,skin);
    limb(7,hipY,14,hipY+13,17,hipY+26,8,skin);
  }else if(p.pose==='defense'){
    limb(-7,hipY,-19,hipY+13,-22,hipY+27,8.5,skin);
    limb(7,hipY,19,hipY+13,22,hipY+27,8.5,skin);
  }else if(p.pose==='move'&&p.moveType==='legs'){
    var spread=10+9*moveEnv;   // 股下を通すため脚を開く
    limb(-7,hipY,-spread-4,hipY+13,-spread-6,hipY+27,8,skin);
    limb(7,hipY,spread+4,hipY+13,spread+6,hipY+27,8,skin);
  }else if(p.pose==='move'&&p.moveType==='cross'){
    var step=f*(8+12*movePr);   // 切り返し方向へ踏み込む
    limb(-7,hipY,-8+step*0.4,hipY+14,-8+step,hipY+27,8,skin);
    limb(7,hipY,8+step*0.4,hipY+14,8-step*0.5,hipY+28,8,skin);
  }else{
    limb(-7,hipY,-8+legSwing*0.5,hipY+14,-8+legSwing,hipY+28-Math.max(0,legSwing)*0.25,8,skin);
    limb(7,hipY,8-legSwing*0.5,hipY+14,8-legSwing,hipY+28-Math.max(0,-legSwing)*0.25,8,skin);
  }
  // shoes
  ctx.fillStyle='#ffffff';
  shoe(-8+(p.z>6?-1:legSwing),hipY+30,p.char.stripe);
  shoe(8+(p.z>6?9:-legSwing),hipY+30,p.char.stripe);
  // shorts
  ctx.fillStyle=p.dark;
  roundRect(-14,hipY-6,28,17,5); ctx.fill();
  ctx.fillStyle=p.char.trim;
  ctx.fillRect(-14,hipY+8,28,3);
  // torso / jersey
  ctx.fillStyle=p.color;
  roundRect(-15,shoulderY-4,30,hipY-shoulderY+4,8); ctx.fill();
  ctx.save();
  roundRect(-15,shoulderY-4,30,hipY-shoulderY+4,8); ctx.clip();
  ctx.fillStyle=p.char.trim;
  ctx.fillRect(-15,hipY-5,30,3);
  ctx.restore();
  ctx.fillStyle=p.char.numColor;
  ctx.font='900 15px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(p.num,0,shoulderY+13);
  // arms by pose
  var wave=Math.sin(performance.now()/180)*4;
  if(p.pose==='defense'){
    // arms spread wide — the signature stance
    limb(-13,shoulderY+2,-30,shoulderY-8+wave,-40,shoulderY-24+wave,7.5,skin);
    limb(13,shoulderY+2,30,shoulderY-8-wave,40,shoulderY-24-wave,7.5,skin);
    handDot(-40,shoulderY-24+wave,skin); handDot(40,shoulderY-24-wave,skin);
  }else if(p.pose==='block'){
    limb(-13,shoulderY+2,-24,shoulderY-14,-30,shoulderY-30,7.5,skin);
    limb(13,shoulderY+2,17,shoulderY-24,18,shoulderY-46,7.5,skin);
    handDot(18,shoulderY-46,skin); handDot(-30,shoulderY-30,skin);
  }else if(p.pose==='shoot'||p.pose==='fake'){
    limb(-13,shoulderY+2,-16,shoulderY-16,-8,shoulderY-30,7.5,skin);
    limb(13,shoulderY+2,17,shoulderY-18,11,shoulderY-36,7.5,skin);
    handDot(11,shoulderY-36,skin); handDot(-8,shoulderY-30,skin);
  }else if(p.pose==='dunk'){
    limb(-13,shoulderY+2,-26,shoulderY+8,-32,shoulderY+22,7.5,skin);
    limb(13,shoulderY+2,20*f,shoulderY-26,24*f,shoulderY-50,7.5,skin);
    handDot(24*f,shoulderY-50,skin);
  }else if(p.pose==='steal'){
    limb(-13,shoulderY+2,-24,shoulderY+10,-30,shoulderY+24,7.5,skin);
    limb(13,shoulderY+2,30*f,shoulderY+6,44*f,shoulderY+2,7.5,skin);
    handDot(44*f,shoulderY+2,skin);
  }else if(p.pose==='move'){
    // 腕はボール位置（dribbleBallOffset）に追従させ、技ごとに形を変える
    var bo=dribbleBallOffset(p.moveType,f,movePr);
    var handBallY=bo.dy-bo.z+4;   // 画面上のボール上部あたり
    if(p.moveType==='cross'){
      // 両手が体の前を低く横切る（先行する手＝ボール、もう一方は追いかける）
      limb(-13,shoulderY+2,bo.dx*0.55-6,shoulderY+16,bo.dx,handBallY,7.5,skin);
      limb(13,shoulderY+2,bo.dx*0.55-f*14,shoulderY+12,bo.dx-f*20,handBallY-6,7.5,skin);
      handDot(bo.dx,handBallY,skin); handDot(bo.dx-f*20,handBallY-6,skin);
    }else if(p.moveType==='legs'){
      // 片手は股下のボールへ伸ばし、もう片手は後ろで受ける形
      limb(13*f,shoulderY+2,10*f,shoulderY+18,bo.dx,hipY+16,7.5,skin);
      limb(-13*f,shoulderY+2,-26*f,shoulderY+8,-30*f,shoulderY+22,7.5,skin);
      handDot(bo.dx,hipY+16,skin); handDot(-30*f,shoulderY+22,skin);
    }else if(p.moveType==='behind'){
      // 両腕を背中側へ回し、肘を外へ張る
      limb(-13,shoulderY+2,-32,shoulderY+10,bo.dx-4,handBallY,7.5,skin);
      limb(13,shoulderY+2,32,shoulderY+10,bo.dx+6,handBallY+10,7.5,skin);
      handDot(bo.dx-4,handBallY,skin); handDot(bo.dx+6,handBallY+10,skin);
    }else{   // spin: ボールを抱えるように両腕を体へ寄せる
      limb(-13,shoulderY+2,bo.dx*0.5-8,shoulderY+16,bo.dx,handBallY,7.5,skin);
      limb(13,shoulderY+2,-bo.dx*0.4+8,shoulderY+14,-bo.dx*0.65,handBallY+8,7.5,skin);
      handDot(bo.dx,handBallY,skin); handDot(-bo.dx*0.65,handBallY+8,skin);
    }
  }else{ // dribble
    var bounce=Math.abs(Math.sin(dribblePhase));
    var handY=hipY+16-bounce*16;
    limb(13*f,shoulderY+2,22*f,shoulderY+16,24*f,handY,7.5,skin);
    handDot(24*f,handY,skin);
    limb(-13*f,shoulderY+2,-22*f,shoulderY+12,-26*f,shoulderY+26,7.5,skin);
    handDot(-26*f,shoulderY+26,skin);
  }
  // head
  drawHead(p,shoulderY-17,f,false);
  ctx.restore();
  if(opts&&opts.noLabel) return;
  // label
  ctx.font='800 11px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='rgba(10,15,30,0.55)';
  var tw=labelWidth(label);
  roundRect(p.x-tw/2,p.y-z-bob-78,tw,17,8); ctx.fill();
  ctx.fillStyle='#fff'; ctx.textBaseline='middle';
  ctx.fillText(label,p.x,p.y-z-bob-69);
  // windup warning
  if(opts&&opts.warn){
    ctx.font='900 30px system-ui,sans-serif';
    ctx.fillStyle='#ffb020';
    ctx.strokeStyle='rgba(0,0,0,0.4)'; ctx.lineWidth=4;
    var wy=p.y-104+Math.sin(performance.now()/70)*3;
    ctx.strokeText('!',p.x,wy); ctx.fillText('!',p.x,wy);
  }
}
/* コート外の余白は暗めの木目床で埋める。コート自体は420x600の
   縦横比のまま描くので、選手やボールが縦長に歪まない（v1.7）。 */
/* 静的コート（床・ライン・ボード）のプリレンダー。
   木目130本の描画が毎フレームの描画時間の大半を占めていたため、
   一度だけ別キャンバスに描いて毎フレーム貼るだけにする（v4.1）。
   見た目は従来と同一。拡大率・DPRが変わったら作り直す。 */
var courtLayer=null, courtLayerKey='';
/* 旧キャンバスのバッキングストアを明示的に解放する（v4.4） */
function releaseCourtLayer(){
  if(courtLayer){ courtLayer.width=0; courtLayer.height=0; }
  courtLayer=null; courtLayerKey='';
}
function staticCourtLayer(){
  var key=Math.round(view.s*view.dpr*1000);
  if(courtLayer&&courtLayerKey===key) return courtLayer;
  var c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(W*view.s*view.dpr));
  c.height=Math.max(1,Math.round(H*view.s*view.dpr));
  var mainCtx=ctx;
  ctx=c.getContext('2d');
  ctx.setTransform(view.s*view.dpr,0,0,view.s*view.dpr,0,0);
  drawCourt(); drawHoopBack();
  ctx=mainCtx;
  courtLayer=c; courtLayerKey=key;
  return c;
}
/* 背景＋静的コートを描き、動くもの用の座標系（コート論理座標）まで整える */
function beginScene(){
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  drawFloorBackdrop();
  var shx=0, shy=0;
  if(G.shake>0){ shx=(Math.random()-0.5)*G.shake; shy=(Math.random()-0.5)*G.shake; }
  ctx.drawImage(staticCourtLayer(),
    view.ox+shx*view.s, view.oy+shy*view.s, W*view.s, H*view.s);
  ctx.translate(view.ox,view.oy); ctx.scale(view.s,view.s);
  if(G.shake>0) ctx.translate(shx,shy);
}
/* コート外の床は、静的コート画像で隠れない縁の帯だけ描く（v4.2）。
   以前は画面全体を板目で塗ってからコートを貼っていたため、
   毎フレーム画面2枚分（板目＋暗転）の塗りつぶしが無駄になっていた。
   帯の幅は画面振動（最大8論理px）でコートがずれたときに
   露出する分まで含める。見た目は従来と同一。 */
function drawFloorBackdrop(){
  // 振動していないときはコート画像がほぼ全面を覆うので、
  // 端の髪の毛ほどの隙間だけ単色で埋める
  if(G.shake<=0){
    ctx.fillStyle='#7c5228';
    if(view.ox>0.5){ ctx.fillRect(0,0,view.ox,view.h);
      ctx.fillRect(view.ox+W*view.s,0,view.w-view.ox-W*view.s,view.h); }
    if(view.oy>0.5){ ctx.fillRect(0,0,view.w,view.oy);
      ctx.fillRect(0,view.oy+H*view.s,view.w,view.h-view.oy-H*view.s); }
    return;
  }
  var band=Math.ceil(9*view.s)+2;
  var ix=view.ox+band, iy=view.oy+band;
  var iw=Math.max(0,W*view.s-band*2), ih=Math.max(0,H*view.s-band*2);
  backdropStrip(0,0,view.w,iy);                 // 上
  backdropStrip(0,iy+ih,view.w,view.h-iy-ih);   // 下
  backdropStrip(0,iy,ix,ih);                    // 左
  backdropStrip(ix+iw,iy,view.w-ix-iw,ih);      // 右
}
function backdropStrip(rx,ry,rw,rh){
  if(rw<=0||rh<=0) return;
  var plankW=47*view.s;
  // 拡大率が異常な値でも無限ループにしない（v4.4）
  if(!isFinite(plankW)||plankW<1) return;
  var i0=Math.floor((rx-view.ox)/plankW);
  for(var i=i0,n=0;n<64;i++,n++){
    var x=view.ox+i*plankW;
    if(x>=rx+rw) break;
    var fx=Math.max(x,rx), fw=Math.min(x+plankW+1,rx+rw)-fx;
    if(fw<=0) continue;
    ctx.fillStyle=((i%2)+2)%2?'#9a6836':'#a3733e';
    ctx.fillRect(fx,ry,fw,rh);
    if(x>=rx&&x<rx+rw){
      ctx.fillStyle='rgba(90,54,22,0.4)';
      ctx.fillRect(x,ry,Math.min(1.5,rx+rw-x),rh);
    }
  }
  ctx.fillStyle='rgba(10,16,34,0.18)';
  ctx.fillRect(rx,ry,rw,rh);
}
/* 毎フレームの描画でオブジェクトを作らないための再利用置き場（v4.2） */
var drawOpts={warn:false,hasBall:false,ring:null,noLabel:false};
var labelWidthCache={};
function labelWidth(label){
  var w=labelWidthCache[label];
  if(w===undefined){
    if(Object.keys(labelWidthCache).length>64) labelWidthCache={};
    w=labelWidthCache[label]=ctx.measureText(label).width+14;
  }
  return w;
}
function drawOne(p,ballBehind){
  if(ballBehind&&off()===p&&ball.state==='dribble') drawBall(ball.x,ball.y,ball.z,1);
  drawOpts.warn=p===cpu&&G.cpuWindup>0;
  drawOpts.hasBall=undefined; drawOpts.ring=null; drawOpts.noLabel=false;
  drawPlayer(p,p===you?t('you'):t('cpu'),drawOpts);
  if(ballBehind&&off()===p&&ball.state==='held') drawBall(ball.x,ball.y,ball.z,1);
}
function draw(){
  beginScene();
  // order by y（2人だけなので配列・ソートなしで描く順を決める）
  var ballBehind=(ball.state==='dribble'||ball.state==='held');
  var first=you.y<=cpu.y?you:cpu, second=first===you?cpu:you;
  drawOne(first,ballBehind); drawOne(second,ballBehind);
  if(!ballBehind) drawBall(ball.x,ball.y,ball.z,1);
  drawHoopFront();
  drawParticlesAndJoy();
  drawBigText(G.big,G.bigT,true);
  if(G.paused&&G.started) drawPaused();
}
/* パーティクルとコート上のジョイスティック表示（1人プレイ／対戦共通） */
function drawParticlesAndJoy(){
  for(var pi=0;pi<particles.length;pi++){
    var pt=particles[pi];
    ctx.globalAlpha=1-pt.t/pt.life;
    ctx.fillStyle=pt.c;
    ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha=1;
  if(joy){
    ctx.strokeStyle='rgba(255,255,255,0.55)'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.arc(joy.ox,joy.oy,42,0,Math.PI*2); ctx.stroke();
    var dx=joy.x-joy.ox, dy=joy.y-joy.oy, d=Math.sqrt(dx*dx+dy*dy);
    var cx=joy.ox+(d>42?dx/d*42:dx), cy=joy.oy+(d>42?dy/d*42:dy);
    ctx.fillStyle='rgba(255,176,32,0.85)';
    ctx.beginPath(); ctx.arc(cx,cy,19,0,Math.PI*2); ctx.fill();
  }
}
/* 大きなイベント文字。scale=true の1人プレイだけ少し拡大しながら出す */
function drawBigText(text,t,scale){
  if(t<=0) return;
  ctx.save(); ctx.translate(210,252);
  if(scale){ var sc=1+(1-clamp(t,0,1))*0.06; ctx.scale(sc,sc); }
  ctx.globalAlpha=clamp(t/0.5,0,1);
  ctx.font='900 '+(text.length>10?38:46)+'px system-ui,sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.lineWidth=9; ctx.strokeStyle='rgba(10,15,30,0.75)';
  ctx.strokeText(text,0,0);
  ctx.fillStyle='#ffb020'; ctx.fillText(text,0,0);
  ctx.restore();
  ctx.globalAlpha=1;
}
function drawPaused(){
  ctx.fillStyle='rgba(8,12,24,0.55)'; ctx.fillRect(0,0,W,H);
  ctx.font='900 34px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillStyle='#fff'; ctx.fillText(t('paused'),210,300);
}


/* ---------- バナー広告の表示判定 ----------
   開始画面（overlay）と試合終了画面（over）の下部にだけ出す。
   ゲーム画面には出さない。表示可否は Android 側の AndroidAd ブリッジへ
   通知し、変わったときだけ送る。ブリッジが無い環境（ブラウザ等）では
   何もしない。 */
var adVisible=null, adSent=null, adTimer=0;
var adOverlayEl=document.getElementById('overlay');
var adOverEl=document.getElementById('over');
/* ブリッジ通知はフレーム処理の外へずらし、短時間の切り替えは
   最後の状態だけ送る（v4.4）。試合終了時はBGM停止・パーティクル・
   広告表示に伴う画面リサイズが重なるため、ネイティブ側の
   レイアウト変更を更新処理の中で起こさない。 */
function adRefresh(){
  var show=!adOverlayEl.hidden || !adOverEl.hidden;
  adVisible=show;
  if(show===adSent) return;
  clearTimeout(adTimer);
  adTimer=setTimeout(function(){
    adTimer=0;
    if(adVisible===adSent) return;
    adSent=adVisible;
    try{
      if(window.AndroidAd && AndroidAd.setBannerVisible)
        AndroidAd.setBannerVisible(adSent);
    }catch(e){ /* 広告で試合を止めない */ }
  },120);
}
window.__ad={ refresh:adRefresh, visible:function(){ return adVisible; } };

/* ---------- HUD ---------- */
var el={scoreYou:document.getElementById('scoreYou'),scoreCpu:document.getElementById('scoreCpu'),roleYou:document.getElementById('roleYou'),roleCpu:document.getElementById('roleCpu'),teamYou:document.getElementById('cardYou'),teamCpu:document.getElementById('cardCpu'),clock:document.getElementById('clock'),mainLabel:document.getElementById('mainLabel'),mainNote:document.getElementById('mainNote'),subLabel:document.getElementById('subLabel'),subNote:document.getElementById('subNote'),btnMain:document.getElementById('btnShoot'),btnSub:document.getElementById('btnFake')};
var hudCache='';
var moveBtns=document.querySelectorAll('#moves button');
/* 時計とボタン表示は毎サブステップ呼ばれるため、表示が変わる
   ときだけDOMと文字列生成に触る（v4.2。以前は毎回 classList と
   ボタン文言の文字列生成が走っていた）。 */
var clockShown=-1, clockLowShown=null;
function syncClockDisplay(c,low){
  if(c!==clockShown){ clockShown=c; el.clock.textContent=c; }
  if(low!==clockLowShown){ clockLowShown=low; el.clock.classList.toggle('low',low); }
}
function syncClock(){
  var c=Math.ceil(Math.max(0,G.clock));
  syncClockDisplay(c,c<=4&&G.mode==='play');
  refreshButtons();
}
function syncHUD(){
  document.getElementById('nameYou').textContent=myDisplayName();
  el.scoreYou.textContent=G.score.you;
  el.scoreCpu.textContent=G.score.cpu;
  el.roleYou.textContent=t(G.poss==='you'?'offense':'defense');
  el.roleCpu.textContent=t(G.poss==='cpu'?'offense':'defense');
  el.teamYou.classList.toggle('offense',G.poss==='you');
  el.teamCpu.classList.toggle('offense',G.poss==='cpu');
  syncClock();
  refreshButtons(true);
  bgmRefresh();
  adRefresh();
}
function setActionButtons(main,note,cls,sub,subNote,moveReady,dis,subDis,key,force){
  if(!force&&key===hudCache) return;
  hudCache=key;
  el.mainLabel.textContent=main; el.mainNote.textContent=note;
  el.btnMain.className=cls;
  el.subLabel.textContent=sub; el.subNote.textContent=subNote;
  el.btnMain.disabled=dis; el.btnSub.disabled=subDis;
  moveBtns.forEach(function(b){ b.disabled=!moveReady; });
}
var btnSig='';
function refreshButtons(force){
  var dunk=G.poss==='you'&&isDunkRange(you)&&dist(you,cpu)>34;
  var moveReady=G.started&&G.mode==='play'&&G.poss==='you'&&you.moveCool<=0&&you.fallen<=0;
  var dis=!G.started||G.mode==='menu'||G.mode==='over';
  var subDis=dis||G.mode!=='play';
  // 表示を決める値だけの署名。同じなら文字列生成もDOM更新もしない
  var sig=LANG+'|'+GOAL+'|'+G.poss+'|'+dunk+'|'+
    (G.poss==='you'?shotPoints(you):0)+'|'+moveReady+'|'+dis+'|'+subDis;
  if(!force&&sig===btnSig) return;
  btnSig=sig;
  var main,note,cls,sub,subNote;
  if(G.poss==='you'){
    main=t(dunk?'dunkBtn':'shoot');
    note=dunk?t('dunkNote',{n:dunkPoints()}):shotNote(you);
    cls=dunk?'primary dunk':'primary';
    sub=t('fake'); subNote=t('fakeNote');
  }else{
    main=t('block'); note=t('blockNote'); cls='primary block';
    sub=t('steal'); subNote=t('stealNote');
  }
  setActionButtons(main,note,cls,sub,subNote,moveReady,dis,subDis,
    main+note+sub+(G.mode==='play')+moveReady+dis+subDis,force);
}

/* 静的文言を現在の言語で描き直す（切替時・起動時） */
function setText(id,key,vars){
  var e=document.getElementById(id); if(e) e.textContent=t(key,vars);
}
function applyLang(){
  document.documentElement.lang=LANG;
  document.title=t('title');
  document.querySelectorAll('.app-title').forEach(function(e){ e.textContent=t('title'); });
  setText('subTitle','subtitle');
  var how=document.getElementById('howIntro'); if(how) how.innerHTML=t('howIntro');
  setText('btnStart','start'); setText('btnSettings','settingsBtn');
  setText('settingsTitle','settingsTitle');
  setText('diffLabel','diffLabel'); setText('goalLabel','goalLabel');
  setText('versusLabel','versusLabel'); setText('charEntryHint','charTapHint');
  setText('btnMenuOver','menuBtn'); setText('btnSettingsClose','close');
  setText('roomCodeBigLabel','roomCodeBigLabel');
  setText('btnCopyCode','copyCode'); setText('btnShareCode','shareCode');
  syncLobbySteps(); syncSoundUI();
  setText('btnBt','btEntry'); setText('btnOnline','onlineEntry');
  setText('btnExit','exitApp'); setText('btnExitOver','exitApp');
  setText('verText','version',{v:APP_VERSION});
  setText('appInfoTitle','appInfo'); setText('infoVersionLabel','versionLabel');
  var sv=document.getElementById('settingsVersion'); if(sv) sv.textContent=APP_VERSION;
  setText('infoHelpLabel','helpBtn'); setText('infoUpdateLabel','checkUpdate');
  setText('infoNote','infoNote');
  setText('charSub','charSub'); setText('charNote','charNote');
  setText('btnCharClose','charClose'); setText('btnCharBack','charBack');
  var pv=document.getElementById('btnCharPrev'), nx=document.getElementById('btnCharNext');
  if(pv) pv.setAttribute('aria-label',t('charPrev'));
  if(nx) nx.setAttribute('aria-label',t('charNext')); setText('charAgain','charAgain');
  setText('btnAgain','again');
  setText('helpTitle','helpTitle'); setText('langTitle','langTitle');
  var helpList=document.getElementById('helpList');
  if(helpList) helpList.innerHTML=STRINGS[LANG].helpItems.map(function(x){
    return '<li>'+x+'</li>'; }).join('');
  setText('infoFeedbackLabel','feedback'); setText('infoPrivacyLabel','privacy');
  setText('btnPrivacyOptions','privacyOptions'); refreshPrivacyOptionsBtn();
  setText('btnHelpClose','close');
  setText('lobbyNameLabel','nameLabel');
  var nameInp=document.getElementById('lobbyPlayerName');
  if(nameInp) nameInp.placeholder=t('namePlaceholder');
  syncNameUI();
  if(!MP.active) setText('nameCpu','cpu');
  document.querySelector('.controller-title').textContent=t('controller');
  document.querySelector('.joylabel').textContent=t('joyLabel');
  document.querySelector('.controller-subtitle').textContent=t('dribbleTitle');
  document.querySelectorAll('#moves button').forEach(function(b){
    var mv=b.getAttribute('data-move');
    b.querySelector('.bl').textContent=t('moveBtn_'+mv);
    b.querySelector('small').textContent=t('moveNote_'+mv);
  });
  setText('btnReset','reset');
  syncSoundUI();
  var pauseBtn=document.getElementById('btnPause');
  if(pauseBtn) pauseBtn.textContent=MP.active&&MP.role!=='host'
    ? t('quit') : t((MP.active?MP.paused:G.paused)?'resume':'pause');
  document.querySelectorAll('.diff button').forEach(function(b){
    b.textContent=t('diff_'+b.getAttribute('data-diff'));
  });
  document.querySelectorAll('.goal button').forEach(function(b){
    b.textContent=t('goalBtn',{n:b.getAttribute('data-goal')});
  });
  document.querySelectorAll('.lang button').forEach(function(b){
    var sel=b.getAttribute('data-lang')===langPref;
    b.setAttribute('aria-pressed',sel?'true':'false');
    b.classList.toggle('sel',sel);
  });
  document.querySelectorAll('.char-card').forEach(function(b,i){
    var c=CHARACTERS[i]; if(!c) return;
    var label=b.querySelector('.char-name-label');
    if(label) label.textContent=charName(c);
    b.setAttribute('aria-label',t('charAria',{name:charName(c),num:c.num}));
  });
  setText('lobbyTitle',lobbyOnline?'onlineTitle':'btTitle');
  setText('btnBtHost','btHost'); setText('btnBtJoin','btJoin');
  setText('btnOnlineHost','onlineHost'); setText('btnOnlineJoin','onlineJoin');
  setText('roomCodeLabel','roomCodeLabel');
  setText('btPlayersHead','playersHead'); setText('btnBtClose','btClose');
  syncGoalUI(); syncCharUI();
  if(MP.active){ mpSyncHUD(); btRenderPlayers(); }
  else syncHUD();
}
function setLangPref(pref){
  if(pref!=='ja'&&pref!=='en'&&pref!=='auto') return;
  langPref=pref;
  try{ localStorage.setItem(LANG_KEY,pref); }catch(e){ /* ignore */ }
  LANG=resolveLang();
  applyLang();
}

/* ---------- controls / menu ---------- */
function bindChoiceGroup(selector,onPick){
  document.querySelectorAll(selector+' button').forEach(function(b){
    b.addEventListener('click',function(){
      onPick(b);
      document.querySelectorAll(selector+' button').forEach(function(x){
        x.setAttribute('aria-pressed',x===b?'true':'false');
        x.classList.toggle('sel',x===b);
      });
    });
  });
}

/* ---------- キャラクター選択画面（v3.0） ---------- */
function drawCharFigure(canvas,charId,scale,tx,ty){
  var keep=ctx;
  ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.translate(tx,ty); ctx.scale(scale,scale);
  var p=mkPlayer(charId);
  p.x=0; p.y=0; p.pose='dribble'; p.face=1;
  drawPlayer(p,'',{hasBall:false,noLabel:true});
  var keepSpin=ball.spin; ball.spin=0;   // プレビューは正面の継ぎ目で見せる
  drawBall(35,24,0,1);
  ball.spin=keepSpin;
  ctx.restore();
  ctx=keep;
}
function syncCharUI(){
  var c=charById(myCharId);
  var nameEl=document.getElementById('charEntryText');
  if(nameEl) nameEl.textContent=t('charEntry',{name:charNameNum(c)});
  var selEl=document.getElementById('charSelName');
  if(selEl) selEl.textContent=charNameNum(c);
  var prev=document.getElementById('charPreview');
  if(prev) drawCharFigure(prev,myCharId,3.1,196,262);
  var menuPrev=document.getElementById('menuCharPreview');
  if(menuPrev) drawCharFigure(menuPrev,myCharId,1.45,52,112);
  document.querySelectorAll('#charDots button').forEach(function(d){
    var sel=d.getAttribute('data-char')===myCharId;
    d.classList.toggle('sel',sel);
    d.setAttribute('aria-pressed',sel?'true':'false');
  });
  document.querySelectorAll('.char-card').forEach(function(b){
    var sel=b.getAttribute('data-char')===myCharId;
    b.classList.toggle('sel',sel);
    b.setAttribute('aria-pressed',sel?'true':'false');
  });
}
(function buildCharCards(){
  var box=document.getElementById('charCards');
  if(!box) return;
  CHARACTERS.forEach(function(c){
    var b=document.createElement('button');
    b.type='button'; b.className='char-card';
    b.setAttribute('data-char',c.id);
    b.setAttribute('aria-label',t('charAria',{name:charName(c),num:c.num}));
    var cv2=document.createElement('canvas');
    cv2.width=120; cv2.height=150;
    var label=document.createElement('span');
    label.className='char-name-label';
    label.textContent=charName(c);
    var check=document.createElement('span');
    check.className='char-check'; check.textContent='✓';
    b.appendChild(cv2); b.appendChild(label); b.appendChild(check);
    b.addEventListener('click',function(){ audio(); setMyCharacter(c.id); });
    box.appendChild(b);
    drawCharFigure(cv2,c.id,1.12,50,88);
  });
  var dots=document.getElementById('charDots');
  if(dots) CHARACTERS.forEach(function(c){
    var d=document.createElement('button');
    d.type='button'; d.setAttribute('data-char',c.id);
    d.setAttribute('aria-label',t('charAria',{name:charName(c),num:c.num}));
    d.addEventListener('click',function(){ audio(); setMyCharacter(c.id); });
    dots.appendChild(d);
  });
  var charOpenId=myCharId;
  function stepChar(dir){
    var i=CHARACTERS.findIndex(function(c){ return c.id===myCharId; });
    var n=CHARACTERS[(i+dir+CHARACTERS.length)%CHARACTERS.length];
    audio(); setMyCharacter(n.id);
  }
  document.getElementById('btnCharPrev').addEventListener('click',function(){ stepChar(-1); });
  document.getElementById('btnCharNext').addEventListener('click',function(){ stepChar(1); });
  document.getElementById('btnChar').addEventListener('click',function(){
    audio(); charOpenId=myCharId; syncCharUI();
    document.getElementById('charSelect').hidden=false;
  });
  document.getElementById('btnCharClose').addEventListener('click',function(){
    document.getElementById('charSelect').hidden=true;
  });
  document.getElementById('btnCharBack').addEventListener('click',function(){
    if(myCharId!==charOpenId) setMyCharacter(charOpenId);
    document.getElementById('charSelect').hidden=true;
  });
  syncCharUI();
})();

bindChoiceGroup('.diff',function(b){ diffKey=b.getAttribute('data-diff'); });
bindChoiceGroup('.goal',function(b){ setGoalSetting(b.getAttribute('data-goal')); });
bindChoiceGroup('.lang',function(b){ setLangPref(b.getAttribute('data-lang')); });
function startMatch(){
  audio();
  if(MP.active){ mpRestartRequest(); return; }
  GOAL=goalSetting; syncGoalUI();
  applyCharacter(you,myCharId); pickCpuCharacter();
  G=newGame(); G.started=true;
  particles=[];
  document.getElementById('overlay').hidden=true;
  document.getElementById('over').hidden=true;
  adRefresh();
  document.getElementById('btnPause').textContent=t('pause');
  startPossession('you',t('matchStart'));
  SFX.whistle();
}
document.getElementById('btnStart').addEventListener('click',startMatch);
document.getElementById('btnAgain').addEventListener('click',startMatch);
document.getElementById('btnReset').addEventListener('click',function(){
  if(MP.active){ mpRestartRequest(); return; }
  if(G.started) startMatch();
});
document.getElementById('btnPause').addEventListener('click',function(){
  if(MP.active){ mpPauseRequest(this); return; }
  if(!G.started) return;
  G.paused=!G.paused;
  this.textContent=t(G.paused?'resume':'pause');
  bgmRefresh();
});
function syncSoundUI(){
  ['btnSound','btnSoundSetting'].forEach(function(id){
    var b=document.getElementById(id); if(!b) return;
    b.textContent=t(soundOn?'soundOn':'soundOff');
    b.setAttribute('aria-pressed',soundOn?'true':'false');
  });
}
function toggleSound(){
  soundOn=!soundOn;
  syncSoundUI();
  if(soundOn) audio();
  bgmRefresh();
}
document.getElementById('btnSound').addEventListener('click',toggleSound);

/* ---------- main loop ---------- */
resetPositions();
resize();
syncGoalUI();
syncHUD();
var last=performance.now();
var frameErrors=0;
function frame(now){
  /* 次のフレームを先に予約する。どこかで例外が出ても
     描画ループ自体は止まらず、固まったままにならない。 */
  requestAnimationFrame(frame);
  var dt=Math.min((now-last)/1000,0.05); last=now;
  if(!isFinite(dt)||dt<0) dt=0;
  try{
    // シミュレーションは最大1/120秒刻みに分ける。フレーム間隔の
    // ばらつき（90Hz/120Hz端末や一瞬のフレーム落ち）で動きの
    // 刻みが変わってカクついて見えるのを防ぐ（v4.1）。
    var steps=Math.max(1,Math.ceil(dt*120)), h=dt/steps;
    for(var si=0;si<steps;si++){
      if(MP.active) mpUpdate(h); else update(h);
    }
    if(MP.active) mpDraw(); else draw();
    frameErrors=0;
  }catch(e){
    frameErrors++;
    // 入力は消さない（例外が続くと指を置いたまま操作が死んでしまうため）
    if(frameErrors===1&&window.console) console.error(e);
  }
}
requestAnimationFrame(frame);
// keep canvas fitted when layout settles
setTimeout(resize,60); setTimeout(resize,350);

/* ---------- Android版の追加: 遊び方・設定 / フィードバック ---------- */
/* 遊び方は設定の「アプリ情報」から開き、閉じたら設定に戻る */
document.getElementById('btnHelp').addEventListener('click',function(){
  document.getElementById('settings').hidden=true;
  document.getElementById('help').hidden=false;
});
document.getElementById('btnHelpClose').addEventListener('click',function(){
  document.getElementById('help').hidden=true;
  document.getElementById('settings').hidden=false;
});
document.getElementById('btnSettings').addEventListener('click',function(){
  syncSoundUI(); refreshPrivacyOptionsBtn();
  document.getElementById('settings').hidden=false;
});
document.getElementById('btnSettingsClose').addEventListener('click',function(){
  document.getElementById('settings').hidden=true;
});
document.getElementById('btnSoundSetting').addEventListener('click',toggleSound);
/* プレイヤー名: 対戦ロビー先頭の欄で、入力のたびに保存
   （最大10文字、未入力ならキャラ名） */
(function(){
  var inp=document.getElementById('lobbyPlayerName'); if(!inp) return;
  inp.addEventListener('input',function(e){ setPlayerName(e.target.value); });
  inp.addEventListener('change',function(e){
    e.target.value=playerName;   // 前後の空白や使えない文字を落とした形に戻す
  });
})();
/* 試合終了画面からメニューへ: 対戦中は退出、1人プレイは開始画面へ戻す */
document.getElementById('btnMenuOver').addEventListener('click',function(){
  if(MP.active){ mpLeave(t('leftMatch')); return; }
  document.getElementById('over').hidden=true;
  document.getElementById('overlay').hidden=false;
  G=newGame(); resetPositions(); syncHUD(); adRefresh();
});
function openExternal(url){
  if(window.AndroidLink && AndroidLink.open) AndroidLink.open(url);
  else window.open(url,'_blank');
}
/* 終了ボタン（開始画面・試合終了画面で共通）: 確認してから
   Android側の finishAndRemoveTask() を呼ぶ。キャンセルでは戻るだけ。 */
function confirmExitApp(){
  if(!window.confirm(t('exitConfirm'))) return;
  if(window.AndroidApp && AndroidApp.exitApp) AndroidApp.exitApp();
  else window.close();
}
document.getElementById('btnExit').addEventListener('click',confirmExitApp);
document.getElementById('btnExitOver').addEventListener('click',confirmExitApp);
const FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdjpb5M2tBvlSvaW4_9JNNCQXbIRAhSEvvzs9u5tfqqeKmGqQ/viewform';
document.getElementById('btnFeedback').addEventListener('click',function(){
  openExternal(FEEDBACK_URL);
});
const PRIVACY_URL = 'https://k3286.github.io/the-basketball/privacy-policy.html';
const PRIVACY_URL_EN = 'https://k3286.github.io/the-basketball/privacy-policy-en.html';
document.getElementById('btnPrivacy').addEventListener('click',function(){
  openExternal(LANG==='en' ? PRIVACY_URL_EN : PRIVACY_URL);
});
/* 広告のプライバシー設定（UMP）: 同意の変更入口が必要な地域のときだけ
   ボタンを出す。判定とフォーム表示は Android 側（AndroidAd ブリッジ）。
   ブリッジが無い環境（ブラウザ等）ではボタンを出さない。 */
function refreshPrivacyOptionsBtn(){
  var btn=document.getElementById('btnPrivacyOptions');
  if(!btn) return;
  var show=false;
  try{ show=!!(window.AndroidAd && AndroidAd.privacyOptionsRequired &&
    AndroidAd.privacyOptionsRequired()); }catch(e){ show=false; }
  btn.hidden=!show;
}
document.getElementById('btnPrivacyOptions').addEventListener('click',function(){
  if(window.AndroidAd && AndroidAd.showPrivacyOptions) AndroidAd.showPrivacyOptions();
});
window.__privacyOptions = { refresh: refreshPrivacyOptionsBtn };
applyLang();

/* ---------- 更新のお知らせ ----------
   公開中のバージョン情報ファイル（GitHub Pages の docs/version.json）を取得し、
   自分より新しい版があればバナーを出す。取得できないときは静かに何もしない。
   version.json は Play で公開されてから上げる運用（先に上げない）。 */
const UPDATE_INFO_URL = 'https://k3286.github.io/the-basketball/version.json';
const UPDATE_DISMISS_KEY = 'the-basketball-update-dismissed';

/* manual=true のときは設定「アプリ情報」の「更新を確認する」からで、
   結果（最新／新しい版／確認できない）をその場に必ず表示する。
   起動時の自動確認は従来どおり、新しい版があるときだけ知らせる */
function checkForUpdate(manual) {
  var btn=document.getElementById('btnCheckUpdate');
  function status(msg){
    var st=document.getElementById('updateCheckStatus');
    if(st && manual) st.textContent=msg;
  }
  function finish(){ if(btn) btn.disabled=false; }
  if(manual){
    if(btn && btn.disabled) return Promise.resolve();
    if(btn) btn.disabled=true;
    status(t('checkingUpdate'));
  }
  if (!window.fetch) { status(t('updateCheckFail')); finish(); return Promise.resolve(); }
  return fetch(UPDATE_INFO_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(info => {
      finish();
      if (!info || typeof info.versionCode !== 'number') {
        status(t('updateCheckFail'));
        return;
      }
      if (info.versionCode <= APP_VERSION_CODE) {
        status(t('updateLatest',{v:APP_VERSION}));
        return;
      }
      status(t('updateAvailableStatus',{v:info.versionName || ''}));
      if(!manual){
        let dismissed = 0;
        try { dismissed = parseInt(localStorage.getItem(UPDATE_DISMISS_KEY) || '0', 10) || 0; } catch (e) { /* ignore */ }
        if (dismissed >= info.versionCode) return;
      }
      showUpdateBanner(info);
    })
    .catch(() => { finish(); status(t('updateCheckFailNet')); });
}
document.getElementById('btnCheckUpdate').addEventListener('click',function(){
  checkForUpdate(true);
});
function showUpdateBanner(info) {
  if (document.getElementById('updateBanner')) return;
  const bar = document.createElement('div');
  bar.id = 'updateBanner';
  bar.className = 'update-banner';
  const msg = document.createElement('span');
  msg.className = 'update-banner-msg';
  msg.textContent = t('updateMsg',{v:info.versionName || ''});
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'update-banner-btn';
  btn.textContent = t('updateBtn');
  btn.addEventListener('click', () => {
    if (window.AndroidUpdate && AndroidUpdate.openStorePage) AndroidUpdate.openStorePage();
    else openExternal('https://play.google.com/store/apps/details?id=jp.k3286.thebasketball');
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'update-banner-close';
  close.setAttribute('aria-label', t('close'));
  close.textContent = '×';
  close.addEventListener('click', () => {
    try { localStorage.setItem(UPDATE_DISMISS_KEY, String(info.versionCode)); } catch (e) { /* ignore */ }
    bar.remove();
  });
  bar.appendChild(msg);
  bar.appendChild(btn);
  bar.appendChild(close);
  if (document.body) document.body.insertBefore(bar, document.body.firstChild);
}
window.__update = { checkForUpdate, showUpdateBanner, UPDATE_INFO_URL, UPDATE_DISMISS_KEY };
window.addEventListener('load', () => { setTimeout(checkForUpdate, 1500); });

/* レンダーテスト用フック（座標はコート百分率で受け渡し） */
window.__theBasketball = {
  state: () => ({
    mode: G.paused ? 'pause' : G.mode, possession: G.poss, score: { ...G.score },
    clock: Math.round(G.clock), diff: diffKey, goal: GOAL, goalSetting: goalSetting,
    myChar: myCharId, youChar: you.charId, cpuChar: cpu.charId,
    you: { x: Math.round(you.x / W * 100), y: Math.round(you.y / H * 100),
           arms: you.pose === 'defense' ? 1 : 0.3 },
    cpu: { x: Math.round(cpu.x / W * 100), y: Math.round(cpu.y / H * 100),
           arms: cpu.pose === 'defense' ? 1 : 0.3 },
    ballState: ball.state === 'dribble' ? 'held' : ball.state,
    version: APP_VERSION, versionCode: APP_VERSION_CODE, lang: LANG, langPref: langPref,
    lastMove: lastMove === 'cross' ? 'crossover' : lastMove,
    cpuFallen: cpu.fallen > 0, youFallen: you.fallen > 0,
    ankleBreaks: G.stats.ankle, moving: you.moveT > 0,
    court: { x: Math.round(view.ox), y: Math.round(view.oy),
             w: Math.round(W * view.s), h: Math.round(H * view.s),
             stageW: Math.round(view.w), stageH: Math.round(view.h),
             dpr: view.dpr, canvasW: cv.width, canvasH: cv.height,
             cssW: cv.clientWidth, cssH: cv.clientHeight },
  }),
  setPlayer: (x, y) => { you.x = x / 100 * W; you.y = y / 100 * H; },
  setCpu: (x, y) => { cpu.x = x / 100 * W; cpu.y = y / 100 * H; },
  setScore: (y, c) => { G.score = { you: y, cpu: c }; syncHUD(); },
  setGoal: v => setGoalSetting(v),
  setCharacter: id => setMyCharacter(id),
  ballSeams: spin => ballSeamMeridians(spin).map(m => Math.round(m.bulge * 100) / 100),
  characters: () => CHARACTERS.map(c => ({id:c.id,name:charName(c),num:c.num})),
  scoring: () => ({ rule: scoreRule(),
    near: shotPoints({x:RIM.x,y:RIM.y+100}),
    far: shotPoints({x:RIM.x,y:RIM.y+300}),
    dunk: dunkPoints(),
    noteNear: shotNote({x:RIM.x,y:RIM.y+100}),
    noteFar: shotNote({x:RIM.x,y:RIM.y+300}) }),
  checkWin: () => checkWin(),
  dribble: type => doDribbleMove(true, moveKey(type)),
  movePose: (type, pr) => { const t = moveKey(type);
    const b = dribbleBallOffset(t, 1, pr);
    return { type: t, ballDx: Math.round(b.dx), ballDy: b.dy, ballZ: Math.round(b.z),
             crouch: Math.round(Math.sin(pr*Math.PI) *
               (t==='legs'?8:(t==='cross'?5:(t==='behind'?3:4)))) }; },
  resetCooldowns: () => { you.moveCool = 0; you.chain = 0; you.chainT = 0;
                          cpu.fallen = 0; cpu.pose = 'defense'; },
};

/* ---------- Bluetooth対戦（v1.8） ----------
   近くの端末2〜3台で、オフェンス1人対ディフェンス最大2人。
   ホスト（部屋を作った端末）が試合を管理し、ゲストは操作を送って
   試合の状態を受け取る。通信は Android 側の AndroidBt ブリッジ
   （Bluetooth RFCOMM）経由で、1行1JSONのメッセージをやり取りする。
   交代ルール: ブロック・スティールで止めた人が次のオフェンス。
   それ以外（得点・ミス・時間切れ）は次の順番の人がオフェンス。
   ただし2人対戦だけは従来どおり、得点した人が次もオフェンス。 */
/* 対戦の選手の姿は各自のキャラクター選択で決まる（v3.0）。
   旧バージョンの相手はキャラクター情報を送らないので、その場合は
   「りょうた」の姿で表示する（壊れない）。 */
MP={
  active:false, role:null, transport:'bt', // 'bt' | 'online'
          // 'host' | 'guest'
  myId:0, count:0, names:[],        // 参加人数と表示名
  players:[], inputs:[],            // 選手・各人の操作
  snapshots:[], smoothInputs:[], lastNamesKey:'', snapEma:0, lastSnapRecvAt:0, // 補間用状態バッファ・受信間隔の平滑値・ホスト側の入力平滑化
  chars:[], lastCharsKey:'',        // 各選手のキャラクターID
  mode:'lobby', poss:0, scores:[0,0,0], clock:CLOCK, timer:0,
  nextPoss:0, nextReason:'', paused:false, winner:-1,
  big:'', bigT:0, bigKey:'', bigVars:null, pendingBlock:0, dunkFrom:null,
  sendT:0, inputT:0, lastInput:'', lastInputSendAt:0, lastInputMag:0, started:false, lastBallSend:null,
  lastStateAt:0, lastInputAt:[0,0,0], linkWarnAt:0, lastInputSeq:[0,0,0],
  // 通信計測（v4.5）: 受信間隔・PUT所要・入力→反映の平滑値と、
  // ゲストの見た目先行表示（予測）。送信時刻は固定長リングで保持し
  // 毎フレームの生成を避ける。
  net:{put:0,reflect:0,queue:0,drop:0,inputSeq:0,lastAck:0,sent:[],statAt:0,pred:null}
};
function mpNetEma(cur,v){ return cur?cur*0.75+v*0.25:v; }
function mpNetMarkSent(n){
  var ring=MP.net.sent;
  ring.push({n:n,at:performance.now()});
  if(ring.length>32) ring.splice(0,ring.length-32);
}
function mpNetAck(ack){
  if(!ack||ack<=MP.net.lastAck) return;
  var now=performance.now(), ring=MP.net.sent;
  for(var i=0;i<ring.length;i++){
    if(ring[i].n===ack){
      MP.net.reflect=mpNetEma(MP.net.reflect,now-ring[i].at);
      break;
    }
  }
  MP.net.lastAck=ack;
  while(ring.length&&ring[0].n<=ack) ring.shift();
}
/* 通信状態を小さく表示する（オンライン対戦中のみ、0.5秒ごと）。
   邪魔にならないよう左上の小さな文字だけにする。 */
function mpNetShow(){
  var elx=document.getElementById('netStat');
  if(!elx) return;
  var show=MP.active&&MP.transport==='online'&&MP.started&&MP.mode!=='over';
  if(!show){ if(!elx.hidden) elx.hidden=true; return; }
  var now=performance.now();
  if(now-MP.net.statAt<500&&!elx.hidden) return;
  MP.net.statAt=now;
  var parts=[];
  if(MP.snapEma) parts.push(Math.round(MP.snapEma)+'ms');
  if(MP.net.put) parts.push('PUT '+Math.round(MP.net.put));
  if(MP.net.reflect) parts.push('反映 '+Math.round(MP.net.reflect));
  if(MP.net.queue>=1) parts.push('待 '+Math.round(MP.net.queue));
  if(MP.net.drop) parts.push('棄 '+MP.net.drop);
  elx.textContent=parts.length?('通信 '+parts.join(' / ')):'通信 --';
  elx.hidden=false;
}
function mpOff(){ return MP.players[MP.poss]; }
function mpDefs(){ return MP.players.filter(function(_,i){ return i!==MP.poss; }); }
function mpShortName(i){ return i===0?t('host'):t('opponentN',{n:i}); }
/* 表示名は毎フレーム描画で使うため、名前・言語が変わるまで
   計算結果を保持する（v4.2） */
var mpNameCache=['','',''], mpNameCacheKey='';
function mpName(i){
  var key=LANG+'|'+MP.myId+'|'+myDisplayName()+'|'+MP.names.join('\u0001');
  if(key!==mpNameCacheKey){
    mpNameCacheKey=key;
    for(var k=0;k<3;k++){
      if(k===MP.myId){ mpNameCache[k]=myDisplayName(); continue; }
      var n=displayName(MP.names[k])||mpShortName(k);
      var max=LANG==='en'?10:7;
      mpNameCache[k]=n.length>max?n.slice(0,max)+'…':n;
    }
  }
  return mpNameCache[i];
}
/* 大きな文字はキーで持ち、同期先でも各自の言語で表示する。
   big には旧版向けに日本語表記も入れて送る。 */
function mpBig(key,vars){
  MP.bigKey=key; MP.bigVars=vars||null;
  MP.big=t(key,vars); MP.bigT=1.05;
}
function mpBigFromState(s){
  if(s.bigKey){ MP.bigKey=s.bigKey; MP.bigVars=s.bigVars||null;
    MP.big=t(s.bigKey,s.bigVars||undefined); MP.bigT=1.05; return; }
  if(!s.big||s.big===MP.big) return;
  // 旧版ホスト: 日本語の大きな文字をキーへ読み替える
  var legacy={'ナイスシュート！':'niceShot','はずれた！':'missed','時間切れ！':'timeUp'};
  var m=/^(\d)ポイント！$/.exec(s.big);
  if(m) mpBig('pointsBig',{n:+m[1]});
  else if(legacy[s.big]) mpBig(legacy[s.big]);
  else { MP.bigKey=''; MP.bigVars=null; MP.big=s.big; MP.bigT=1.05; }
}
function mpMakePlayers(count){
  MP.players=[]; MP.inputs=[];
  MP.snapshots=[]; MP.smoothInputs=[]; MP.snapEma=0; MP.lastSnapRecvAt=0;
  MP.delayCur=0; MP.delayAt=0; MP.lastRt=0; MP.net.pred=null;
  MP.net.queue=0; MP.net.drop=0;
  for(var i=0;i<count;i++){
    var p=mkPlayer(MP.chars[i]||(i===MP.myId?myCharId:'usual'));
    MP.players.push(p);
    MP.inputs.push({x:0,y:0,mag:0});
    MP.smoothInputs.push({x:0,y:0,mag:0});
  }
}
function applyMpChars(){
  MP.players.forEach(function(p,i){
    applyCharacter(p,MP.chars[i]||(i===MP.myId?myCharId:'usual'));
  });
  syncCharDots();
}
function mpResetPositions(){
  var defs=mpDefs();
  MP.players.forEach(function(p,i){
    p.vx=p.vy=0; p.z=0; p.vz=0; p.stumble=0; p.lunge=0;
    p.fallen=0; p.moveT=0; p.moveType=null; p.moveCool=0; p.chain=0; p.chainT=0;
    p.cool=0; p.face=i===MP.poss?1:-1;
    if(i===MP.poss){ p.x=210; p.y=438; p.pose='dribble'; }
    else{
      var k=defs.indexOf(p);
      p.x=defs.length===1?210:(k===0?162:258); p.y=352; p.pose='defense';
    }
  });
  ball.state='dribble'; ball.shooter=null; ball.blocked=false;
  MP.clock=CLOCK;
  mpBallDribble(0);
}
function mpStartPossession(poss,reason){
  MP.poss=poss; mpResetPositions();
  MP.mode='check'; MP.timer=0.95;
  if(reason){ banner(reason,1150); mpSendEvent({t:'banner',poss:poss}); }
  mpSyncHUD();
}
function mpEndPossession(nextPoss,reason,delay){
  MP.mode='dead'; MP.timer=delay||1.05;
  MP.nextPoss=nextPoss; MP.nextReason=reason;
}
function mpNextInOrder(){ return (MP.poss+1)%MP.count; }
/* 次のオフェンスを決める唯一の場所（ホスト判定）。
   スティール／ブロック成功は止めた本人、それ以外は順番。
   2人対戦の得点だけは従来どおり得点者が続ける。 */
function mpNextPossession(kind,actor){
  if(kind==='steal'||kind==='block') return actor;
  if(kind==='score'&&MP.count<3) return MP.poss;
  return mpNextInOrder();
}
function mpEndPossessionFor(kind,actor,delay){
  var next=mpNextPossession(kind,actor), reason;
  if(kind==='score'){
    reason=next===MP.poss
      ? t('scoredNext',{name:mpName(MP.poss)})
      : t('scoredNextOther',{name:mpName(MP.poss),next:mpName(next)});
  }else reason=t('offenseOf',{name:mpName(next)});
  mpEndPossession(next,reason,delay);
}
function mpCheckWin(){
  if(MP.mode==='over') return true;   // 終了処理は一度だけ（v4.4）
  for(var i=0;i<MP.count;i++){
    if(MP.scores[i]>=GOAL){
      MP.mode='over'; MP.winner=i; bgmRefresh(); SFX.buzzer();
      mpShowOver(); mpSendState(true);
      return true;
    }
  }
  return false;
}
function mpShowOver(){
  var lines=MP.players.map(function(_,i){
    return mpName(i)+' <b>'+MP.scores[i]+'</b>';
  }).join(' − ');
  document.getElementById('overTitle').textContent =
    MP.winner===MP.myId?t('win'):t('mpWin',{name:mpName(MP.winner)});
  document.getElementById('overText').innerHTML=lines+
    t(MP.role==='host'?'mpOverHost':'mpOverGuest');
  document.getElementById('over').hidden=false;
  if(MP.winner===MP.myId) burst(210,240,90,['#ffb020','#2f7bff','#ffffff','#ff4757'],260);
  mpSyncHUD();
}
function mpBallDribble(dt){
  var o=mpOff(); if(o) ballDribble(dt,o,false,MP.mode);
}
/* --- 対戦中の操作（ホスト側で判定する） --- */
function mpAction(id,action){
  if(MP.role!=='host'||MP.paused) return;
  if(action.indexOf('move:')===0){ mpDribble(id,action.slice(5)); return; }
  if(action==='main'){
    if(MP.mode==='play'&&id===MP.poss){
      if(mpOff().stumble<=0) mpStartShot();
    }else if(id!==MP.poss&&(MP.mode==='play'||MP.mode==='shot'||MP.mode==='dunk')){
      var p=MP.players[id];
      if(p.z<=0&&p.stumble<=0&&p.fallen<=0){ jump(p,460); p.pose='block'; p.poseT=0.55; }
    }
  }else if(action==='sub'&&MP.mode==='play'){
    if(id===MP.poss) mpFake();
    else mpSteal(id);
  }
}
function mpLocalAction(action){
  audio();
  if(MP.role==='host'){ mpAction(MP.myId,action); return; }
  mpPredictLocal(action);
  var n=++MP.net.inputSeq; mpNetMarkSent(n);
  mpSend({t:'action',a:action,n:n});
}
/* ゲストの見た目先行表示（v4.5）: ボタンを押した瞬間にポーズ／
   ジャンプ／ドリブル技のダッシュだけ先に見せる。判定はホストのまま。
   ホスト状態に同じポーズが現れたら予測を終え、現れなければ
   短時間で自然に戻す（跳ばない）。 */
function mpPredictLocal(action){
  var me=MP.players[MP.myId];
  if(!me||!MP.started||MP.paused||me.fallen>0) return;
  var now=performance.now(), pred=null;
  if(action.indexOf('move:')===0){
    var type=action.slice(5), M=MOVES[type];
    if(!M||MP.mode!=='play'||MP.poss!==MP.myId||me.moveCool>0||me.z>0) return;
    var iv=inputVector();
    var rx=RIM.x-me.x, ry=RIM.y-me.y, rm=Math.sqrt(rx*rx+ry*ry)||1, dx,dy;
    if(iv.mag>0.1){ dx=iv.x; dy=iv.y; }
    else if(type==='cross'){ dx=-me.face; dy=-0.30; }
    else if(type==='behind'){ dx=me.face*0.85; dy=0.55; }
    else { dx=rx/rm; dy=ry/rm; }
    if(type==='cross'&&Math.abs(dx)<0.55) dx=(dx<0?-1:1)*0.85;
    var dm=Math.sqrt(dx*dx+dy*dy)||1; dx/=dm; dy/=dm;
    me.dashVx=dx*M.speed; me.dashVy=dy*M.speed;
    me.dashCurve=(type==='spin')?((me.x<210?-1:1)*2.4):0;
    me.moveT=me.moveDur=M.dur; me.moveType=type; me.moveCool=M.cool;
    if(type==='cross'||type==='behind') me.face=dx>=0?1:-1;
    pred={pose:'move',until:now+M.dur*1000+400,jumpAt:0,jumpDur:0,jumpH:0};
  }else if(action==='main'){
    if(MP.poss===MP.myId){
      if(MP.mode!=='play'||me.stumble>0) return;
      pred={pose:isDunkRange(me)?'dunk':'shoot',until:now+750,
        jumpAt:now,jumpDur:0.7,jumpH:52};
    }else{
      if(!(MP.mode==='play'||MP.mode==='shot'||MP.mode==='dunk')) return;
      if(me.z>0||me.stumble>0) return;
      pred={pose:'block',until:now+700,jumpAt:now,jumpDur:0.8,jumpH:62};
    }
  }else if(action==='sub'&&MP.mode==='play'){
    if(MP.poss===MP.myId)
      pred={pose:'fake',until:now+650,jumpAt:0,jumpDur:0,jumpH:0};
    else{
      if(me.stumble>0) return;
      me.lunge=0.28;
      pred={pose:'steal',until:now+600,jumpAt:0,jumpDur:0,jumpH:0};
    }
  }
  if(pred){ MP.net.pred=pred; me.pose=pred.pose; me.poseT=0.5; }
}
function mpFake(){
  var o=mpOff();
  if(o.cool>0) return;
  o.cool=0.8; o.pose='fake'; o.poseT=0.42;
  mpDefs().forEach(function(d){
    if(d.fallen<=0&&dist(o,d)<105&&Math.random()<0.72){
      jump(d,430); d.pose='block'; d.poseT=0.55;
    }
  });
}
function mpSteal(id){
  var d=MP.players[id], o=mpOff();
  if(d.cool>0||d.stumble>0||d.fallen>0) return;
  d.cool=0.95; d.pose='steal'; d.poseT=0.38; d.lunge=0.28;
  var dd=dist(d,o), chance=0;
  if(dd<80) chance=clamp(1.05-dd/82,0.08,0.82)*0.95;
  if(o.moveT>0) chance*=(o.moveType==='legs'||o.moveType==='behind')?0.30:0.55;
  if(Math.random()<chance){
    SFX.steal(); mpBig('STEAL!');
    burst(o.x,o.y-20,14,['#ffffff','#ffb020'],130);
    mpEndPossessionFor('steal',id,1.0);
  }else d.stumble=0.55;
}
function mpDribble(id,type){
  if(MP.mode!=='play'||id!==MP.poss) return false;
  var o=mpOff(), M=MOVES[type];
  if(!M||o.fallen>0||o.moveCool>0||o.z>0) return false;
  var iv=MP.inputs[id]||{x:0,y:0,mag:0};
  var rx=RIM.x-o.x, ry=RIM.y-o.y, rm=Math.sqrt(rx*rx+ry*ry)||1, dx,dy;
  if(iv.mag>0.1){ dx=iv.x; dy=iv.y; }
  else if(type==='cross'){ dx=-o.face; dy=-0.30; }
  else if(type==='behind'){ dx=o.face*0.85; dy=0.55; }
  else { dx=rx/rm; dy=ry/rm; }
  if(type==='cross'&&Math.abs(dx)<0.55) dx=(dx<0?-1:1)*0.85;
  var dm=Math.sqrt(dx*dx+dy*dy)||1; dx/=dm; dy/=dm;
  o.dashVx=dx*M.speed; o.dashVy=dy*M.speed;
  o.dashCurve=(type==='spin')?((o.x<210?-1:1)*2.4):0;
  o.moveT=o.moveDur=M.dur; o.moveType=type; o.moveCool=M.cool;
  o.pose='move'; o.poseT=M.dur;
  if(type==='cross'||type==='behind') o.face=dx>=0?1:-1;
  SFX.squeak();
  burst(o.x,o.y+24,8,['rgba(255,255,255,0.9)'],90);
  if(o.chainT>0) o.chain++; else o.chain=0;
  o.chainT=2.4;
  // 近いディフェンスがアンクルブレイクするか
  var broke=false;
  mpDefs().forEach(function(d){
    if(broke) return;
    var dd=dist(o,d);
    if(dd<104&&d.fallen<=0&&d.z<=0){
      var chance=M.ankle+(104-dd)/104*0.18;
      if(d.lunge>0) chance+=0.34;
      chance*=Math.pow(0.6,Math.min(o.chain,3));
      if(Math.random()<clamp(chance,0,0.88)){
        d.fallen=1.5; d.pose='fallen'; d.poseT=1.5; d.vx=0; d.vy=0; d.lunge=0; d.stumble=0;
        G.shake=Math.max(G.shake,7); SFX.fall(); SFX.cheer();
        burst(d.x,d.y+10,24,['#ffffff','#ffb020','#ffd76a'],180);
        mpBig('ANKLE BREAK!'); broke=true;
      }else if(dd<80&&Math.random()<0.45) d.stumble=Math.max(d.stumble,0.38);
    }
  });
  if(!broke) banner(t('moveBanner',{move:t('move_'+type)}),650);
  return true;
}
function mpStartShot(){
  var o=mpOff();
  var nearest=Math.min.apply(null,mpDefs().map(function(d){ return dist(o,d); }));
  o.moveT=0; o.moveType=null;
  ball.shooter=MP.poss; ball.pts=shotPoints(o); ball.three=isThreeRange(o); ball.blocked=false;
  if(isDunkRange(o)&&nearest>34){
    MP.mode='dunk'; MP.timer=0.62;
    o.pose='dunk'; o.poseT=0.62; ball.state='held';
    MP.dunkFrom={x:o.x,y:o.y};
    mpBig('DUNK!');
  }else{
    MP.mode='shot'; MP.timer=0;
    o.pose='shoot'; o.poseT=0.55; jump(o,400);
    ball.state='held'; ball.x=o.x+o.face*8; ball.y=o.y-52; ball.z=58;
    var dd=distXY(o.x,o.y,RIM);
    var p=dd<120?0.80:dd<190?0.66:dd<=238?0.56:0.44;
    var contestDef=null, contest=1e9;
    mpDefs().forEach(function(d){ var c=dist(o,d); if(c<contest){ contest=c; contestDef=d; } });
    if(contestDef&&contestDef.fallen>0) p+=0.20;
    else if(contest<95) p-=(95-contest)/95*0.30;
    if(o.stumble>0) p-=0.15;
    ball.make=Math.random()<clamp(p,0.06,0.93);
    ball.fx=o.x+o.face*10; ball.fy=o.y-58;
    if(ball.make){ ball.tx=RIM.x; ball.ty=RIM.y; }
    else{ var a=Math.random()*Math.PI*2;
      ball.tx=RIM.x+Math.cos(a)*17; ball.ty=RIM.y+Math.sin(a)*10-4; }
    ball.dur=clamp(0.55+dd/520,0.62,1.05);
    MP.pendingBlock=0.34;
    SFX.shoot();
  }
  mpSyncHUD();
}
function mpBlockCheck(){
  var o=mpOff();
  if(ball.blocked||ball.state!=='flight') return;
  for(var i=0;i<MP.count;i++){
    if(i===MP.poss) continue;
    var d=MP.players[i];
    if(d.fallen<=0&&d.z>16&&dist(d,o)<78){
      var chance=clamp(1.0-dist(d,o)/78,0.08,0.9)*1.6;
      if(Math.random()<chance){
        ball.blocked=true; ball.state='loose'; ball.t=0;
        ball.fx=ball.x; ball.fy=ball.y;
        var dir=(ball.x<210?-1:1);
        ball.tx=clamp(ball.x+dir*(90+Math.random()*70),40,380);
        ball.ty=clamp(ball.y+70+Math.random()*60,60,540);
        d.pose='block'; d.poseT=0.5; G.shake=Math.max(G.shake,5);
        SFX.block(); mpBig('BLOCK!');
        burst(ball.x,ball.y-30,16,['#ffffff','#9fd0ff'],150);
        mpEndPossessionFor('block',i,1.15);
        return;
      }
    }
  }
}
function mpScore(pts,isDunk){
  MP.scores[MP.poss]+=pts;
  G.net=1; G.rimShake=1;
  burst(RIM.x,RIM.y,isDunk?46:30,['#ffb020','#ffffff','#ff8a3d'],isDunk?230:170);
  mpSyncHUD();
}
function mpFinishShot(){
  if(ball.make){
    mpScore(ball.pts,false); SFX.swish();
    if(ball.three) mpBig('pointsBig',{n:ball.pts}); else mpBig('niceShot');
    ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+6;
    ball.tx=RIM.x+(Math.random()*40-20); ball.ty=RIM.y+66;
    if(mpCheckWin()) return;
    mpEndPossessionFor('score',MP.poss,1.15);
  }else{
    SFX.rim(); G.rimShake=1; mpBig('missed');
    ball.state='loose'; ball.t=0; ball.fx=ball.tx; ball.fy=ball.ty;
    ball.tx=clamp(ball.tx+(Math.random()*170-85),45,375);
    ball.ty=clamp(ball.ty+90+Math.random()*90,80,545);
    mpEndPossessionFor('miss',MP.poss,1.15);
  }
}
function mpFinishDunk(){
  var o=mpOff();
  for(var i=0;i<MP.count;i++){
    if(i===MP.poss) continue;
    var d=MP.players[i];
    if(d.fallen<=0&&d.z>20&&dist(d,o)<72){
      var chance=clamp(0.85-dist(d,o)/90,0.1,0.7);
      if(Math.random()<chance){
        ball.blocked=true; ball.state='loose'; ball.t=0;
        ball.fx=RIM.x; ball.fy=RIM.y;
        ball.tx=clamp(RIM.x+(Math.random()<0.5?-130:130),45,375); ball.ty=RIM.y+150;
        d.pose='block'; d.poseT=0.5; SFX.block(); G.shake=6; mpBig('BLOCK!');
        mpEndPossessionFor('block',i,1.2);
        return;
      }
    }
  }
  o.x=RIM.x+(o.x<RIM.x?-16:16); o.y=RIM.y+34;
  mpScore(dunkPoints(),true); SFX.dunk(); G.shake=8;
  ball.state='loose'; ball.t=0; ball.fx=RIM.x; ball.fy=RIM.y+8;
  ball.tx=RIM.x+(Math.random()*50-25); ball.ty=RIM.y+78;
  if(mpCheckWin()) return;
  mpEndPossessionFor('score',MP.poss,1.25);
}
/* --- 対戦の進行（ホスト）／表示の追従（ゲスト） --- */
function mpUpdate(dt){
  updateFx(dt);
  if(MP.bigT>0)MP.bigT-=dt;
  if(MP.role==='guest'){ mpGuestUpdate(dt); return; }
  if(MP.role!=='host'||MP.paused||MP.mode==='lobby'||MP.mode==='over') return;
  MP.inputs[MP.myId]=inputVector();
  // ゲストの操作は毎秒10回程度しか届かないため、そのまま使うと
  // 動きが階段状になる。届いた入力へ滑らかに寄せてから使う
  // （自分の入力は遅らせない）。
  for(var si=1;si<MP.count;si++){
    var tg=MP.inputs[si], sm=MP.smoothInputs[si];
    if(!tg||!sm) continue;
    var sk=1-Math.exp(-dt*24);
    sm.x+=(tg.x-sm.x)*sk; sm.y+=(tg.y-sm.y)*sk; sm.mag+=(tg.mag-sm.mag)*sk;
  }
  MP.players.forEach(function(p){ physics(p,dt,mpOff()); });
  if(MP.mode==='check'){
    MP.timer-=dt; mpBallDribble(dt);
    if(MP.timer<=0){ MP.mode='play'; SFX.whistle(); mpSyncHUD(); }
  }else if(MP.mode==='dead'){
    MP.timer-=dt;
    if(ball.state==='loose') updateLoose(dt);
    if(MP.timer<=0) mpStartPossession(MP.nextPoss,MP.nextReason);
  }else if(MP.mode==='dunk'){
    var o=mpOff(); MP.timer-=dt;
    var t=1-clamp(MP.timer/0.62,0,1), ease=t*t*(3-2*t);
    o.x=MP.dunkFrom.x+(RIM.x+(MP.dunkFrom.x<RIM.x?-16:16)-MP.dunkFrom.x)*ease;
    o.y=MP.dunkFrom.y+(RIM.y+34-MP.dunkFrom.y)*ease;
    o.z=Math.sin(t*Math.PI)*74;
    o.vz=Math.cos(t*Math.PI)*Math.PI*74/0.62;
    o.vx=(RIM.x+(MP.dunkFrom.x<RIM.x?-16:16)-MP.dunkFrom.x)*6*t*(1-t)/0.62;
    o.face=RIM.x>=MP.dunkFrom.x?1:-1;
    ball.x=o.x+o.face*16; ball.y=o.y-66-o.z*0.4; ball.z=o.z+70;
    mpMoveDefenders(dt);
    if(MP.timer<=0){ o.z=0; mpFinishDunk(); }
  }else if(MP.mode==='shot'){
    var oo=mpOff(); MP.timer+=dt;
    if(ball.state==='held'){
      ball.x=oo.x+oo.face*8; ball.y=oo.y-52; ball.z=58+oo.z;
      if(MP.timer>=0.20){ ball.state='flight'; ball.t=0; ball.x=ball.fx; ball.y=ball.fy; ball.z=64; }
    }
    if(ball.state==='flight'){
      ball.t+=dt/ball.dur;
      var tt=clamp(ball.t,0,1);
      ball.x=ball.fx+(ball.tx-ball.fx)*tt;
      ball.y=ball.fy+(ball.ty-ball.fy)*tt;
      ball.z=64+Math.sin(tt*Math.PI)*(120+distXY(ball.fx,ball.fy,RIM)*0.22)-tt*64;
      ball.spin+=dt*9;
      if(MP.pendingBlock>0){ MP.pendingBlock-=dt; if(MP.pendingBlock<=0) mpBlockCheck(); }
      if(ball.t>=1&&MP.mode==='shot') mpFinishShot();
    }
    mpMoveDefenders(dt);
  }else if(MP.mode==='play'){
    MP.clock-=dt;
    if(MP.clock<=0){
      MP.clock=0; SFX.buzzer(); mpBig('timeUp');
      mpEndPossessionFor('clock',MP.poss,1.1);
      mpSyncHUD();
    }else{
      MP.players.forEach(function(p,id){ mpMovePlayer(p,mpEffInput(id),dt); });
      for(var a=0;a<MP.count;a++)for(var b=a+1;b<MP.count;b++) mpSeparate(a,b);
      mpBallDribble(dt);
      mpSyncClock();
    }
  }
  // ゲストの操作が届かなくなったら知らせる（相手が止まって見える原因の切り分け）
  if(MP.started&&MP.mode==='play'&&performance.now()-MP.linkWarnAt>5000){
    for(var gi=1;gi<MP.count;gi++){
      if(MP.lastInputAt[gi]&&performance.now()-MP.lastInputAt[gi]>2500){
        MP.linkWarnAt=performance.now();
        banner(t('linkInputLost'),1800);
        break;
      }
    }
  }
  MP.sendT-=dt;
  if(MP.sendT<=0){
    // オンラインはPUT往復（実機約190ms）に合わせて約15回/秒へ（v4.6）。
    // 送りすぎると同時送信枠を古い状態が占め、逆転破棄と待ちが増える。
    // Bluetoothは往復が短いため従来どおり約30回/秒。
    MP.sendT=MP.transport==='online'?0.067:0.034; mpSendState(false);
  }
}
function mpMovePlayer(p,iv,dt){
  if(!iv) iv={x:0,y:0,mag:0};
  if(p.fallen>0){ p.vx=0; p.vy=0; }
  else if(p.moveT>0){ applyDash(p,dt); }
  else{
    var sp=p.stumble>0?80:(p.z>0?60:224);
    p.vx=iv.x*iv.mag*sp; p.vy=iv.y*iv.mag*sp;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(Math.abs(p.vx)>14) p.face=p.vx>0?1:-1;
  }
  if(p.poseT<=0&&p.fallen<=0) p.pose=(p===mpOff()?'dribble':'defense');
  clampCourt(p);
}
function mpEffInput(id){
  return id===MP.myId?MP.inputs[id]:(MP.smoothInputs[id]||MP.inputs[id]);
}
function mpMoveDefenders(dt){
  MP.players.forEach(function(p,id){
    if(id!==MP.poss) mpMovePlayer(p,mpEffInput(id),dt);
  });
  for(var a=0;a<MP.count;a++)for(var b=a+1;b<MP.count;b++) mpSeparate(a,b);
}
function mpSeparate(a,b){
  var p=MP.players[a], q=MP.players[b];
  if(p.fallen>0||q.fallen>0) return;
  var d=dist(p,q);
  if(d<46&&d>0.01){
    var push=(46-d)/2, dx=(q.x-p.x)/d, dy=(q.y-p.y)/d;
    p.x-=dx*push; p.y-=dy*push; q.x+=dx*push; q.y+=dy*push;
    clampCourt(p); clampCourt(q);
  }
}
/* --- ゲスト側の補間描画 ---
   状態はオンライン毎秒約14回・Bluetooth毎秒25回しか来ないため、
   受信した瞬間にその位置へ飛ばすとカクカクする。受信状態を
   バッファにため、少し遅らせた時刻（オンライン130ms／
   Bluetooth80ms）の位置を2状態の間で補間して描く。
   遅らせる分だけ相手の表示はわずかに過去になるが、動きは滑らかになる。
   自分の選手だけは遅らせず、先に動かして（予測）最新状態へ寄せる。 */
function mpInterpDelay(){
  // 受信間隔（実測EMA）の約1.5倍を遅らせる。固定値だと
  // 書き込み遅延で間隔が伸びたときに補間が尽きて止まって見えるため。
  // Bluetoothも詰まると間隔が伸びるので同じく適応させる。
  // ただし遅延量を急に変えると描画時刻が前後して跳び・後戻りになるため、
  // 目標へゆっくり寄せる（増やすのは速め、減らすのは遅め）。
  var target=MP.transport==='online'
    ? (MP.snapEma?clamp(MP.snapEma*1.3,100,280):130)
    : (MP.snapEma?clamp(MP.snapEma*1.5,60,220):80); // BTは詰まりやすいので余裕を残す
  var now=performance.now();
  if(!MP.delayCur){ MP.delayCur=target; MP.delayAt=now; return target; }
  var dtS=Math.min(0.1,(now-MP.delayAt)/1000); MP.delayAt=now;
  var rate=target>MP.delayCur?140:35; // ms/秒
  MP.delayCur+=clamp(target-MP.delayCur,-rate*dtS,rate*dtS);
  return MP.delayCur;
}
/* 補間サンプルと結果位置は再利用する（毎サブステップの生成を避ける v4.2）。
   呼び出し側は次の呼び出しまでに読み終えること。 */
var mpSmp={a:null,b:null,spanMs:0,alpha:0,extra:0};
var mpPos={x:0,y:0,z:0};
function mpSampleSnapshots(now){
  var snaps=MP.snapshots;
  if(!snaps.length) return null;
  var rt=now-mpInterpDelay();
  if(MP.lastRt&&rt<MP.lastRt) rt=MP.lastRt; // 遅延適応で時刻を巻き戻さない
  MP.lastRt=rt;
  if(rt<=snaps[0].at){
    mpSmp.a=snaps[0]; mpSmp.b=snaps[0];
    mpSmp.spanMs=0; mpSmp.alpha=0; mpSmp.extra=0; return mpSmp;
  }
  for(var i=1;i<snaps.length;i++){
    if(rt<=snaps[i].at){
      // 区間を丸めると速度と位置差が合わず後戻りするため丸めない。
      // 長い途絶のあとの再開は受信側の張り直し（mpApplyState）で吸収する。
      var span=Math.max(1,snaps[i].at-snaps[i-1].at);
      mpSmp.a=snaps[i-1]; mpSmp.b=snaps[i]; mpSmp.spanMs=span;
      mpSmp.alpha=clamp((rt-(snaps[i].at-span))/span,0,1); mpSmp.extra=0;
      return mpSmp;
    }
  }
  var last=snaps[snaps.length-1], prev=snaps[snaps.length-2]||last;
  // 最新状態より先は短時間だけ速度で予測する（途絶時に暴走しないよう上限付き）
  mpSmp.a=prev; mpSmp.b=last; mpSmp.spanMs=0; mpSmp.alpha=1;
  mpSmp.extra=Math.min(rt-last.at,200);
  return mpSmp;
}
function mpLerpSnapPos(a,b,alpha,extra,cap,spanMs,out){
  out=out||{x:0,y:0,z:0};
  // ポゼッション切替などの瞬間移動は補間せずそのまま飛ばす
  if(Math.abs(b.x-a.x)>90||Math.abs(b.y-a.y)>90){
    out.x=b.x; out.y=b.y; out.z=b.z; return out;
  }
  var span=Math.max(1,spanMs||b.spanMs||(b.at-a.at))/1000, t=alpha, t2=t*t, t3=t2*t;
  // 速度つき3次エルミート補間: 状態の境目で速度が途切れず、
  // ジャンプ／ダンクの頂点や着地のタイミングもずれない。
  // 速度が無い（旧版・ボール）場合は位置差から速度を推定する。
  function herm(p0,p1,v0,v1){
    if(v0===undefined) v0=(p1-p0)/span;
    if(v1===undefined) v1=(p1-p0)/span;
    var m0=span*v0, m1=span*v1, d=p1-p0;
    // 単調化（Fritsch-Carlson）: コート端で止まっているのに速度だけ
    // 残っている場合などに、行き過ぎて後戻りしないようにする
    if(d===0){ m0=0; m1=0; }
    else{
      var al=m0/d, be=m1/d;
      if(al<0){ m0=0; al=0; }
      if(be<0){ m1=0; be=0; }
      var q=al*al+be*be;
      if(q>9){ var sc=3/Math.sqrt(q); m0*=sc; m1*=sc; }
    }
    return (2*t3-3*t2+1)*p0+(t3-2*t2+t)*m0+
           (-2*t3+3*t2)*p1+(t3-t2)*m1;
  }
  var x=herm(a.x,b.x,a.vx,b.vx), y=herm(a.y,b.y,a.vy,b.vy);
  var z=herm(a.z,b.z,a.vz,b.vz);
  if(z<0) z=0;
  if(extra>0){
    // 最新状態より先は速度で予測し、時間とともに減衰させる
    // （途絶時に暴走せず、止まって見える時間も短くする）
    var damp=1-extra/440, es=extra/1000*damp;
    var evx=(b.vx!==undefined?b.vx:(b.x-a.x)/span);
    var evy=(b.vy!==undefined?b.vy:(b.y-a.y)/span);
    var ex=evx*es, ey=evy*es;
    var d=Math.sqrt(ex*ex+ey*ey);
    if(d>cap){ ex*=cap/d; ey*=cap/d; }
    x+=ex; y+=ey;
    if(b.vz!==undefined) z=Math.max(0,z+b.vz*es-450*es*es);
  }
  out.x=x; out.y=y; out.z=z; return out;
}
function mpGuestUpdate(dt){
  // 自分の操作をホストへ送る（変化時＋0.1秒ごとの定期送信）
  MP.inputT-=dt;
  var iv=inputVector();
  var key=iv.x.toFixed(2)+','+iv.y.toFixed(2)+','+iv.mag.toFixed(2);
  var nowIn=performance.now();
  var stopped=iv.mag<0.05&&MP.lastInputMag>=0.05;
  var inputGap=MP.transport==='online'?40:20; // オンラインは変化時40ms間隔（v4.6）
  if((key!==MP.lastInput&&nowIn-MP.lastInputSendAt>=inputGap)||
     MP.inputT<=0||stopped){
    MP.lastInput=key; MP.lastInputMag=iv.mag;
    MP.inputT=0.05; MP.lastInputSendAt=nowIn;
    var seq=++MP.net.inputSeq; mpNetMarkSent(seq);
    mpSend({t:'input',x:iv.x,y:iv.y,mag:iv.mag,n:seq});
  }
  // 状態が届かなくなったら知らせて、受信の張り直しを試みる
  if(MP.started&&MP.mode!=='over'&&MP.lastStateAt&&
     performance.now()-MP.lastStateAt>2500&&
     performance.now()-MP.linkWarnAt>5000){
    MP.linkWarnAt=performance.now();
    banner(t('linkLost'),1800);
    mpSend({t:'ping'});
    if(MP.transport==='online') OnlineLink.relisten();
  }
  // 自分の選手は先に動かして遅れを感じにくくする（v4.5で拡張）。
  // シュート／ダンク中も守備側はホスト側で動けるので、ゲスト守備も
  // 同じく先行移動する（以前はここで止まって操作感が悪かった）。
  var me=MP.players[MP.myId];
  var canMove=MP.mode==='play'||
    (MP.poss!==MP.myId&&(MP.mode==='shot'||MP.mode==='dunk'));
  if(me&&canMove&&!MP.paused){
    if(me.moveT>0&&MP.net.pred&&MP.net.pred.pose==='move'){
      // ドリブル技のダッシュも先行表示する
      applyDash(me,dt);
      me.moveT-=dt;
      if(me.moveT<=0){ me.moveT=0; me.moveType=null; }
      clampCourt(me);
    }else{
      var sp=me.stumble>0?80:(me.z>0?60:224);
      if(me.fallen<=0&&me.moveT<=0){
        me.x+=iv.x*iv.mag*sp*dt; me.y+=iv.y*iv.mag*sp*dt;
        me.vx=iv.x*iv.mag*sp; me.vy=iv.y*iv.mag*sp;
        if(Math.abs(me.vx)>14) me.face=me.vx>0?1:-1;
        clampCourt(me);
      }
    }
    if(me.moveCool>0) me.moveCool-=dt;
    if(me.lunge>0) me.lunge-=dt;
  }
  mpNetShow();
  var smp=mpSampleSnapshots(performance.now());
  if(smp){
    var extra=MP.mode==='play'&&!MP.paused?smp.extra:0;
    for(var i=0;i<MP.players.length;i++){
      var p=MP.players[i];
      var sa=smp.a.players[i], sb=smp.b.players[i];
      if(!sa||!sb) continue;
      if(i!==MP.myId){
        var pos=mpLerpSnapPos(sa,sb,smp.alpha,extra,52,
          smp.spanMs||(smp.b.at-smp.a.at),mpPos);
        // 予測→補間の切り替わりで一瞬後戻りして見えないよう、
        // 速度の向きと逆へは1フレームで大きく戻さない（瞬間移動は除く）
        if(Math.abs(pos.x-p.x)<=90){
          if(sb.vx>30&&pos.x<p.x) pos.x=p.x;
          if(sb.vx<-30&&pos.x>p.x) pos.x=p.x;
          if(sb.vy>30&&pos.y<p.y) pos.y=p.y;
          if(sb.vy<-30&&pos.y>p.y) pos.y=p.y;
        }
        // 1フレームの移動量に上限を付け、受信の塊で跳んで見えない
        // ようにする（瞬間移動は除く。v4.5）
        var stepX=pos.x-p.x, stepY=pos.y-p.y;
        var stepD=Math.sqrt(stepX*stepX+stepY*stepY);
        var stepCap=520*dt+1;
        if(stepD>stepCap&&stepD<=90){
          pos.x=p.x+stepX*stepCap/stepD;
          pos.y=p.y+stepY*stepCap/stepD;
        }
        p.x=pos.x; p.y=pos.y; p.z=pos.z;
      }
      p.face=sb.face; p.pose=sb.pose;
      p.fallen=sb.fallen; p.stumble=sb.stumble;
      p.run=sa.run+(sb.run-sa.run)*smp.alpha;
      p.vx=sa.vx+(sb.vx-sa.vx)*smp.alpha;
      p.vy=sa.vy+(sb.vy-sa.vy)*smp.alpha;
    }
    // ボールも補間する（ドリブル中は選手位置から再計算される）
    var bpos=mpLerpSnapPos(smp.a.ball,smp.b.ball,smp.alpha,extra,64,
      smp.spanMs||(smp.b.at-smp.a.at),mpPos);
    ball.x=bpos.x; ball.y=bpos.y; ball.z=bpos.z;
    ball.state=smp.b.ball.state;
    ball.spin=smp.a.ball.spin+(smp.b.ball.spin-smp.a.ball.spin)*smp.alpha;
    // 自分の選手は最新状態へフレームレート非依存で寄せる（ずれの修正）
    var latest=MP.snapshots[MP.snapshots.length-1].players[MP.myId];
    if(me&&latest){
      if(Math.abs(me.x-latest.x)>90||Math.abs(me.y-latest.y)>90){
        me.x=latest.x; me.y=latest.y;
      }else{
        // 最新状態は通信遅延の分だけ過去の位置。移動中に強く寄せると
        // 後ろへ引っ張られてカクつくため、移動中は弱く、停止時は強く寄せる。
        // 最新状態は通信遅延の分だけ過去。速度で少し先読みした位置へ
        // 寄せると、移動中に後ろへ引っ張られる感覚が減る（v4.1）。
        // 先読み量は入力→反映の実測（片道≒半分）から決める（v4.5）
        var oneWay=MP.net.reflect?MP.net.reflect/2:(MP.snapEma||80);
        var lead=Math.min(oneWay/1000,0.15);
        var tx=latest.x+(latest.vx||0)*lead;
        var ty=latest.y+(latest.vy||0)*lead;
        var ex=tx-me.x, ey=ty-me.y;
        var err=Math.sqrt(ex*ex+ey*ey);
        var cx,cy;
        if(iv.mag>0.1&&err<=64){
          // 進行方向のずれは弱く直し（後ろへ引っ張らない）、
          // 横ずれは少し強く直す（v4.5）
          var par=ex*iv.x+ey*iv.y;
          var px=par*iv.x, py=par*iv.y;
          var kPar=1-Math.exp(-dt*1.1), kPerp=1-Math.exp(-dt*4.5);
          cx=px*kPar+(ex-px)*kPerp;
          cy=py*kPar+(ey-py)*kPerp;
        }else{
          var rate=err>64?10:6;
          var k=1-Math.exp(-dt*rate);
          cx=ex*k; cy=ey*k;
        }
        // 修正速度に上限を付け、1フレームで跳ばないようにする
        var maxStep=(err>64?300:150)*dt;
        var step=Math.sqrt(cx*cx+cy*cy);
        if(step>maxStep&&step>0){ cx*=maxStep/step; cy*=maxStep/step; }
        me.x+=cx; me.y+=cy;
      }
      me.z=latest.z;
      me.face=latest.face; me.pose=latest.pose;
      me.fallen=latest.fallen; me.stumble=latest.stumble;
      // 見た目先行表示の維持／終了（v4.5）: ホスト状態に同じポーズが
      // 現れたら予測完了。現れなければ期限までポーズとジャンプ高さを
      // 保ち、期限切れで最新状態へ自然に戻す。
      var pred=MP.net.pred;
      if(pred){
        if(latest.pose===pred.pose&&pred.pose!=='move'){
          MP.net.pred=null;
        }else if(performance.now()>pred.until){
          MP.net.pred=null;
          if(me.moveT>0&&pred.pose==='move'){ me.moveT=0; me.moveType=null; }
        }else{
          me.pose=pred.pose;
          if(pred.jumpDur>0){
            var jp=(performance.now()-pred.jumpAt)/1000/pred.jumpDur;
            if(jp>=0&&jp<1)
              me.z=Math.max(me.z,Math.sin(jp*Math.PI)*pred.jumpH);
          }
        }
      }
    }
  }
  if(ball.state==='dribble') mpBallDribble(dt);
}
var mpOrder=[0,1,2];
function mpDraw(){
  beginScene();
  // 最大3人。描く順（y昇順）は再利用配列の挿入ソートで決める
  var n=MP.count;
  for(var i=0;i<n;i++) mpOrder[i]=i;
  for(var a=1;a<n;a++){
    var v=mpOrder[a], b=a-1;
    while(b>=0&&MP.players[mpOrder[b]].y>MP.players[v].y){
      mpOrder[b+1]=mpOrder[b]; b--;
    }
    mpOrder[b+1]=v;
  }
  var ballBehind=(ball.state==='dribble'||ball.state==='held');
  for(var k=0;k<n;k++){
    var idx=mpOrder[k], p=MP.players[idx];
    if(ballBehind&&MP.poss===idx&&ball.state==='dribble') drawBall(ball.x,ball.y,ball.z,1);
    drawOpts.warn=false; drawOpts.noLabel=false;
    drawOpts.hasBall=MP.poss===idx&&(MP.mode==='play'||MP.mode==='check');
    drawOpts.ring=p.char.ring;
    drawPlayer(p,mpName(idx),drawOpts);
    if(ballBehind&&MP.poss===idx&&ball.state==='held') drawBall(ball.x,ball.y,ball.z,1);
  }
  if(!ballBehind) drawBall(ball.x,ball.y,ball.z,1);
  drawHoopFront();
  drawParticlesAndJoy();
  drawBigText(MP.big,MP.bigT,false);
  if(MP.paused&&MP.started) drawPaused();
}
/* --- 対戦用HUD --- */
function mpSyncClock(){
  var c=Math.ceil(Math.max(0,MP.clock));
  syncClockDisplay(c,c<=4&&MP.mode==='play');
  mpRefreshButtons();
}
function mpSyncHUD(){
  el.scoreYou.textContent=MP.scores[MP.myId]||0;
  var others=[];
  for(var i=0;i<MP.count;i++) if(i!==MP.myId) others.push(mpName(i)+' '+MP.scores[i]);
  el.scoreCpu.textContent=others.length?others.join(' / '):'0';
  el.scoreCpu.style.fontSize=others.length>1?'15px':'';
  document.querySelector('#cardYou .tname').textContent=myDisplayName();
  document.querySelector('#cardCpu .tname').textContent=MP.count>2?t('opponents2')
    :(MP.count===2?mpName(1-MP.myId):t('opponent'));
  el.roleYou.textContent=t(MP.poss===MP.myId?'offense':'defense');
  el.roleCpu.textContent=t(MP.poss===MP.myId?'defense':'offense');
  el.teamYou.classList.toggle('offense',MP.poss===MP.myId);
  el.teamCpu.classList.toggle('offense',MP.poss!==MP.myId);
  document.getElementById('btnPause').textContent=
    MP.role==='host'?t(MP.paused?'resume':'pause'):t('quit');
  mpSyncClock(); mpRefreshButtons(true);
  bgmRefresh();
  adRefresh();
}
var mpBtnSig='';
function mpRefreshButtons(force){
  var meOff=MP.poss===MP.myId, main,note,cls,sub,subNote;
  var me=MP.players[MP.myId];
  var dunk=false;
  if(meOff&&me){
    var nearest=1e9;
    for(var i=0;i<MP.count;i++)
      if(i!==MP.poss&&MP.players[i]) nearest=Math.min(nearest,dist(me,MP.players[i]));
    dunk=isDunkRange(me)&&nearest>34;
  }
  var moveReady=MP.started&&MP.mode==='play'&&meOff&&me&&me.moveCool<=0&&me.fallen<=0;
  var dis=!MP.started||MP.mode==='lobby'||MP.mode==='over';
  var subDis=dis||MP.mode!=='play';
  var sig=LANG+'|'+GOAL+'|'+meOff+'|'+dunk+'|'+
    (meOff&&me?shotPoints(me):0)+'|'+moveReady+'|'+dis+'|'+subDis+'|'+MP.mode;
  if(!force&&sig===mpBtnSig) return;
  mpBtnSig=sig;
  if(meOff&&me){
    main=t(dunk?'dunkBtn':'shoot');
    note=dunk?t('dunkNote',{n:dunkPoints()}):shotNote(me);
    cls=dunk?'primary dunk':'primary';
    sub=t('fake'); subNote=t('fakeNote');
  }else{
    main=t('block'); note=t('blockNote'); cls='primary block';
    sub=t('steal'); subNote=t('stealNote');
  }
  setActionButtons(main,note,cls,sub,subNote,moveReady,dis,subDis,
    'mp'+main+note+sub+MP.mode+moveReady+dis+subDis,force);
}
/* --- 通信（AndroidBtブリッジ） --- */
function mpSend(obj){
  if(MP.transport==='online'){ OnlineLink.send(obj); return; }
  if(window.AndroidBt&&AndroidBt.send) AndroidBt.send(JSON.stringify(obj));
}
function mpSendEvent(obj){ if(MP.role==='host') mpSend(obj); }
function mpSendTo(peer,obj){
  if(MP.transport==='online'){ OnlineLink.send(obj,peer); return; }
  if(window.AndroidBt&&AndroidBt.sendTo) AndroidBt.sendTo(peer||0,JSON.stringify(obj));
  else mpSend(obj);
}
function mpCloseTransport(){
  if(MP.transport==='online') OnlineLink.close();
  else if(window.AndroidBt&&AndroidBt.close) AndroidBt.close();
}
function mpBallState(){
  // ボールの速度は前回送信位置との差から求める（補間の接線に使う）
  var now=performance.now(), lb=MP.lastBallSend, vx=0,vy=0,vz=0;
  if(lb&&now>lb.at){
    var dtS=(now-lb.at)/1000;
    vx=(ball.x-lb.x)/dtS; vy=(ball.y-lb.y)/dtS; vz=(ball.z-lb.z)/dtS;
    if(Math.abs(vx)>900)vx=0; if(Math.abs(vy)>900)vy=0;
    if(Math.abs(vz)>900)vz=0;
  }
  MP.lastBallSend={x:ball.x,y:ball.y,z:ball.z,at:now};
  return {x:Math.round(ball.x),y:Math.round(ball.y),z:Math.round(ball.z),
    vx:Math.round(vx),vy:Math.round(vy),vz:Math.round(vz),
    state:ball.state,spin:Math.round(ball.spin*10)/10};
}
function mpSendState(force){
  if(MP.role!=='host') return;
  // 名前は変わったときと強制送信時だけ送る（毎回のペイロードを軽くする）
  var namesKey=MP.names.join('\u0001');
  var charsKey=MP.chars.join('\u0001');
  var sendNames=force||namesKey!==MP.lastNamesKey||charsKey!==MP.lastCharsKey;
  if(sendNames){ MP.lastNamesKey=namesKey; MP.lastCharsKey=charsKey; }
  var msg={t:'state',mode:MP.mode,poss:MP.poss,scores:MP.scores,
    clock:Math.round(MP.clock*10)/10,paused:MP.paused,winner:MP.winner,
    ack:MP.lastInputSeq.slice(),
    big:MP.bigT>0?tIn('ja',MP.bigKey||MP.big,MP.bigVars||undefined):'',
    bigKey:MP.bigT>0?MP.bigKey:'',bigVars:MP.bigT>0?MP.bigVars:null,count:MP.count,goal:GOAL,
    players:MP.players.map(function(p){
      return {x:Math.round(p.x),y:Math.round(p.y),z:Math.round(p.z),
        vx:Math.round(p.vx),vy:Math.round(p.vy),
        vz:Math.round(p.vz||0),face:p.face,pose:p.pose,
        fallen:Math.round(p.fallen*10)/10,stumble:Math.round(p.stumble*10)/10,
        run:Math.round(p.run*10)/10};
    }),
    ball:mpBallState()};
  if(sendNames){ msg.names=MP.names; msg.chars=MP.chars; }
  mpSend(msg);
}
function mpApplyState(s){
  MP.lastStateAt=performance.now();
  if(s.ack) mpNetAck(s.ack[MP.myId]);
  var hudChanged=MP.mode!==s.mode||MP.poss!==s.poss||MP.paused!==!!s.paused||
    MP.winner!==s.winner||MP.count!==s.count||
    JSON.stringify(MP.scores)!==JSON.stringify(s.scores);
  // start通知が状態に追い越されて届かないことがある（オンラインは
  // down欄が最新値で上書きされる）。状態だけで試合画面へ入れるようにし、
  // 選手がまだ作られていなければここで作る（無いと例外で状態を捨て続け、
  // 片方の画面で人がそのまま止まって見える）。
  if(!MP.started){
    MP.started=true;
    document.getElementById('btLobby').hidden=true;
    document.getElementById('overlay').hidden=true;
    document.getElementById('over').hidden=true;
  }
  if(MP.count!==s.count||MP.players.length!==s.count){
    MP.count=s.count; mpMakePlayers(s.count);
  }
  applyMpChars();
  applyHostGoal(s.goal);
  MP.names=s.names||MP.names;
  if(Array.isArray(s.chars)){
    MP.chars=s.chars.map(validCharId);
  }else if(!MP.chars[MP.myId]){
    MP.chars[MP.myId]=myCharId;   // 旧バージョンのホスト: 自分の姿だけは自分の選択で
  }
  MP.mode=s.mode; MP.poss=s.poss; MP.scores=s.scores;
  MP.clock=s.clock; MP.paused=!!s.paused; MP.winner=s.winner;
  if(s.big||s.bigKey) mpBigFromState(s);
  // 補間用に受信時刻付きでためる（古い分は捨てる）
  var nowMs=performance.now();
  if(MP.lastSnapRecvAt){
    var gap=nowMs-MP.lastSnapRecvAt;
    if(gap>10&&gap<1000)
      MP.snapEma=MP.snapEma?MP.snapEma*0.75+gap*0.25:gap;
  }
  MP.lastSnapRecvAt=nowMs;
  // 長い途絶のあとの再開も、速度つき単調補間でそのままつなぐ
  // （直前位置を張り直すと、予測で進んだ分だけ後戻りして見えるため）
  // バースト受信（止まったあと塊で届く）では、ホスト側で約34ms間隔
  // だった状態が同時刻に並び、補間が跳ぶ／NaNになる。到着時刻を
  // 推定間隔で広げて並べ直す（v4.5）。通常受信では影響しない。
  var snapAt=nowMs, prevSnap=MP.snapshots[MP.snapshots.length-1];
  if(prevSnap&&snapAt<prevSnap.at+12){
    var moved=0;
    for(var pi=0;pi<s.players.length;pi++){
      var pp=prevSnap.players[pi];
      if(pp) moved=Math.max(moved,Math.abs(s.players[pi].x-pp.x),
        Math.abs(s.players[pi].y-pp.y));
    }
    if(moved>4) snapAt=prevSnap.at+30;
  }
  MP.snapshots.push({at:snapAt,players:s.players,ball:s.ball});
  while(MP.snapshots.length>2&&
        performance.now()-MP.snapshots[0].at>1000) MP.snapshots.shift();
  if(MP.snapshots.length>24) MP.snapshots.splice(0,MP.snapshots.length-24);
  if(MP.mode==='over'&&document.getElementById('over').hidden) mpShowOver();
  if(MP.mode!=='over') document.getElementById('over').hidden=true;
  // 状態は毎秒10〜20回来るので、HUD全体の更新は変化したときだけ
  if(hudChanged) mpSyncHUD(); else mpSyncClock();
}
function mpStartMatch(count,names,chars){
  MP.count=count; MP.names=names.slice();
  MP.names[MP.myId]=myDisplayName();
  if(Array.isArray(chars)) MP.chars=chars.map(validCharId);
  MP.chars[MP.myId]=myCharId;
  for(var ci=0;ci<count;ci++) if(!MP.chars[ci]) MP.chars[ci]='usual';
  mpMakePlayers(count);
  MP.scores=[0,0,0]; MP.winner=-1; MP.paused=false; MP.started=true;
  MP.lastNamesKey=''; MP.lastCharsKey='';
  MP.lastStateAt=performance.now(); MP.linkWarnAt=0;
  MP.lastInputAt=[performance.now(),performance.now(),performance.now()];
  particles=[];
  document.getElementById('overlay').hidden=true;
  document.getElementById('over').hidden=true;
  document.getElementById('btLobby').hidden=true;
  adRefresh();
  document.getElementById('btnPause').textContent=t('pause');
  if(MP.role==='host'){
    GOAL=goalSetting; syncGoalUI();
    mpSend({t:'start',count:count,names:MP.names,chars:MP.chars,goal:GOAL});
    mpStartPossession(0,t('matchStart'));
    mpSendState(true);
  }else{
    MP.mode='check'; mpResetPositions(); mpSyncHUD();
    banner(t('matchStartBanner'),1150);
  }
  SFX.whistle();
}
function mpRestartRequest(){
  if(MP.role==='host'&&MP.count>=2) mpStartMatch(MP.count,MP.names,MP.chars);
  else banner(t('hostStartsRematch'),1200);
}
function mpPauseRequest(btn){
  if(MP.role!=='host'){ mpLeave(t('leftMatch')); return; }
  MP.paused=!MP.paused;
  btn.textContent=t(MP.paused?'resume':'pause');
  bgmRefresh();
  mpSendState(true);
}
function mpLeave(message){
  MP.active=false; MP.net.pred=null; mpNetShow(); MP.role=null; MP.started=false; MP.mode='lobby'; MP.chars=[];
  mpCloseTransport();
  document.getElementById('btLobby').hidden=true;
  document.getElementById('over').hidden=true;
  document.getElementById('overlay').hidden=false;
  adRefresh();
  el.scoreCpu.style.fontSize='';
  document.querySelector('#cardCpu .tname').textContent=t('cpu');
  GOAL=goalSetting; syncGoalUI();
  G=newGame(); resetPositions(); syncHUD(); bgmRefresh();
  if(message) banner(message,1800);
}
/* --- 部屋画面 --- */
var btDevices={};
function btSetStatus(text){ document.getElementById('btStatus').textContent=text; }
function btRenderPlayers(){
  var ul=document.getElementById('btPlayers');
  ul.innerHTML='';
  MP.names.forEach(function(n,i){
    var li=document.createElement('li');
    var ch=charById(i===MP.myId?myCharId:(MP.chars[i]||'usual'));
    li.textContent=(i===MP.myId?myDisplayName():displayName(n))+(i===0?t('hostSuffix'):'')+
      '　'+charNameNum(ch);
    ul.appendChild(li);
  });
  document.getElementById('btPlayersHead').hidden=MP.names.length===0;
  syncLobbyUI();
  var start=document.getElementById('btnBtStart');
  start.hidden=MP.role!=='host';
  var ready=MP.count>=2;
  for(var i=0;i<MP.count;i++) if(!MP.names[i]) ready=false; // 枠の空きがある間は始めない
  start.disabled=!ready;
  start.textContent=!ready?t('waitingPlayers'):t('startCount',{n:MP.count});
}
function btRenderDevices(){
  var box=document.getElementById('btDevices');
  box.innerHTML='';
  Object.keys(btDevices).forEach(function(addr){
    var d=btDevices[addr];
    var b=document.createElement('button');
    b.type='button';
    b.textContent=t('connectTo',{name:d.name||t('unnamedPhone')});
    b.addEventListener('click',function(){
      btSetStatus(t('connecting'));
      if(window.AndroidBt&&AndroidBt.connect) AndroidBt.connect(addr);
    });
    box.appendChild(b);
  });
}
var lobbyOnline=false;
/* ロビーの状態表示（v3.9）: 部屋を作る／参加する前は名前欄・手順・作成/参加UI、
   待機中（作成後・参加後）は部屋コード・参加者・開始/キャンセルのみ。
   ホストが自分のコードを入力できてしまうような表示はしない。 */
function syncLobbyUI(){
  var waiting=!!MP.active;
  document.getElementById('onlineBox').hidden=!lobbyOnline||waiting;
  document.getElementById('btBox').hidden=lobbyOnline||waiting;
  document.getElementById('lobbySteps').hidden=waiting;
  document.getElementById('lobbyPlayerName').hidden=waiting;
  var disp=document.getElementById('lobbyNameDisplay');
  disp.hidden=!waiting; disp.textContent=myDisplayName();
  document.getElementById('btDevices').hidden=
    lobbyOnline||!waiting||MP.role!=='guest'||MP.names.length>0;
}
function syncLobbySteps(){
  var box=document.getElementById('lobbySteps'); if(!box) return;
  box.innerHTML=STRINGS[LANG][lobbyOnline?'onlineSteps':'btSteps'].map(function(x){
    return '<li>'+x+'</li>'; }).join('');
}
function showRoomCode(code){
  var box=document.getElementById('roomCodeBox'); if(!box) return;
  document.getElementById('roomCodeBig').textContent=code;
  box.hidden=!code;
}
function openLobby(online){
  lobbyOnline=online;
  document.getElementById('btLobby').hidden=false;
  document.getElementById('lobbyTitle').textContent=t(online?'onlineTitle':'btTitle');
  showRoomCode('');
  syncLobbySteps(); syncNameUI(); syncLobbyUI();   // 保存済みの名前をロビー欄に初期表示
}
function copyRoomCode(){
  var code=document.getElementById('roomCodeBig').textContent;
  function done(ok){ btSetStatus(t(ok?'copied':'copyFail')); }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(code).then(function(){ done(true); },
      function(){ done(false); });
  }else{
    var ta=document.createElement('textarea');
    ta.value=code; document.body.appendChild(ta); ta.select();
    var ok=false;
    try{ ok=document.execCommand('copy'); }catch(e){ ok=false; }
    ta.remove(); done(ok);
  }
}
document.getElementById('btnCopyCode').addEventListener('click',copyRoomCode);
document.getElementById('btnShareCode').addEventListener('click',function(){
  var code=document.getElementById('roomCodeBig').textContent;
  if(navigator.share){
    navigator.share({text:t('shareText',{code:code})}).catch(function(){ /* 共有をやめただけ */ });
  }else copyRoomCode();
});
document.getElementById('btnBt').addEventListener('click',function(){
  audio();
  openLobby(false);
  btSetStatus('');
  btDevices={}; btRenderDevices(); btRenderPlayers();
});
document.getElementById('btnBtHost').addEventListener('click',function(){
  if(!window.AndroidBt){ btSetStatus(t('btUnavailable')); return; }
  MP.active=true; MP.role='host'; MP.transport='bt'; MP.myId=0; MP.count=1;
  GOAL=goalSetting; syncGoalUI();
  MP.names=[myDisplayName()]; btRenderPlayers();
  btSetStatus(t('creatingRoom'));
  AndroidBt.host();
});
document.getElementById('btnBtJoin').addEventListener('click',function(){
  if(!window.AndroidBt){ btSetStatus(t('btUnavailable')); return; }
  MP.active=true; MP.role='guest'; MP.transport='bt'; MP.count=0; MP.names=[]; btRenderPlayers();
  btDevices={}; btRenderDevices();
  btSetStatus(t('searching'));
  AndroidBt.scan();
});
document.getElementById('btnBtStart').addEventListener('click',function(){
  if(MP.role!=='host'||MP.count<2) return;
  for(var i=0;i<MP.count;i++) if(!MP.names[i]) return;
  mpStartMatch(MP.count,MP.names);
});
document.getElementById('btnBtClose').addEventListener('click',function(){
  if(MP.started) mpLeave(t('leftMatch'));
  else{
    MP.active=false; MP.role=null;
    mpCloseTransport();
    showRoomCode('');
    document.getElementById('btLobby').hidden=true;
  }
});
/* Android側からの通知と、相手からのメッセージ */
window.__btEvent=function(type,json){
  var d={};
  try{ d=JSON.parse(json||'{}'); }catch(e){ /* ignore */ }
  if(type==='device'){
    if(d.address){ btDevices[d.address]=d; btRenderDevices(); }
  }else if(type==='status'){
    btSetStatus(d.key?t(d.key):(d.message||''));
  }else if(type==='error'){
    btSetStatus(d.key?t(d.key):(d.message||t('connectFail')));
  }else if(type==='peerJoined'){
    // ホスト側: ゲストが来た。番号（オンラインは枠番号＝選手番号）と参加者一覧を渡す
    var id=(typeof d.id==='number')?d.id:MP.count;
    if(id<1||id>2||MP.names[id]) return;
    MP.names[id]=cleanPlayerName(d.name)||('相手'+id);
    MP.chars[0]=myCharId;
    MP.chars[id]=validCharId(d.char);
    MP.count=Math.min(3,Math.max(MP.count,id+1));
    btRenderPlayers();
    btSetStatus(t(MP.count<3?'gatheredMore':'gathered',{n:MP.count}));
    mpSendTo(d.peer,{t:'welcome',id:id,count:MP.count,names:MP.names,chars:MP.chars,goal:goalSetting});
    mpSend({t:'chars',chars:MP.chars,names:MP.names,count:MP.count});
  }else if(type==='connected'){
    btSetStatus(t('connectedWaitHost'));
    mpSend({t:'hello',char:myCharId,name:myDisplayName()});
  }else if(type==='peerLeft'||type==='disconnected'){
    if(MP.started) mpLeave(t('peerLeftMatch'));
    else if(typeof d.id==='number'&&MP.names[d.id]){
      delete MP.names[d.id];
      delete MP.chars[d.id];
      MP.count=1;
      for(var i=1;i<3;i++) if(MP.names[i]) MP.count=i+1;
      btRenderPlayers();
      btSetStatus(t('peerLeftWait'));
    }else{
      btSetStatus(t('disconnectedRetry'));
      if(MP.role==='guest'){ MP.active=false; MP.role=null; btRenderPlayers(); }
    }
  }else if(type==='message'){
    var m={};
    try{ m=JSON.parse(d.data||'{}'); }catch(e){ return; }
    mpOnMessage(m,d.from);
  }
};
function mpOnMessage(m,from){
  if(MP.role==='host'){
    var id=(typeof from==='number')?from:1;
    if(m.t==='input'){
      var inp=MP.inputs[id]||(MP.inputs[id]={x:0,y:0,mag:0});
      inp.x=m.x||0; inp.y=m.y||0; inp.mag=clamp(m.mag||0,0,1);
      if(m.n) MP.lastInputSeq[id]=m.n;
      MP.lastInputAt[id]=performance.now();
    }else if(m.t==='action'){
      if(m.n) MP.lastInputSeq[id]=m.n;
      MP.lastInputAt[id]=performance.now();
      mpAction(id,m.a||'');
    }else if(m.t==='ping'){
      MP.lastInputAt[id]=performance.now();
      mpSendState(true);
    }else if(m.t==='hello'){
      MP.chars[0]=myCharId;
      MP.chars[id]=validCharId(m.char);
      if(cleanPlayerName(m.name)) MP.names[id]=cleanPlayerName(m.name);
      MP.names[0]=myDisplayName();
      applyMpChars(); btRenderPlayers();
      mpSend({t:'chars',chars:MP.chars,names:MP.names,count:MP.count});
      if(MP.started) mpSendState(true);
    }
  }else if(MP.role==='guest'){
    if(m.t==='welcome'){
      MP.myId=m.id; MP.count=m.count; MP.names=m.names||[];
      if(Array.isArray(m.chars)) MP.chars=m.chars.map(validCharId);
      MP.chars[MP.myId]=myCharId;
      MP.names[MP.myId]=myDisplayName();
      applyHostGoal(m.goal);
      btRenderPlayers();
      btSetStatus(t('joinedRoomWait'));
      mpSend({t:'hello',char:myCharId,name:myDisplayName()});
    }else if(m.t==='chars'){
      if(Array.isArray(m.chars)) MP.chars=m.chars.map(validCharId);
      if(Array.isArray(m.names)) MP.names=m.names;
      if(m.count) MP.count=m.count;
      MP.chars[MP.myId]=myCharId;
      MP.names[MP.myId]=myDisplayName();
      applyMpChars(); btRenderPlayers();
    }else if(m.t==='start'){
      if(MP.transport==='online'&&OnlineLink.slot) MP.myId=OnlineLink.slot;
      MP.started=true; MP.lastStateAt=performance.now();
      applyHostGoal(m.goal);
      mpStartMatch(m.count,m.names||[],m.chars);
    }else if(m.t==='state'){
      if(MP.transport==='online'&&OnlineLink.slot) MP.myId=OnlineLink.slot;
      mpApplyState(m);
    }else if(m.t==='banner'){
      banner(t('offenseOf',{name:mpName(m.poss||0)}),1150);
    }
  }
}

/* --- オンライン対戦（Firebase Realtime Database REST/SSE） ---
   Play Gamesのリアルタイム対戦APIは2020-03-31に終了し新規利用不可のため、
   Googleが代替として案内するFirebase Realtime Databaseを使う設計。
   ONLINE_CONFIG が空ならボタン自体を表示しない（未設定で誤動作させない）。
   部屋コード6桁、ホスト判定、2〜3人（攻撃1人・守備最大2人）。
   交代ルールはBluetoothと同じ（スティール／ブロックは止めた本人、
   それ以外は順番。2人の得点だけ得点者が続ける）。
   データ配置: /rooms/{code}/meta, guests/{1|2}（枠＝選手番号）,
   down（全員宛て）, down{1|2}（個別宛て＝welcome等）,
   up{1|2}（各ゲスト→ホスト）。Bluetooth対戦は従来どおり。 */
var ONLINE_CONFIG={databaseURL:'https://the-basketball-k3286-default-rtdb.asia-southeast1.firebasedatabase.app',apiKey:'AIzaSyBvctcEaUht807qZ2-g4jZCSfqZN8XT7rw'};
var OnlineLink={
  code:'',token:'',uid:'',seqBy:{},lastSeq:{},sources:[],closed:true,
  queues:{},inflight:{},listenGen:0,
  slot:0,joinedSlots:{}, // guest: 自分の枠 / host: 参加済みの枠
  configured:function(){ return !!(ONLINE_CONFIG.databaseURL&&ONLINE_CONFIG.apiKey); },
  base:function(){ return ONLINE_CONFIG.databaseURL.replace(/\/$/,''); },
  auth:function(){
    if(this.token) return Promise.resolve(this.token);
    var self=this;
    return fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+
      encodeURIComponent(ONLINE_CONFIG.apiKey),{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})})
      .then(function(r){ if(!r.ok) throw new Error('auth'); return r.json(); })
      .then(function(d){ self.token=d.idToken; self.uid=d.localId; return self.token; });
  },
  req:function(method,path,body){
    var self=this;
    return this.auth().then(function(t){
      return fetch(self.base()+path+'.json?auth='+encodeURIComponent(t),{
        method:method,headers:{'Content-Type':'application/json'},
        body:body===undefined?undefined:JSON.stringify(body)});
    }).then(function(r){ if(!r.ok) throw new Error('db '+r.status); return r.json(); });
  },
  listenSpecs:[],
  listen:function(path,onValue,remember){
    var self=this;
    if(remember!==false) this.listenSpecs.push({path:path,onValue:onValue});
    var gen=this.listenGen;
    this.auth().then(function(t){
      if(self.closed||gen!==self.listenGen) return;
      var es=new EventSource(self.base()+path+'.json?auth='+encodeURIComponent(t));
      self.sources.push(es);
      ['put','patch'].forEach(function(ev){
        es.addEventListener(ev,function(e){
          try{ var d=JSON.parse(e.data); onValue(d.data,d.path); }catch(_){ }
        });
      });
      es.onerror=function(){ if(!self.closed) btSetStatus(t('onlineUnstable')); };
    }).catch(function(){ btSetStatus(t('onlineConnectFail')); });
  },
  closeSources:function(){
    this.listenGen++;
    this.sources.forEach(function(es){ try{es.close();}catch(_){} });
    this.sources=[];
  },
  // 受信が止まったときの張り直し（同じ購読を新しい接続で開き直す）
  relisten:function(){
    if(this.closed||!this.code) return;
    var specs=this.listenSpecs.slice();
    this.closeSources();
    var self=this;
    specs.forEach(function(sp){ self.listen(sp.path,sp.onValue,false); });
  },
  makeCode:function(){
    var c=''; for(var i=0;i<6;i++) c+=Math.floor(Math.random()*10); return c;
  },
  host:function(){
    var self=this; this.closeSources(); this.listenSpecs=[];
    this.closed=false; this.code=this.makeCode();
    this.seqBy={}; this.lastSeq={}; this.slot=0; this.joinedSlots={};
    this.queues={}; this.inflight={};
    btSetStatus(t('creatingCode'));
    this.req('PUT','/rooms/'+this.code,
      {meta:{host:this.uid,goal:goalSetting,created:Date.now()},guests:null})
    .then(function(){
      btSetStatus(t('codeIs',{code:self.code})); showRoomCode(self.code);
      [1,2].forEach(function(slot){
        self.listen('/rooms/'+self.code+'/guests/'+slot,function(v){
          if(v&&v.uid&&!self.joinedSlots[slot]){
            self.joinedSlots[slot]=v.uid;
            window.__btEvent('peerJoined',JSON.stringify(
              {name:v.name||('オンラインの相手'+slot),peer:slot,id:slot,char:v.char}));
          }else if(!v&&self.joinedSlots[slot]){
            delete self.joinedSlots[slot];
            window.__btEvent('peerLeft',JSON.stringify({id:slot}));
          }
        });
        self.listen('/rooms/'+self.code+'/up'+slot,function(v){ self.onMessage(v,slot); });
      });
    }).catch(function(){
      btSetStatus(t('roomCreateFail'));
      MP.active=false; MP.role=null; showRoomCode(''); btRenderPlayers();
    });
  },
  join:function(code){
    var self=this; this.closeSources(); this.listenSpecs=[];
    this.closed=false; this.code=code;
    this.seqBy={}; this.lastSeq={}; this.slot=0;
    this.queues={}; this.inflight={};
    btSetStatus(t('joiningRoom',{code:code}));
    this.req('GET','/rooms/'+code+'/meta').then(function(meta){
      if(!meta) throw new Error('no room');
      return self.claimSlot(code);
    }).then(function(slot){
      self.slot=slot;
      btSetStatus(t('connectedWaitHost'));
      self.listen('/rooms/'+code+'/down',function(v){ self.onMessage(v,0); });
      self.listen('/rooms/'+code+'/down'+slot,function(v){ self.onMessage(v,0); });
    }).catch(function(e){
      btSetStatus(t(e&&e.message==='full'?'roomFull':'roomNotFound'));
      MP.active=false; MP.role=null; btRenderPlayers();
    });
  },
  // 空き枠（1→2の順）を取る。書き込み後に読み戻して自分のuidか確かめる
  // （同時参加で上書きされたら、もう一方の枠を試す）。
  claimSlot:function(code){
    var self=this;
    return this.req('GET','/rooms/'+code+'/guests').then(function(guests){
      guests=guests||{};
      var free=[1,2].filter(function(s){ return !(guests[s]&&guests[s].uid); });
      if(!free.length) throw new Error('full');
      var trySlot=function(i){
        if(i>=free.length) throw new Error('full');
        var slot=free[i];
        return self.req('PUT','/rooms/'+code+'/guests/'+slot,
          {uid:self.uid,joined:Date.now(),char:myCharId,name:myDisplayName()})
        .then(function(){ return self.req('GET','/rooms/'+code+'/guests/'+slot); })
        .then(function(v){
          if(v&&v.uid===self.uid) return slot;
          return trySlot(i+1);
        });
      };
      return trySlot(0);
    });
  },
  onMessage:function(v,from){
    if(!v||typeof v!=='object'||!v.msg) return;
    var ch=v.ch||'';
    if(v.seq!==undefined){ if(this.lastSeq[ch]>=v.seq) return; this.lastSeq[ch]=v.seq; }
    mpOnMessage(v.msg,from);
  },
  // peer指定あり＝その選手だけに届く個別宛て（welcome等）。なし＝全員宛て。
  // state/inputは最新だけが意味を持つため、書き込み完了を待たず最大2件まで（v4.6）
  // 並行送信する（1件ずつ直列だと往復遅延がそのまま更新間隔になり、
  // 相手がカクカクする。古いseqは受信側で捨てられる）。
  // action/start/banner等のイベントは別seq空間（ch末尾e）で直列送信し、
  // state/inputに追い越されて捨てられないようにする。
  // 旧版も受信時にenvelopeのchでseqを分けて判定するため互換性は保たれる。
  send:function(obj,peer){
    if(this.closed||!this.code) return;
    var path=MP.role==='host'
      ? (peer?'down'+peer:'down')
      : 'up'+(this.slot||MP.myId||1);
    var stream=(obj.t==='state'||obj.t==='input');
    var ch=stream?path:path+'e';
    var q=this.queues[ch]||(this.queues[ch]=[]);
    if(stream){
      for(var i=q.length-1;i>=0;i--)
        if(q[i].obj.t===obj.t){ q.splice(i,1); MP.net.drop++; }
    }
    q.push({obj:obj,path:path,at:performance.now()});
    this.pump(ch);
  },
  pump:function(ch){
    if(this.closed) return;
    var q=this.queues[ch];
    if(!q) return;
    var limit=(ch.slice(-1)==='e')?1:2;
    var self=this;
    while(q.length&&(this.inflight[ch]||0)<limit){
      var item=q.shift();
      if(item.at) MP.net.queue=mpNetEma(MP.net.queue,performance.now()-item.at);
      this.inflight[ch]=(this.inflight[ch]||0)+1;
      var seq=(this.seqBy[ch]=(this.seqBy[ch]||0)+1);
      (function(ch2,path,seq2,obj){
        var putAt=performance.now();
        self.req('PUT','/rooms/'+self.code+'/'+path,
          {seq:seq2,from:MP.role,ch:ch2,msg:obj})
        .catch(function(){ /* 次の定期送信で回復する */ })
        .then(function(){
          MP.net.put=mpNetEma(MP.net.put,performance.now()-putAt);
          self.inflight[ch2]--;
          self.pump(ch2);
        });
      })(ch,item.path,seq,item.obj);
    }
  },
  close:function(){
    this.closed=true;
    this.closeSources();
    this.listenSpecs=[]; this.queues={}; this.inflight={};
    if(this.code&&MP.role==='guest'&&this.slot)
      this.req('DELETE','/rooms/'+this.code+'/guests/'+this.slot).catch(function(){});
    if(this.code&&MP.role==='host')
      this.req('DELETE','/rooms/'+this.code).catch(function(){});
    this.code=''; this.slot=0; this.joinedSlots={};
  }
};
(function(){
  var btn=document.getElementById('btnOnline');
  if(!btn) return;
  if(!OnlineLink.configured()){ btn.hidden=true; return; }
  btn.hidden=false;
  btn.addEventListener('click',function(){
    audio();
    openLobby(true);
    btSetStatus('');
    btDevices={}; btRenderDevices(); MP.names=[]; btRenderPlayers();
  });
  document.getElementById('btnOnlineHost').addEventListener('click',function(){
    MP.active=true; MP.role='host'; MP.transport='online'; MP.myId=0; MP.count=1;
    GOAL=goalSetting; syncGoalUI(); MP.names=[myDisplayName()]; btRenderPlayers();
    OnlineLink.host();
  });
  document.getElementById('btnOnlineJoin').addEventListener('click',function(){
    var code=(document.getElementById('onlineCode').value||'').replace(/\D/g,'');
    if(code.length!==6){ btSetStatus(t('codeDigits')); return; }
    MP.active=true; MP.role='guest'; MP.transport='online'; MP.count=0; MP.names=[]; btRenderPlayers();
    OnlineLink.join(code);
  });
})();

/* レンダーテスト用フック */
window.__online={link:OnlineLink,config:ONLINE_CONFIG};
window.__mp={
  state:function(){ return {active:MP.active,role:MP.role,myId:MP.myId,
    count:MP.count,transport:MP.transport,mode:MP.mode,poss:MP.poss,scores:MP.scores.slice(),goal:GOAL,goalSetting:goalSetting,
    clock:Math.round(MP.clock),names:MP.names.slice(),chars:MP.chars.slice(),
    playerChars:MP.players.map(function(p){ return p.charId; }),
    players:MP.players.map(function(p){ return {x:Math.round(p.x),y:Math.round(p.y),
      pose:p.pose,fallen:p.fallen>0}; })}; },
  hostStart:function(count){ MP.active=true; MP.role='host'; MP.myId=0;
    MP.names=['あなた','相手1','相手2'].slice(0,count);
    MP.chars=['usual','usual','usual'].slice(0,count);
    mpStartMatch(count,MP.names,MP.chars); },
  setupOnline:function(role,count){ MP.active=true; MP.role=role; MP.transport='online';
    MP.myId=role==='host'?0:MP.myId; MP.count=count; MP.started=false;
    MP.names=['プレイヤー1','オンラインの相手1','オンラインの相手2'].slice(0,count);
    btRenderPlayers(); },
  action:mpAction,
  checkWin:mpCheckWin,
  setInput:function(id,x,y,mag){ MP.inputs[id]={x:x,y:y,mag:mag}; },
  setPlayer:function(id,x,y){ var p=MP.players[id]; if(p){ p.x=x; p.y=y; } },
  forceScore:function(id,pts){ MP.poss=id; MP.mode='play'; mpScore(pts,false);
    mpEndPossessionFor('score',id,0.01); },
  endFor:function(kind,actor){ MP.mode='play'; mpEndPossessionFor(kind,actor,0.01); },
  nextPossession:mpNextPossession,
  applyState:mpApplyState,
  snapshotPeriodic:function(){ var keep=MP.role; MP.role='host';
    var out=null; var old=window.AndroidBt;
    window.AndroidBt={send:function(s){ out=JSON.parse(s); }};
    mpSendState(false); window.AndroidBt=old; MP.role=keep; return out; },
  interp:function(){ return {delay:mpInterpDelay(),snapshots:MP.snapshots.length,snapEma:Math.round(MP.snapEma)}; },
  net:function(){ return {gap:Math.round(MP.snapEma),put:Math.round(MP.net.put),
    reflect:Math.round(MP.net.reflect),queue:Math.round(MP.net.queue),drop:MP.net.drop,pred:MP.net.pred?MP.net.pred.pose:null,
    stat:(document.getElementById('netStat')||{}).textContent||'',
    statHidden:!!(document.getElementById('netStat')||{}).hidden}; },
  localAction:mpLocalAction, guestUpdate:mpGuestUpdate,
  setModePoss:function(mode,poss){ MP.mode=mode; MP.poss=poss; MP.started=true; },
  lerp:mpLerpSnapPos, sample:mpSampleSnapshots,
  snapshot:function(){ var keep=MP.role; MP.role='host';
    var out=null; var old=window.AndroidBt;
    window.AndroidBt={send:function(s){ out=JSON.parse(s); }};
    mpSendState(true); window.AndroidBt=old; MP.role=keep; return out; }
};
