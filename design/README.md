# Design sources

`ella/` is a copy of [`navgurukul/ella_mobile/design_src`](https://github.com/navgurukul/ella_mobile/tree/main/design_src) (commit 48b3179, 16 Dec 2026): Ella's artwork sources, kept here so Abhyas shares Ella's look. Its READMEs describe Ella's app; the paths they mention (`app/lib/...`) are in the Ella repo.

The site does not serve this folder. The app uses small copies in `assets/`:

| In the app | From |
|---|---|
| `assets/badges/streak-<days>.webp` | `ella/practice-badges/originals/<days>-day-streak.webp`, resized to 256 px lossless WebP |
| `assets/badges/level-<n>.webp` | `ella/level-badges/originals/level-<n>.webp` (levels 1–4), 256 px |
| `assets/rewards/` | `ella/rewards/chest-daily-*.svg`, `shell.svg` |
| `assets/avatars/` | `ella/learner-avatars/*.svg` |
| `assets/fonts/` | Ella's app fonts: Baloo 2 Bold, Synonym Regular, Semibold, Bold |
