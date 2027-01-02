# ザ・バスケ

[English README](README.en.md)

バスケットボール1on1ゲームアプリ。選手を指で動かしてCPUと対戦します。
近くのスマホ同士のBluetooth対戦（2〜3人）と、離れた人との
オンライン対戦（2〜3人、部屋コード方式）もできます。

- パッケージ名: `jp.k3286.thebasketball`
- 現在のバージョン: 5.5（versionCode 46、2027-01-02本番公開済み。Bluetooth対戦のモッサリ感対策＝補間遅延と相手表示の平滑を受信安定度で適応化し、ホスト側の入力平滑と自キャラ修正を高速化。旧版相手・オンライン対戦は変更なし。既存アプリと同じタッチ必須宣言も追加）。5.4はBluetooth対戦の追加改善＝新版同士では状態・入力・操作を圧縮形式で送り（状態は約7割小さい）、状態送信を約60回/秒・入力送信を変化時8msに細かくし、操作の結果は即時送信、補間遅延の下限も短縮。旧版の相手には従来形式・従来頻度のまま。オンライン対戦は変更なし。その前は5.3（versionCode 44、2026-12-30 17:00本番公開済み。Bluetooth対戦でゲスト側の相手の動きがカクカクする問題への対策＝到着遅れのピークに合わせて補間の余裕を決め、余裕の増やし方を速くし、相手の表示位置を滑らかに寄せ、状態が途絶えたときの予測を少し長く緩やかに）。その前は5.2（versionCode 43、2026-12-30公開。ダンクの跳躍を+40%高くし、スリーポイント成功で爆発エフェクト＋爆発音、ブロックで「バコーン」、ダンクで「ドーン！」の衝撃エフェクト＋音、アンクルブレイクで歓声を追加。オンライン／Bluetooth対戦でも相手側に同じ演出が表示されます）。その前は5.1（versionCode 42、2026-12-30公開。ダンク片手／両手ランダム＋対戦補間強化）。その前は5.0（versionCode 41、2026-12-27 12:34公開（完全公開、100%、176か国/地域）。オンライン対戦の試合が始まらない問題の修正（v4.9分）と、Bluetooth対戦の動き改善＝状態送信を40回/秒にし、ゲストは到着時刻ではなくホストの送信時刻の間隔で補間、入力送信を細かく、ホスト側の入力の寄せを速く、Bluetoothでも通信表示）。v4.9（versionCode 40、オンライン対戦でゲスト側の試合が始まらない問題の修正）は2026-12-27 12:04に本番公開済み（完全公開、100%、176か国/地域）。v4.8（versionCode 39、オンライン対戦で新版同士はWebRTCで端末同士を直接接続（状態/入力は低遅延チャネル、開始・得点等のイベントは信頼性チャネル＋Firebase二重送信で重複排除）。直接接続できない・切断した場合は自動でFirebase常時接続（さらにREST）へ戻り、旧版相手とは従来どおり対戦可能。Firebase経由時は送信を実効に合わせて間引き（状態約15回/秒・入力変化時40ms・同時1件で最新だけ）予測も少し強化。通信表示は直接接続時にP2Pと表示。長いプレイヤー名がスコア表示からはみ出す問題も修正。2026-12-27本番公開済み（100%、176か国/地域）。v4.7（versionCode 38、オンライン対戦をFirebase常時接続（公式SDK/WebSocket、同梱・オンライン利用時のみ遅延読み込み）へ切り替え、REST往復2回分の遅れを削減。状態送信約30回/秒・入力変化時20msへ復帰、補間遅延の下限も短縮。データ配置と封筒形式は旧版と同一のため旧版相手とも対戦可能で、SDK失敗時は従来REST方式へ自動フォールバック。切断時は部屋/枠を自動削除、退出後は接続を休止。Bluetooth対戦は従来どおり。2026-12-26本番公開済み（100%、176か国/地域）。v4.6（versionCode 37、オンライン対戦の送信量を通信の実効に合わせる改善＝状態送信約30→約15回/秒・入力変化時20→40ms・同時送信3→2件で、送りすぎによる破棄と待ちを減らす。通信表示にキュー待ち（待）と破棄数（棄）を追加。Bluetooth対戦は従来どおり。2026-12-26本番公開済み（100%、176か国/地域）。v4.5（versionCode 36、オンライン対戦でゲスト側の移動がカクカクする問題への対策＝シュート／ダンク中も守備側が先行移動、ドリブル技・ブロック・スティール等の見た目先行表示、自キャラ位置修正を進行方向は弱く・横ずれは強く・修正速度に上限、バースト受信時の補間跳び／NaN対策、通信状態の小さな表示（受信間隔／PUT／入力→反映）。2026-12-25本番公開済み。v4.4は試合終了画面で固まることがある問題への対策＝広告表示の通知をフレーム処理の外へずらして集約、画面リサイズを1フレーム1回に集約、BGM停止時のシーク廃止と停止処理の一度だけ化、終了処理の一度だけ化。v4.3のBGMを通常＝ヒップホップ、リーチ＝疾走感ロック、両者リーチ＝同じリフを180BPMでさらに熱くした声なし3曲に差し替え、合計約0.72MBへ軽量化。v4.2の描画まわりのメモリ・割り当て改善＝コート外背景の無駄な全面塗りを廃止、HUD・ボタン表示は変化時のみ更新、描画・補間・入力のオブジェクト再利用、効果音ノイズバッファとBGMの遅延読み込み。v4.1の対戦・CPU戦の滑らかさ追加改善＝静的コートのプリレンダーで描画負荷を削減、シミュレーションのサブステップ化でフレーム間隔のばらつきに強く、状態送信約30回/秒・入力送信の高速化、補間遅延を短く、自分の選手の寄せ先を速度で先読み。v4.0のオンライン／Bluetooth対戦の滑らかさ改善＝状態・入力の並行送信、受信間隔に適応する補間遅延、速度つき単調エルミート補間、入力送信の間引きとBluetooth送信の並行化・滞留破棄を含む。v3.9のプレイヤー名の入力欄を対戦ロビー（オンライン／Bluetooth）の先頭に置き、部屋を作る／参加する流れの中で入れられるように。作成後・参加後の待機中は作成ボタン・コード入力欄・参加ボタンを隠し、部屋コード・参加者・開始/キャンセルのみ表示。ロビー全体の要素は一段小さく均等な間隔に整えた。v3.8の対戦ロビーの余白拡大・部屋コード入力/表示の大型化・プレイヤー名（10文字まで、未入力ならキャラクター名、対戦相手にも表示）を含む。v3.7は設定画面の音ボタンの項目名「音」を削除（ボタン側の「音 ON/OFF」表記のみに）＋キャラクター名を変更（りょうた 7／マーカス 23／ルーカス 1／ゾルグ 99／チャーリー 36）＋テーマカラーを抑えめに（飛沫・ハーフトーンを弱く、差し色は控えめ、主役は落ち着いたオレンジ／アンバー）。v3.6の全体をヒップホップ／ストリートバスケ風テーマに（アスファルト背景・ハーフトーン・スプレー飛沫・ステッカー風太縁と強い影・グラフィティ風タイトル・傾いたラベル。配置と操作は不変）＋設定画面をスコアシート式に＝設定項目（音・言語・広告プライバシー）の下に「アプリ情報」行リスト（バージョン／遊び方／プライバシーポリシー／フィードバックを送る／更新を確認する）、開始画面下部は設定/終了の2つ。v3.5の試合画面以外のUI整理＝開始画面（大きな試合開始・キャラプレビュー・難易度/点数チップ・対戦まとめ・設定/終了）、試合終了画面（もう一回/メニューへ戻る/アプリを終了）、キャラクター選択（左右切替・ドット・決定/戻る）、対戦待ち（手順表示・大きな部屋コード・コピー/共有）、遊び方と設定の分離。試合画面は変更なし。v4.3は2026-12-25 06:01に本番公開済み（100%、176か国/地域。v4.0〜v4.2の滑らかさ・メモリ改善とBGM差し替えを含む）。v3.9は2026-12-24 19:20に本番公開済み。v3.7は2026-12-24 16:27に本番公開済み。v3.3はEEA・英国・スイス向け広告同意（UMP SDK）と米国州法オプトアウト対応＝同意できるまで広告を初期化・要求しない、設定画面から同意変更可能。v3.2の英語対応＝端末言語で自動切替＋設定で手動切替、UI小整理、リファクタリングを含む。v3.1のボールの継ぎ目を本物のバスケットボールの配置＝横一直線・縦の線・左右の曲線に修正、大きさと質感はそのまま。v3.0のキャラクター選択＝りょうた 7・マーカス 23・ルーカス 1・ゾルグ 99・チャーリー 36、対戦相手にも自分の姿が見える／質感のあるボール、v2.9の対戦の滑らかさ改善＝ゲスト側の補間描画・状態送信頻度アップ・ホスト側の入力平滑化を含む。v2.8で実機対戦確認済み。v3.3は2026-12-24 06:57に本番公開済み、100%、176か国/地域）
- 英語対応: v3.2でアプリ内を日本語／英語切替にしました（端末言語で自動判定、設定画面で手動切替も可能）。
  英語ストア文案は `store-assets/store-listing-en.md`、英語の遊び方は
  `docs/help-en.html`（日本語版 `docs/help.html` と対）、英語プライバシー
  ポリシーは `docs/privacy-policy-en.html`、配信国を広げる準備の調査は
  `store-assets/overseas-distribution-checklist.md` にまとめています。
  v3.3（versionCode 24）は英語掲載情報・英語スクリーンショット・
  176の国／地域（ベトナム・ブラジル除外）への配信設定と合わせて
  2026-12-24 06:57に本番公開済み（100%）
- キャラクター: 開始画面のキャラクター表示（「タップでキャラクター変更」）をタップして選択し、次回も覚えます。CPUは自分と違うキャラクターがランダムに付きます。Bluetooth対戦・オンライン対戦では各自の選択が同期され、相手の画面にもその姿で表示されます（旧バージョンの相手は「りょうた」の姿で表示）。実在チームのロゴ・名前は使わず、ユニフォームの色の雰囲気だけ寄せています
- 構成: 単一Activity + WebView（既存アプリと同じ方式）。ゲーム本体は
  `app/src/main/assets/app/` のHTML/CSS/JS
- 広告: Google AdMob のバナー広告を、開始画面と試合終了画面の下部に
  だけ表示します（ゲーム画面には出しません）。アプリID
  `ca-app-pub-9693378212132122~9025555618`、バナーユニット
  `ca-app-pub-9693378212132122/8694703927`。本番公開済みのため、
  AdMob のストア連携は2026-12-24に完了し、同日に審査承認・広告配信制限解除済みです。
  デバッグビルドではテスト
  ユニットを使います。広告の読み込みに失敗してもゲームは止まりません。
  EEA・英国・スイス向けの同意と米国州法のオプトアウトは UMP SDK で扱い、
  同意状態が広告要求を満たすまでは広告SDKの初期化も広告要求もしません。
  同意の変更入口が必要な地域では、設定画面に
  「広告のプライバシー設定」ボタンが出ます。同意フォームの文面・表示地域は
  AdMob の「プライバシーとメッセージ」側で設定します
- Bluetooth対戦: 近くの端末2〜3台で対戦（オフェンス1人・ディフェンス最大2人）。
  接続は `BluetoothLink.kt`（RFCOMM）、試合の判定はホスト側JS。
  Bluetoothの許可がなくても1人プレイはそのまま遊べます
- オンライン対戦: Firebase Realtime Database（Spark無料、匿名ログイン、公式SDK常時接続）経由で
  離れた人と2〜3人対戦。部屋コード6桁、判定はホスト側JS、交代ルールは
  Bluetoothと同じ（スティール／ブロックは止めた本人、それ以外は順番）。
  送信するのは試合状態・操作・匿名IDのみ。詳細は
  `docs/online-multiplayer-plan.md`
- BGM: 試合中のみ再生（開始画面では鳴りません）。通常はヒップホップ、
  どちらかが先取まであと1点（リーチ）で疾走感ロック、
  両者リーチで同じリフを速く熱くした版にクロスフェードで
  切り替わります（声はなし）。音源は96kbpsの短いループで
  `app/src/main/assets/app/bgm/` に同梱（自作シンセサイズ、
  差し替え・生成スクリプトは `bgm-samples/make_bgm_v43.sh`）。「音 OFF」で効果音と一緒に
  止まり、一時停止・試合終了でも止まります。Bluetooth対戦でも
  各端末で鳴ります（同期はしません）

## 画面

| 開始画面（11点先取を選択） | キャラクター選択 | プレイ画面（11点先取・CPUはルーカス 1） |
|---|---|---|
| ![開始画面](docs/images/menu.png) | ![キャラクター選択](docs/images/character.png) | ![プレイ画面](docs/images/play.png) |

| Bluetooth対戦の部屋（3人） | Bluetooth対戦中（3人） | 遊び方 |
|---|---|---|
| ![Bluetooth対戦の部屋](docs/images/bluetooth.png) | ![Bluetooth対戦中](docs/images/bluetooth-play.png) | ![遊び方](docs/images/help/help.png) |

| 試合終了画面 | オンライン対戦の待ち画面 | 設定（アプリ情報） |
|---|---|---|
| ![試合終了画面](docs/images/gameover.png) | ![オンライン対戦の待ち画面](docs/images/lobby.png) | ![設定](docs/images/settings.png) |

| 開始画面（英語） |
|---|
| ![開始画面（英語）](docs/images/menu-en.png) |

## 遊び方

- 移動: 下のコントローラー左のジョイスティックをドラッグします
  （コートを指でドラッグしても動きます）。コートは縦横比を保ったまま
  画面幅いっぱいに大きく表示し、中央にドリブル4種（2×2）、
  右にシュート／フェイク（守備時はブロック／スティール）の丸ボタンを
  置いています
- 攻撃: 「シュート」でジャンプシュート、ゴール近くではダンク。
  ダンクは片手と両手の2パターンがあり、ダンクのたびにランダムに
  選ばれます。「フェイク」で相手を跳ばせると入りやすくなります
- ドリブル: クロスオーバー／レッグスルー／ビハインド／スピンの
  ボタンで技を出します。技ごとに腕・体の動きも変わります。
  相手が近いときにタイミングよく決まると
  アンクルブレイクが発生し、相手が転んでフリーになれます
- 守備: 選手は手を広げて守ります。「ブロック」は相手のシュートに
  合わせて、「スティール」は近づいてボールを狙います
- 得点・ミス・ブロック・スティールで攻守が交代します
- 14秒ショットクロック。先取点数は開始画面で5点・7点・11点から
  選べます（初期値11点、選択は保存して次回も覚えます）。
  難易度は やさしい／ふつう／つよい
- 得点は通常のシュート2点、3ポイントラインの外から3点、ダンク2点。
  ただし5点先取のときだけ、通常1点、ダンクとスリーが2点になります
  （Bluetooth対戦でもホストの点数設定に従います）
- Bluetooth対戦: 開始画面の「対戦（2〜3人）」の「Bluetooth」から、1台が
  「部屋を作る」、他の人は「部屋に参加する」でそのスマホを選びます。
  集まったらホストが「対戦を始める」を押します。先取点数は
  部屋を出した人（ホスト）の点数設定で試合し、ゲスト側にも
  設定が伝わって「○点先取」表示も合います。ブロックや
  スティールで止めた人が次のオフェンスで、それ以外（得点・
  ミス・時間切れ）は次の順番の人がオフェンスになります
  （2人対戦だけは、得点した人が次もオフェンスです）
- オンライン対戦: 開始画面の「対戦（2〜3人）」の「オンライン」から、1人が
  「オンラインの部屋を作る」で6桁の部屋コードを出し、他の人は
  コードを入力して参加します。集まったらホストが「対戦を始める」を
  押します。先取点数と交代ルールはBluetooth対戦と同じです。
  インターネット接続が必要です
- キャラクター: 開始画面のキャラクター表示をタップして、りょうた 7・マーカス 23・
  ルーカス 1・ゾルグ 99・チャーリー 36から選べます。選んだ姿は覚えていて、CPUは
  自分と違うキャラクターがランダムに付き、Bluetooth対戦・オンライン対戦
  でも相手にその姿で見えます
- 名前: 対戦ロビー（オンライン／Bluetooth）の先頭で名前（10文字まで）を入力でき、端末に保存されます。
  スコア表示と対戦の参加者一覧・試合中の表示に使われ、対戦相手にも
  その名前で見えます。未入力ならキャラクター名になります
- BGMはスコアで切り替わります（通常／リーチ＝先取まであと1点／両者リーチ）。
  「音 OFF」で効果音と一緒に止まります
- 設定画面の「アプリ情報」（スコアシートアプリと同じ行リスト形式）から、
  バージョン確認、遊び方、プライバシーポリシー、フィードバック送信
  （他アプリと同じフィードバックフォームが開きます）、更新の確認ができます
  （https://k3286.github.io/the-basketball/privacy-policy.html）。
  外部ページ版の遊び方は `docs/help.html`（英語版 `docs/help-en.html`）、
  英語プライバシーポリシーは `docs/privacy-policy-en.html` です
  （いずれもpush後にGitHub Pagesで公開）
- 開始画面と試合終了画面の下にバナー広告が表示されます
  （ゲーム中は表示されません）
- アプリを閉じるときは、開始画面下部か試合終了画面の「アプリを終了」を押し、
  確認ダイアログでOKを選びます（英語表示では「Exit」）
- 起動時に更新を確認し、新しい版があれば画面上部に知らせます
  （「Playで更新」でPlayのページへ。×で閉じるとその版は再表示しません）

## ビルド

Gradleは使わず手動ビルド（`~/TOOLS.md` 参照）。

```sh
./build.sh
```

`the-basketball-v<versionCode>.apk`（デバッグ署名）と、Play提出用の
`the-basketball-v<versionCode>.aab`（upload鍵署名）ができます。
配布はPlayトラック（内部テスト等）経由が原則で、ファイルサーバーへは上げません。

アイコンはバトル感のあるダンク対ブロックの絵（真剣な目つき）で、
`make_icon.py` が元画像から各サイズを生成します。

## テスト

```sh
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_ads.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_ball.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_bgm.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_bluetooth.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_buttons.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_cardfit.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_character.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_consent.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_controller.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_crash_guard.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_dribble_pose.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_goal.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_mp_sync.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_online.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_prototype.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_rotation.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_scoring.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_update.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_refactor.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_i18n.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_exit.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_ui35.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_settings36.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_lobby38.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_smooth40.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_smooth41.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_memory42.mjs
```

Bluetooth対戦・オンライン対戦のテストは通信をモックしたもので、
実機2〜3台での接続確認は別途必要です（Firebaseへの匿名認証・
部屋作成／参加・メッセージ往復は実サービスで疎通確認済み）。

スマホ幅360pxとタブレット幅820pxの両方で確認します。

## 更新のお知らせ（version.json）

他アプリと同じ方式です。アプリは起動時に
`https://k3286.github.io/the-basketball/version.json`
（このリポジトリの `docs/version.json`、GitHub Pagesで公開）を取得し、
自分の versionCode より新しい版があれば知らせます。

- `docs/version.json` は **Playで公開されてから** 上げます（先に上げない）。
  現在は本番公開済みのv5.5に合わせて
  `{"versionCode": 46, "versionName": "5.5"}` です。
- GitHub Pages はリポジトリの Settings → Pages で
  「Deploy from a branch / main / /docs」を選ぶと有効になります。
