# ザ・バスケ

バスケットボール1on1ゲームアプリ。選手を指で動かしてCPUと対戦します。
近くのスマホ同士のBluetooth対戦（2〜3人）と、離れた人との
オンライン対戦（2〜3人、部屋コード方式）もできます。

- パッケージ名: `jp.k3286.thebasketball`
- 現在のバージョン: 2.6（versionCode 17）
- 構成: 単一Activity + WebView（既存アプリと同じ方式）。ゲーム本体は
  `app/src/main/assets/app/` のHTML/CSS/JS
- 広告: Google AdMob のバナー広告を、開始画面と試合終了画面の下部に
  だけ表示します（ゲーム画面には出しません）。アプリID
  `ca-app-pub-9693378212132122~9025555618`、バナーユニット
  `ca-app-pub-9693378212132122/8694703927`。まだストア未公開のため
  AdMob 側は要審査・配信制限ありで、本番公開後に AdMob のアプリを
  ストア掲載とリンクする必要があります。デバッグビルドではテスト
  ユニットを使います。広告の読み込みに失敗してもゲームは止まりません
- Bluetooth対戦: 近くの端末2〜3台で対戦（オフェンス1人・ディフェンス最大2人）。
  接続は `BluetoothLink.kt`（RFCOMM）、試合の判定はホスト側JS。
  Bluetoothの許可がなくても1人プレイはそのまま遊べます
- オンライン対戦: Firebase Realtime Database（Spark無料、匿名ログイン）経由で
  離れた人と2〜3人対戦。部屋コード6桁、判定はホスト側JS、交代ルールは
  Bluetoothと同じ（スティール／ブロックは止めた本人、それ以外は順番）。
  送信するのは試合状態・操作・匿名IDのみ。詳細は
  `docs/online-multiplayer-plan.md`
- BGM: 試合中のみ再生（開始画面では鳴りません）。通常はファンク、
  どちらかが先取まであと1点（リーチ）で運命風オーケストラ、
  両者リーチで合唱＋
  激しいドラムにクロスフェードで切り替わります。音源は
  `app/src/main/assets/app/bgm/` に同梱（自作シンセサイズ、
  生成スクリプトは `bgm-samples/`）。「音 OFF」で効果音と一緒に
  止まり、一時停止・試合終了でも止まります。Bluetooth対戦でも
  各端末で鳴ります（同期はしません）

## 画面

| 開始画面（5点先取を選択） | プレイ画面（5点先取・スリーは2ポイント表示） | Bluetooth対戦の部屋 |
|---|---|---|
| ![開始画面](docs/images/menu.png) | ![プレイ画面](docs/images/play.png) | ![Bluetooth対戦の部屋](docs/images/bluetooth.png) |

| 遊び方 | 試合終了画面 |
|---|---|
| ![遊び方](docs/images/help/help.png) | ![試合終了画面](docs/images/gameover.png) |

## 遊び方

- 移動: 下のコントローラー左のジョイスティックをドラッグします
  （コートを指でドラッグしても動きます）。コートは縦横比を保ったまま
  画面幅いっぱいに大きく表示し、中央にドリブル4種（2×2）、
  右にシュート／フェイク（守備時はブロック／スティール）の丸ボタンを
  置いています
- 攻撃: 「シュート」でジャンプシュート、ゴール近くではダンク。
  「フェイク」で相手を跳ばせると入りやすくなります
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
- Bluetooth対戦: 開始画面の「Bluetooth対戦（2〜3人）」から、1台が
  「部屋を作る」、他の人は「部屋に参加する」でそのスマホを選びます。
  集まったらホストが「対戦を始める」を押します。先取点数は
  部屋を出した人（ホスト）の点数設定で試合し、ゲスト側にも
  設定が伝わって「○点先取」表示も合います。ブロックや
  スティールで止めた人が次のオフェンスで、それ以外（得点・
  ミス・時間切れ）は次の順番の人がオフェンスになります
  （2人対戦だけは、得点した人が次もオフェンスです）
- オンライン対戦: 開始画面の「オンライン対戦（2〜3人）」から、1人が
  「オンラインの部屋を作る」で6桁の部屋コードを出し、他の人は
  コードを入力して参加します。集まったらホストが「対戦を始める」を
  押します。先取点数と交代ルールはBluetooth対戦と同じです。
  インターネット接続が必要です
- BGMはスコアで切り替わります（通常／リーチ＝先取まであと1点／両者リーチ）。
  「音 OFF」で効果音と一緒に止まります
- 遊び方・設定画面からフィードバックを送れます（他アプリと同じ
  フィードバックフォームが開きます）。プライバシーポリシーも
  同じ画面から開けます
  （https://k3286.github.io/the-basketball/privacy-policy.html）
- 開始画面と試合終了画面の下にバナー広告が表示されます
  （ゲーム中は表示されません）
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
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_bluetooth.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_bgm.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_ads.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_goal.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_scoring.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_online.mjs
cd ~/workspace/.render-tools && node the-basketball/test_the_basketball_rotation.mjs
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
  例：v2.6（versionCode 17）を内部テスト／本番に公開したら、
  `{"versionCode":17,"versionName":"2.6"}` に書き換えてpushします。
- GitHub Pages はリポジトリの Settings → Pages で
  「Deploy from a branch / main / /docs」を選ぶと有効になります。
