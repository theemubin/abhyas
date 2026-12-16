# Practice card artwork

The app draws these illustrations directly with Flutter widgets and painters.
`app/lib/widgets/modes/practice_art.dart` maps each server mode ID to its art
inside a 128 × 96 logical-pixel box. Cards crop the lower-right edges; Home's
row scales the same picture. Locked cards apply grayscale and opacity.

| Mode | Source under `app/lib/widgets/` | Composition |
| --- | --- | --- |
| `partners` | `partners/partner_art.dart` | Bippo, cropped into the lower-right corner, with his breathing motion |
| `word` | `modes/word_art.dart` | White open wordbook, lilac cover, pink letter, and short orange ribbon |
| `picture` | `modes/picture_art.dart` | Sun-and-hills photo in front of a lilac card |
| `news` | `modes/practice_art.dart` | Newspaper with a headline, green photo, and three lines |
| `interview` | `modes/interview_art.dart` | Ella in a purple blazer with a white collar and clipboard |
| `minute` | `modes/one_minute_art.dart` | Ella beside an upright stopwatch |
| `again` | `modes/say_again_art.dart` | Overlapping white and lilac speech bubbles with waveforms |
| `story` | `modes/story_art.dart` | Deep green book and orange feather quill |
| `english` | `modes/english_art.dart` | Lilac `अ` card behind a white `A` card |
| `guest` | `modes/guest_art.dart` | Dr Wobble beside a speech bubble with a question mark |
| `guess` | `modes/guess_art.dart` | Tilted coral mystery bag with a striped indigo umbrella handle peeking out |
| `match` | `match/match_parts.dart` | Purple Pebble and Orange Capsule leaning toward a yellow `vs` disc |
| `bonfire` | `modes/practice_art.dart` | Two campers beside a flickering fire |

Word Battle reuses Profile's exact `AvatarPainter`, including faces and darker
color sweeps. A shared 0.66 scale preserves the pebble and capsule's relative
proportions. The card crops their feet and the capsule's right edge.

The native drawings need no runtime PNGs and can travel in Shorebird patches.
Their render tools use production `ModeCard` and `ModeArt` widgets, including
the real mode colors, fonts, and clipping. There is no separate review card
implementation or alternate set of mode IDs.

From `app/`:

```sh
# Current Practice layout at 360, 390, and 430 logical pixels, plus the Word row.
flutter test --no-pub tool/preview_practice_art.dart

# All mode illustrations, individual cards, and comparison rows.
flutter test --no-pub tool/preview_mode_art.dart

# One mode only.
flutter test --no-pub tool/preview_mode_art.dart --plain-name 'Word battle'
```

Exports go to ignored `app/screenshots/practice-card-art/`. Each mode's folder
uses its server ID and contains `artwork-transparent.png`, `card-preview.png`,
and `comparison-preview.png`; rerunning replaces those files. Previous
artwork and review exports remain available in Git history.
