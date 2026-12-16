# Practice badges

Hello, Ella, the seven talk totals and the seven streaks, from Ella's badge
design guide (14 Dec 2026). They replace the round badges of November.

| Badge | ID | Art | Earned by |
| --- | --- | --- | --- |
| Hello, Ella | `hello` | Ella peeks up beneath a speech bubble with a red heart, gold hexagon | Finishing placement after speaking or typing |
| First talk | `first` | Baby Pip hatches, turquoise hexagon | Finishing one non-placement talk |
| 10 talks | `t10` | Young Taru calls a friend on a tin-can telephone | 10 talks |
| 50 talks | `t50` | Baby Kiko takes the mic | 50 talks |
| 100 talks | `t100` | Grown Pip gives a speech at a lectern | 100 talks |
| 250 talks | `t250` | Grown Nuka goes on air | 250 talks |
| 500 talks | `t500` | Grown Pogo tells a story from a book | 500 talks |
| 1,000 talks | `t1000` | Ella presents the Golden Microphone | 1,000 talks |
| 3-day streak | `s3` | Little Spark: a campfire on the beach | 3 days in a row |
| 7-day streak | `s7` | Keep Glowing: a hanging lantern | 7 days in a row |
| 14-day streak | `s14` | Guiding Light: a lighthouse | 14 days in a row |
| 30-day streak | `s30` | Moonlit: a full moon | 30 days in a row |
| 50-day streak | `s50` | Shooting Star | 50 days in a row |
| 100-day streak | `s100` | Northern Lights | 100 days in a row |
| 365-day streak | `s365` | Light Up the Island: a firework over the village | 365 days in a row |

Talk totals count finished non-placement talks with learner words, across
all modes. Streaks count practice on consecutive India calendar dates,
placement included. Earned badges and their dates survive streak breaks.
An app sends `x-ella-every-badge: 1` when it has all this art; an older app is
sent, and claims, only Hello, Ella, First talk, 50 talks and the 3, 7 and
30-day streaks (`supabase/functions/ella/badges.ts`).

`originals/` holds each 1254 px master, the PNG the design guide links as its
master, as lossless WebP. `app/assets/badges/practice/` holds 640 px lossless
WebP, enough for the 200 pt reward card on a 3x screen. To rebuild one:

```sh
cwebp -lossless -z 9 -resize 640 640 design_src/practice-badges/originals/10-talks.webp \
  -o app/assets/badges/practice/10-talks.webp
```

`BadgeArt` draws each badge whole, never clipped to a disc, across Profile,
Levels, badge sheets, placement results and recap rewards; inside a dashed
ring it takes 86% of the ring's width. Level illustrations live in
`../level-badges/`, challenges in `../challenge-badges/`.

Generated `app/screenshots/practice-badges/preview.png` renders the actual app widgets at 116 px and 40 px, in earned
and muted states. `reward.png` checks a 320 px screen with 1.5× text scaling.
`placement.png` checks the scrollable result and reachable Continue action
on a 360 × 640 screen.
All three previews are ignored outputs under `app/screenshots/practice-badges/`.
Regenerate using the configured Flutter SDK:

```sh
cd app
flutter test --no-pub --dart-define=ELLA_BADGE_PREVIEW=true test/practice_badges_test.dart
```
