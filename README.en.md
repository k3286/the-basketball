# The Basketball

[日本語README](README.md)

A 1-on-1 basketball game for Android. Move your player with your finger and
take on the CPU, challenge 2–3 nearby phones over Bluetooth, or play online
with 2–3 people anywhere using a 6-digit room code.

- Package name: `jp.k3286.thebasketball`
- Current version: 5.5 (versionCode 46, published to production on 2027-01-02; less sluggish Bluetooth versus — interpolation delay and opponent smoothing adapt to link stability, faster host-side input smoothing and own-player correction; older opponents and online versus unchanged). 5.4 brought further Bluetooth versus improvements — between newer versions, state/input/actions use a compact format (state about 70% smaller), state is sent about 60 times/s, input changes every 8 ms, action results are sent immediately, and the interpolation delay floor is shorter. Older opponents keep the previous format and rate. Online versus is unchanged. Before that, 5.3 (versionCode 44, published to production on 2026-12-30 at 17:00 JST; smoother opponent movement for the guest in Bluetooth versus — the interpolation buffer follows the peak arrival delay, grows faster when the link stalls, eases the opponent's displayed position, and predicts a little longer and more gently during gaps). Before that, 5.2 (versionCode 43, published 2026-12-30; dunks jump 40% higher, made three-pointers explode with sound, and blocks land with a "BAM!" and dunks with a "BOOM!" impact effect and sound — shown on opponents' screens in online/Bluetooth versus too). Before that, 5.1 (versionCode 42, published 2026-12-30; one-/two-handed random dunks and smoother versus interpolation). Before that, 5.0 (versionCode 41, published to production on 2026-12-27 12:34 JST, fully released, 100%, 176 countries/regions; includes the v4.9 online-match start fix plus smoother Bluetooth versus — state sent 40 times/s, the guest interpolates on the host's send-time spacing instead of arrival times, finer input sending, faster host-side input smoothing, and the connection readout now shows in Bluetooth matches too). v4.9 (versionCode 40; fixed online matches not starting on the guest side) was published to production on 2026-12-27 12:04 JST (fully released, 100%, 176 countries/regions). v4.8 (versionCode 39; online versus between newer versions prefers a direct device-to-device WebRTC connection (low-latency channel for state/input, reliable channel plus Firebase duplicate for events such as start/scoring, deduplicated by sequence). If direct connection fails or drops it falls back automatically to the persistent Firebase connection (then REST), and matches against older versions work as before. On the Firebase path sending is thinned to the effective rate (state about 15/s, input changes at 40 ms, one at a time, latest only) with slightly stronger prediction. The readout shows P2P while directly connected. Also fixes long player names overflowing the score display. Published to production on 2026-12-27 (100%, 176 countries/regions). v4.7 (versionCode 38; online versus now uses a persistent Firebase connection (official SDK/WebSocket, bundled and lazy-loaded only for online play) instead of two REST round trips, with state sending back to about 30/s and input changes at 20 ms. Room layout and message envelope are identical to older versions, so matches against older versions still work, and if the SDK fails it falls back to the previous REST method automatically. Rooms/slots are cleaned up on disconnect. Bluetooth unchanged. Published to production on 2026-12-26 (100%, 176 countries/regions). v4.6 (versionCode 37; online versus send rate matched to what the link can carry — state about 30→15/s, input changes 20→40 ms, parallel sends 3→2, reducing dropped and queued updates; the connection readout now also shows queue wait and dropped count. Bluetooth unchanged. Published to production on 2026-12-26 (100%, 176 countries/regions). v4.5 (versionCode 36; guest-side movement in online versus — defenders now move predictively during shots/dunks, dribble moves/block/steal show immediately, position correction is gentler along your movement direction with a capped correction speed, burst-arrival interpolation no longer jumps, and a small connection readout shows receive gap / PUT / input-to-screen time. Published to production on 2026-12-25. v4.4 fixed a hang on the game-over screen — banner-ad visibility notices are deferred out of the frame loop and coalesced, screen resizes are coalesced to once per frame, BGM stopping no longer seeks and runs only once, and game-over processing runs only once. Includes the v4.3 voice-free music — hip-hop normally, driving rock at match point, and the same riff faster and hotter at 180 BPM when both are on match point, about 0.72 MB in total. Includes v4.2: lower memory use and fewer allocations in rendering — no more wasted full-screen backdrop painting, HUD/button updates only on change, reused objects in drawing/interpolation/input, cached noise buffer and lazy BGM loading. Includes v4.1: even smoother versus/CPU play (pre-rendered static court, fixed sub-step simulation, faster state/input sending, shorter interpolation delay, velocity lead for your own player). Includes v4.0: smoother online/Bluetooth versus — parallel state/input sending, adaptive interpolation delay, velocity-aware monotonic Hermite interpolation, input throttling, parallel Bluetooth writes with stale-input dropping, so dunks and shots no longer stutter. Includes v3.9: the player-name field now sits at the top of the versus lobby (online/Bluetooth) so you can enter it while creating or joining a room. While waiting after creating/joining, the create button, code entry and join button are hidden — only the room code, players and Start/Cancel show. Lobby elements are a step smaller with even spacing. Includes v3.8: roomier versus lobby, bigger room-code entry and display, and a player name (up to 10 characters, blank uses your character name) shown to opponents. v3.7 removed the redundant "Sound" label next to the Sound ON/OFF button in Settings, and renamed the characters (Ryota No. 7 / Marcus No. 23 / Lucas No. 1 / Zolg No. 99 / Charlie No. 36), and toned the theme colours down (softer splatter/halftone, muted accents, calm orange/amber lead). v3.6 added the whole-app hip-hop / street-basketball
  theme — asphalt background, halftone dots, spray splatter, sticker-style
  thick outlines with hard shadows, graffiti-style title, tilted labels;
  layout and controls unchanged — and Settings now follows the scoresheet
  apps — sound/language/ad-privacy settings, then an "App info" row list
  with Version / How to play / Privacy policy / Send feedback /
  Check for updates; the start screen footer is just Settings / Exit.
  v3.5 tidied every screen except gameplay —
  start screen (big Play button, character preview, difficulty/points chips,
  grouped Versus, Settings / Exit), game-over screen
  (Play again / Menu / Exit), character select (prev/next, dots, OK/Back),
  versus lobby (steps, big room code with copy/share), and separate
  How to play and Settings screens. v4.3 was released to production on
  25 December 2026 at 06:01 JST (100%, 176 countries/regions),
  including the v4.0-v4.2 smoothness/memory improvements and the new music;
  v3.9 was released on 24 December 2026 at 19:20 JST;
  v3.7 was released earlier that day at 16:27 JST.
  Version 3.3 added EEA/UK/Switzerland ad consent
  via the UMP SDK and US state opt-out support — ads are not initialised or
  requested until consent allows it, and consent can be changed from the
  settings screen — plus the v3.2 in-app English/Japanese switching).
  Version 3.3 (versionCode 24) was released on Google Play on
  24 December 2026 (100%, 176 countries/regions) and fixes the ball seams to a real basketball
  layout, and includes character selection (Ryota No. 7, Marcus No. 23,
  Lucas No. 1, Zolg No. 99, Charlie No. 36 — opponents see you in
  the outfit you chose), a textured ball, and smoother versus play.
- English support: in-app English/Japanese switching arrived in v3.2. The English store
  listing draft is in `store-assets/store-listing-en.md`, the English how-to
  page is `docs/help-en.html`, the English privacy policy is
  `docs/privacy-policy-en.html`, and research on expanding distribution
  countries is in `store-assets/overseas-distribution-checklist.md`.
  Since v3.3 (24 December 2026) the app is distributed in 176
  countries/regions (excluding Vietnam and Brazil) with an English store
  listing and English screenshots.
- Characters: tap the character preview ("Tap to change character") on the start screen;
  your choice is remembered. The CPU gets a different character at random,
  and in Bluetooth and online versus your choice is synced so opponents see
  you in that outfit (opponents on older versions see the Ryota No. 7 look).
  No real team logos or names are used — only the feel of the uniform colours.
- Structure: a single Activity with a WebView (the same approach as our other
  apps). The game itself is HTML/CSS/JS under `app/src/main/assets/app/`.
- Ads: Google AdMob banner ads are shown only at the bottom of the start
  screen and the game-over screen (never during a match). If an ad fails to
  load, the game keeps running. EEA/UK/Switzerland consent and US state
  opt-outs are handled by Google's UMP SDK: the ads SDK is not initialised
  and no ad is requested until consent allows it, and where required an
  "Ad privacy options" button appears in Settings
  so the choice can be changed. Consent form wording and regions are
  configured in AdMob under "Privacy & messaging".
- Bluetooth versus: 2–3 nearby devices (one attacker, up to two defenders).
  The connection is handled by `BluetoothLink.kt` (RFCOMM) and match logic
  runs in the host's JavaScript. Solo play works as usual without Bluetooth
  permission.
- Online versus: 2–3 players anywhere via Firebase Realtime Database
  (Spark free plan, anonymous sign-in). 6-digit room codes, match logic on
  the host, and the same possession rules as Bluetooth (the player who steals
  or blocks attacks next; otherwise possession rotates). Only match state,
  inputs and an anonymous ID are sent. See `docs/online-multiplayer-plan.md`
  (Japanese) for details.
- Music: plays during matches only. Hip-hop normally, driving rock when a
  player is one point from winning, and the same riff faster and hotter when
  both players are on match point, crossfading between them (no vocals).
  The 96 kbps short-loop tracks are bundled in
  `app/src/main/assets/app/bgm/` (original synthesized music).
  Sound OFF stops music and effects together; pausing or finishing a match
  also stops the music.

## Screenshots

| Start screen (first to 11 selected) | Character select | Gameplay (first to 11) |
|---|---|---|
| ![Start screen](docs/images/menu.png) | ![Character select](docs/images/character.png) | ![Gameplay](docs/images/play.png) |

| Bluetooth room (3 players) | Bluetooth match (3 players) | How to play |
|---|---|---|
| ![Bluetooth room](docs/images/bluetooth.png) | ![Bluetooth match](docs/images/bluetooth-play.png) | ![How to play](docs/images/help/help.png) |

| Game over | Online lobby | Settings (App info) |
|---|---|---|
| ![Game over](docs/images/gameover.png) | ![Online lobby](docs/images/lobby.png) | ![Settings](docs/images/settings.png) |

| Start screen (English) |
|---|
| ![Start screen (English)](docs/images/menu-en.png) |

## How to play

- Move: drag the joystick at the bottom left of the controller (dragging on
  the court also works). The court fills the screen width, with the four
  dribble buttons (2×2) in the middle and Shoot/Fake (Block/Steal on defence)
  on the right.
- Attack: Shoot for a jump shot, or a dunk close to the hoop. Dunks come
  in two styles — one-handed and two-handed — picked at random each time.
  Fake to get your defender in the air and make the shot easier.
- Dribble moves: crossover, between the legs, behind the back and spin, each
  with its own arm and body motion. A well-timed move up close triggers an
  ankle break that sends your opponent to the floor.
- Defence: your player guards with arms spread. Time Block against the shot,
  and get close and tap Steal to go for the ball.
- Possession changes after a score, a miss, a block or a steal.
- 14-second shot clock. First to 5, 7 or 11 points (default 11; your choice
  is remembered). Difficulty: Easy / Normal / Hard.
- Scoring: regular shots 2 points, beyond the three-point line 3 points,
  dunks 2 points — except in a 5-point game, where regular baskets count for
  1 and dunks and three-pointers count for 2 (in versus play the host's
  points setting applies).
- Bluetooth versus: from "Bluetooth" under "Versus (2–3 players)" on the
  start screen, one device creates a room and the others join by selecting that
  phone. When everyone is in, the host taps Start Match. The host's points
  setting is used and shown on guests' screens too. The player who blocks or
  steals attacks next; after anything else (score, miss, shot-clock
  violation) the next player in turn attacks (in 2-player matches, the scorer
  keeps the ball).
- Online versus: from "Online" under "Versus (2–3 players)" on the start
  screen, one player creates an online room and gets a 6-digit room code; the others
  enter the code to join. When everyone is in, the host taps Start Match.
  Points and possession rules are the same as Bluetooth versus. An internet
  connection is required.
- Characters: tap the character preview on the start screen to choose from
  Ryota No. 7, Marcus No. 23, Lucas No. 1, Zolg No. 99 and Charlie No. 36. Your choice is remembered, the CPU
  gets a different character at random, and versus opponents see your outfit.
- Music changes with the score (normal / match point / both on match point).
  Sound OFF stops it together with the sound effects.
- The "App info" list in Settings (same row-list style as the scoresheet
  apps) shows the version and links to How to play, the privacy policy,
  feedback and a manual update check
  (https://k3286.github.io/the-basketball/privacy-policy.html;
  English: `docs/privacy-policy-en.html` in this repository).
- Banner ads appear at the bottom of the start and game-over screens
  (never during a match).
- To close the app, tap "Exit" at the bottom of the start screen or on the
  game-over screen, and
  confirm in the dialog.
- At startup the app checks for updates and shows a notice if a newer version
  is available ("Update on Play" opens the Play page; closing it with × hides
  the notice for that version).

## Build

Built by hand without Gradle (see `~/TOOLS.md`).

```sh
./build.sh
```

This produces `the-basketball-v<versionCode>.apk` (debug-signed) and
`the-basketball-v<versionCode>.aab` for Play submission (upload-key signed).
Distribution is via Play tracks (internal testing etc.); builds are not
uploaded to file servers.

## Tests

See the Japanese [README](README.md) for the full render-test suite commands
(`~/workspace/.render-tools/the-basketball/`). Bluetooth and online versus
tests mock the communication layer; real-device checks with 2–3 devices are
still needed (Firebase anonymous auth, room creation/joining and message
round-trips have been verified against the real service).

Both phone width (360px) and tablet width (820px) are checked.

## Update notices (version.json)

Same approach as our other apps: at startup the app fetches
`https://k3286.github.io/the-basketball/version.json`
(`docs/version.json` in this repository, published via GitHub Pages) and
shows a notice if a newer versionCode is available.

- `docs/version.json` is only raised **after** the release is published on
  Play. It currently matches the production release v5.5:
  `{"versionCode": 46, "versionName": "5.5"}`.
