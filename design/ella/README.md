# Artwork sources

Keep one current source for each illustration. Earlier screen designs and
artwork revisions remain in Git history. Generated screenshots belong in
`app/screenshots/`, which is ignored; do not commit rendered copies of native
Flutter drawings or add version suffixes to source filenames.

| Artwork | Current source | Runtime representation |
| --- | --- | --- |
| Learner avatars | [learner-avatars/](learner-avatars/) | `app/lib/widgets/learner_avatar.dart` |
| Practice card illustrations | [Native painter guide](practice-card-art/README.md) | `app/lib/widgets/modes/practice_art.dart` |
| Ella's expressions and mouth shapes | [Motion guide](ella-expression-motion/README.md) | `app/lib/widgets/mascot/` |
| Pets: six friends at three stages with five faces; Kiko, Nuka, Pip and Taru are in the app | [Pet guide](pets/README.md) | `app/lib/widgets/pets/pet_drawings.dart`, written from the poses by `app/tool/pet_drawings.py` |
| The closet's things, four of them still stand-ins | Drawn in code | `app/lib/widgets/pets/closet_art.dart` |
| The shell, the app's coin | [rewards/shell.svg](rewards/shell.svg), from the [rewards art brief](https://claude.ai/artifact/F7PmT2nRsNfn5rJVj57beQ) | `ShellGlyph` in `app/lib/widgets/companion.dart` |
| Level badges | [level-badges/originals/](level-badges/originals/) | `app/assets/badges/levels/` |
| Practice badges | [practice-badges/originals/](practice-badges/originals/) | `app/assets/badges/practice/` |
| Challenge badges | [Badge guide and prompts](challenge-badges/README.md) | `app/assets/badges/challenges/` |
| Picture talk scenes | [picture-talk-artwork/](picture-talk-artwork/) | `app/assets/pictures/` |

The high-resolution PNG sources are retained for editing and re-exporting.
Their smaller runtime copies serve mobile bundle and memory limits. Avatar
SVGs retain editable geometry; their shared Flutter painter handles animation.
Fonts, platform icon sizes, native package licenses, dependency lockfiles,
release versions, and ordered database migrations have separate build or
runtime roles and remain tracked.

From `app/`, use the configured Flutter SDK to render current UI:

```sh
flutter test --no-pub tool/preview_practice_art.dart
flutter test --no-pub tool/preview_mode_art.dart
flutter test --no-pub tool/preview_level_badges.dart
flutter test --no-pub --dart-define=ELLA_BADGE_PREVIEW=true test/practice_badges_test.dart
flutter test --no-pub tool/render_mascot_sheet.dart
flutter test --no-pub tool/preview_pets.dart
```

Each guide describes its source and exports. Other `app/tool/preview_*.dart`
tools render their respective screens from production widgets and test data.
