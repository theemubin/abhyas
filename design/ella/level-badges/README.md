# Level badges

Six collectible editions of Ella, one for each level, from Ella's badge
design guide (14 Dec 2026). Each has its own jewel colour, frame and
expression, from a sweet smile at First Words to the tilt of the Ella logo at
Speak Precisely.

| Level | Curriculum name | Edition | Ella |
| --- | --- | --- | --- |
| 1 | First Words | Emerald Ella | Smiles above a green diamond |
| 2 | Everyday Talk | Amethyst Ella | Winks, her smile tipped to one side, in a purple cushion cut |
| 3 | Share Stories | Sapphire Ella | Bursts out laughing in a bright blue oval |
| 4 | Explain Ideas | Amber Ella | A raised brow and an uneven smile over an amber triangle |
| 5 | Discuss Ideas | Rose Quartz Ella | A sideways grin along a pink marquise |
| 6 | Speak Precisely | Legendary Gold Ella | The logo's off-centre gaze, over a gold and midnight-blue star |

Colours follow the app's `LevelLook` palette; curriculum names, completion
rules and badge IDs are unchanged.

`originals/` holds each 1254 px master as lossless WebP;
`app/assets/badges/levels/` holds 640 px lossless WebP (rebuild as in
`../practice-badges/README.md`). `BadgeArt` draws them whole in Profile,
Levels, level detail and badge sheets: earned in full colour, the next level
muted inside a coloured dashed ring, later levels muted without it.

Generated `app/screenshots/level-badges/preview.png` renders production widgets at 116 px and 40 px, including all
three states. `app/screenshots/level-badges/sheet.png` shows the final level's detail sheet at 1.25× text.
To regenerate with the configured Flutter SDK:

```sh
cd app
flutter test --no-pub tool/preview_level_badges.dart
```
