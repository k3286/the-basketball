# ザ・バスケ オンライン対戦 調査・実装準備（2026-12-21）

## 結論（重要・要訂正）
- Play Games サービスのリアルタイム／ターン制マルチプレイヤーAPIは
  **2020年3月31日に終了**し、新規ゲームでは有効化できない
  （Google公式: https://support.google.com/googleplay/android-developer/answer/9469745 ）。
- したがって「Play Gamesを設定すればオンライン対戦できる」「サーバー不要で無料」
  という説明は誤り。Play Games（v2 SDK）でできるのはログイン・実績・
  ランキング・クラウドセーブ等で、対戦の通信そのものは含まれない。
- Googleが代替として案内するのは Firebase Realtime Database と
  Google Cloud Open Match。小規模（2〜3人）では Firebase Realtime Database が現実的。

## 代替案（無料範囲）
- Firebase Spark（無料）: 同時接続100、保存1GB、ダウンロード10GB/月。
  = 同時対戦は2人なら最大約50試合、3人なら最大約33試合。超過しても
  Sparkでは課金されず制限される（Blazeへ上げない限り請求は発生しない）。
- 通信量試算: 試合状態JSONは約0.4KB。オンライン時は送信を20回/秒→10回/秒に
  落としてある（ゲスト側は補間済み）。5分試合で状態配信はゲスト1人あたり
  約1.2MB＋入力・プロトコル分（3人ではゲスト2人分で約2倍）。
  10GB/月で数千試合規模の目安（実測で要確認）。
- 自前サーバーは立てない。ただし Firebase プロジェクト作成と設定は必要。

## 実装済み（この作業、未提出）
- 通信層を transport（'bt' | 'online'）で分離。Bluetooth対戦（2〜3人）は従来どおり。
- `OnlineLink`（app.js）: Firebase Realtime Database を REST + SSE
  （EventSource）で使う。SDK追加なし＝手動ビルド構成を変えない。
  - 匿名認証（identitytoolkit signUp）→ idToken で RTDB アクセス
  - 部屋コード6桁、ホスト判定、2〜3人（攻撃1人・守備最大2人。
    2026-12-21 河野さん「3人に広げるかな」で1対1から拡張）
  - `/rooms/{code}/meta`、`guests/{1|2}`（枠＝選手番号。空き枠を
    1→2の順に取り、書き込み後に読み戻して確認。満員は参加を断る）、
    `down`（全員宛て）、`down{1|2}`（個別宛て＝welcome等）、
    `up{1|2}`（各ゲスト→ホスト）。経路ごとにseq付きで重複を除去
  - 枠2だけ埋まって枠1が空いている間は開始できない。開始前の退出で枠が空く
  - 交代ルールはBluetoothと同じ（スティール／ブロックは止めた本人、
    それ以外は順番。2人の得点だけ得点者が続ける）
  - 既存メッセージ（welcome/start/state/banner/input/action）をそのまま流用
- `ONLINE_CONFIG={databaseURL:'',apiKey:''}` が空の間は
  「オンライン対戦」ボタン自体を表示しない（未設定のまま出荷しても無害）。
- 専用テスト: `.render-tools/the-basketball/test_the_basketball_online.mjs`
  （fetch/EventSourceモックで3人部屋・枠取得・満員・個別welcome・
  入力経路・交代伝播、未設定時ボタン非表示）と
  `test_the_basketball_rotation.mjs`（3人交代ルール・2人/CPU不変）。

## 有効化に必要な手順（承認後に実施）
1. Firebaseプロジェクト作成（Spark無料のまま。Blazeへ上げない）
2. Authentication で匿名ログインを有効化
3. Realtime Database 作成（ロケーションは asia-southeast1 等）
4. セキュリティルール設定（下記たたき台。auth必須・部屋単位・サイズ制限）
5. `ONLINE_CONFIG` に databaseURL と apiKey（Web APIキー）を入れる
6. プライバシーポリシー更新（Firebase経由で試合状態・匿名ID・IP等が
   Googleに送られる旨）、Playデータセーフティ申告の見直し
7. 実機3台で遅延・切断・再接続確認 → 内部テスト提出（別途承認）
8. 部屋の掃除（古い /rooms の定期削除。SparkではCloud Functions不可のため
   クライアント側で作成時刻を見て古い部屋を消す等の工夫が要る）

## セキュリティルール たたき台（要検証）
```json
{
  "rules": {
    "rooms": {
      "$code": {
        ".read": "auth != null",
        ".write": "auth != null",
        "meta": { ".validate": "newData.hasChildren(['host','goal','created'])" },
        "$other": { ".validate": true }
      }
    }
  }
}
```
※ 部屋コードを知る第三者の割り込み・荒らし対策（ホストuid一致チェック、
guestsは枠1・2の2人だけ／自分の枠以外書けない、書き込みサイズ上限）は
有効化前に詰めること。枠取得は現在「読んで書いて読み戻す」方式で、
同時参加の競合は読み戻しで検出して他枠へ回すが、厳密にはETag条件付き
書き込み（if-match）への置き換えを有効化時に検討する。
6桁コードは総当たり可能なので、レート制限・有効期限も検討する。

## 未確認・注意
- 実Firebaseでの接続・遅延は未検証（プロジェクト未作成のため）。
- v2.1本番審査中／v2.2内部テスト済みの流れを崩さないこと。
  オンライン有効化版はその後の版で出す。
- ランキング・実績だけなら Play Games v2（play-services-games-v2）で可能だが、
  対戦通信とは別物。入れる場合はPlay Console設定＋SDK追加＋手動ビルド変更が要る。

## 有効化実施（2026-12-21、河野さん承認済み）
- Firebaseプロジェクト `the-basketball-k3286`（Spark無料）作成、匿名ログイン有効、
  Realtime Database（asia-southeast1）、ルール rooms/$code read/write auth!=null 公開済み。
- `ONLINE_CONFIG` に databaseURL / apiKey（公開用Web APIキー）を設定し、
  「オンライン対戦（2〜3人）」ボタンを表示。v2.3 / versionCode 14。
- 実Firebase疎通確認済み（2026-12-21）: 匿名認証3件、部屋作成、ゲスト2人参加
  （枠1・2）、SSEで down（ホスト→全員）／up1（ゲスト→ホスト）受信、
  down2個別welcome、未認証読み取り401、テスト部屋削除まで確認。
- プライバシーポリシーにオンライン対戦（Firebase経由で試合状態・操作・
  匿名IDを送信、部屋は終了時に削除）を追記し改定日を明記。
- 残課題:
  - 実機2〜3台での遅延・切断・再接続確認（未実施）。
  - 部屋コード総当たり・割り込み対策の強化（現ルールは認証必須のみ。
    ホストuid一致・参加枠制限・有効期限は今後詰める）。
  - 古い部屋の掃除（ホストが閉じれば削除されるが、異常終了時は残る）。

## Playデータセーフティ申告の見直しメモ（Console変更は未実施）
オンライン対戦有効化版（v2.3）を提出する前に、データセーフティ申告の
見直しが必要。現申告は広告（AdMob）前提のため、次を検討すること。
- 収集・共有: オンライン対戦時の試合状態・操作内容・匿名IDが
  Google Firebase（第三者）へ送信される。アプリの機能提供目的。
- データの種類の候補: 「アプリのアクティビティ（その他の操作）」、
  「デバイスまたはその他のID（匿名ID）」。個人情報（氏名等）は収集しない。
- 送信時の暗号化: あり（HTTPS）。
- 削除リクエスト: アカウントは作らない（匿名）。部屋情報は終了時に削除。
  申告上の扱いは提出時にConsoleの選択肢と照らして決める。
- プライバシーポリシーURLは既存のまま（本文は改定済み）。
