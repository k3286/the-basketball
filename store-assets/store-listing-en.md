# The Basketball — English store listing draft

Created: 2026-12-24. Status: v4.8 (versionCode 39, direct WebRTC connection for online versus, thinned Firebase-path sending, long-name display fix) published to production on 2026-12-27 (100%, 176 countries/regions); v4.7 (versionCode 38, persistent Firebase connection for online versus) published on Google Play on 2026-12-26 (100%, 176 countries/regions); v4.6 (versionCode 37) also published on 2026-12-26. v4.4 (versionCode 35, game-over screen hang fix) published on Google Play on 2026-12-25 (100%, 176 countries/regions). v4.3 (versionCode 34) published on Google Play on 2026-12-25 06:01 JST (100%, 176 countries/regions), including the v4.0–v4.2 smoothness/memory improvements and the new music. Previous production release: v3.9 (versionCode 30) on 2026-12-24 at 19:20 JST.
Distribution: 176 countries/regions (excluding Vietnam and Brazil).
UMP consent (EEA/UK/Switzerland + US state opt-out) is integrated in v3.3.
Japanese original: `store-listing-and-declarations.md` in this folder.

Notes on wording:
- No real team names, player names, league names, or anything that suggests an
  official product.
- In-app English character names are Ryota No. 7 / Marcus No. 23 / Lucas No. 1 /
  Zolg No. 99 / Charlie No. 36.
- "The Basketball" is a very generic name, so check for existing apps with the
  same or a similar name on Play before submitting.

## App title (max 30 characters)

Recommended:

> The Basketball: 1on1 Game

(25 characters)

Alternatives:

- The Basketball - 1on1 Hoops (27 characters)
- The Basketball 1on1 (19 characters)

## Short description (max 80 characters)

> 1-on-1 basketball vs the CPU, or 2–3 players via Bluetooth and online play.

(75 characters)

## Full description (max 4,000 characters)

Move your player with your finger and sink the shot. Dunk when you get close
to the hoop, and spread your arms to block and steal on defence. A simple,
pick-up-and-play 1-on-1 basketball game.

• Solo play: take on the CPU, with three difficulty levels — Easy, Normal and
  Hard
• Bluetooth versus: play with 2–3 nearby phones. One player attacks while up
  to two defenders try to stop them
• Online versus: play with 2–3 people anywhere. The host creates a room and
  shares a 6-digit room code for others to join (internet connection required)
• Choose your character: pick your look from five players — Ryota No. 7,
  Marcus No. 23, Lucas No. 1, Zolg No. 99 and Charlie No. 36. Your choice is
  remembered, and opponents see you in that outfit too
• Player name: enter your name in the versus lobby and opponents see it too
  (your character's name is used if you leave it blank)
• Japanese/English: follows your device language, or switch manually in
  Settings. Exit buttons are on the start and game-over screens


• Four dribble moves — crossover, between the legs, behind the back and spin.
  Each move has its own arm and body motion, and a well-timed move up close
  triggers an ankle break that sends your opponent to the floor
• Fake to get your defender in the air, then shoot — or drive in for a dunk
• 14-second shot clock. First to 5, 7 or 11 points wins (in a 5-point game,
  regular baskets count for 1 and dunks and three-pointers count for 2). In
  versus play, the host's points setting applies to everyone
• Background music plays during the match, changes when a player is one point
  from winning, and kicks up another gear when both players are on match point
• Controls made for two hands: move with your left thumb, tap the buttons with
  your right

Free to play. Ads are shown on the start screen and the game-over screen only
— never during a match.

## What's new (release notes draft, max 500 characters)

Release notes (v5.0, versionCode 41, published to production 2026-12-27 12:34 JST): Fixed an issue where online matches could fail to start. Bluetooth versus movement is smoother too.
Release notes (v4.9, published 2026-12-27 12:04 JST): Fixed an issue where online matches could fail to start.

Previous (v4.8, published 2026-12-27): Online versus between newer versions now connects devices directly to reduce delay. If that is not possible it falls back automatically, and matches against older versions still work. Also fixed long names overflowing the score display.

Previous (v4.7, published 2026-12-26): Online versus now uses a persistent connection, so your moves reach your opponent with less delay. Matches against older versions still work.
Previous (v4.6, published 2026-12-26): Tuned online versus sending to reduce lag from over-sending; the connection readout now also shows queue wait and dropped updates.
Previous (v4.5, published 2026-12-25): Improved guest-side movement in online versus so it stutters less; defense can move during shots, actions show right away, and a small connection readout appears during online matches.
Previous (v4.4, published 2026-12-25): Fixed a hang that could occur on the game-over screen.
Previous (v4.3, published 2026-12-25): New background music — hip-hop normally, driving rock at match point, and a faster, hotter version when both players are on match point.
Included in v4.3 (v4.2): Lower memory use in rendering for steadier movement.
Included in v4.3 (v4.1): Even smoother online and Bluetooth versus play.
Included in v4.3 (v4.0): Smoother online and Bluetooth versus play; dunks and shots stutter less.

Previous (v3.9, published 2026-12-24):

> Enter your player name at the top of the versus lobby. After creating or
> joining a room, the code entry and join buttons now hide so the waiting
> screen stays clear. Screen sizes and spacing are tidier too.

Previous (v3.7, published 2026-12-24):

> Tidied up every screen except gameplay: a clearer start screen, Menu and
> Exit buttons on the game-over screen, easier character select, a bigger
> room code with copy/share, App info in Settings, a toned-down
> street-basketball theme, and new character names — Ryota, Marcus, Lucas,
> Zolg and Charlie.

For the English release (v3.3, published 2026-12-24):

> Now in English! The whole game — menus, how-to-play and versus modes — is
> available in English. Play solo against the CPU, or challenge 2–3 players
> nearby via Bluetooth or online with a 6-digit room code.

## Store listing settings memo (English)

- Language to add in Play Console: English (United States) — en-US. Add
  English (United Kingdom) only if we want separate wording; en-US alone is
  enough to start.
- Category: Games > Sports (same as Japanese listing).
- Contact email / website: same as the existing listing
  (website: https://k3286.github.io/).
- Privacy policy (English): https://k3286.github.io/the-basketball/privacy-policy-en.html
  (page in `docs/privacy-policy-en.html`, published)
- Help page (English): https://k3286.github.io/the-basketball/help-en.html
  (page in `docs/help-en.html`, published)
- Screenshots: retaken 2026-12-25 from the current v4.3 screens, 7 shots
  (824x1830) in `en/`, same composition as Japanese in `ja/`:
  1 menu, 2 play, 3 character select, 4 online lobby (fictional name
  "Taro"), 5 Bluetooth lobby (3 players, fictional names), 6 game over,
  7 settings. Upload these for the English listing.
- Feature graphic: check whether the current graphic contains Japanese text;
  if it does, prepare an English version for the English listing. The app icon
  can stay the same.
