# Challenge badges

The five partner challenges, from Ella's badge design guide (14 Dec 2026):
each partner, drawn as in their talks, in a frame of their own with the prop
of the scene.

| Badge | Topic ID | Partner | Art |
| --- | --- | --- | --- |
| Bargainer | `stall-price` | Bippo | Unfurls a shawl over a gold frame |
| Deposit back | `deposit-refund` | Grumble | Returns a rupee coin, blue frame |
| Closer | `sell-pen` | Grumble | Considers a fountain pen, teal frame |
| Clear patient | `explain-symptoms` | Dr Wobble | Listens, a clipboard with a medical cross across the violet frame |
| Debater | `take-a-stand` | Zig | Takes the other side with a megaphone, raspberry pentagon |

`originals/` holds each master: the SVG, and the 1254 px PNG made from it as
lossless WebP. `app/assets/badges/challenges/` holds 640 px lossless WebP
(rebuild as in `../practice-badges/README.md`).

`BadgeArt` shares them across Profile, Levels, badge sheets and recap rewards,
drawn whole. Unearned badges show muted art inside a dashed ring; on the
recap an earned one sits in a white disc at 86% of its width and keeps its
reward animation. Unknown challenge IDs keep the glyph fallback. The widgets
and their muted state are covered by `app/test/badges_test.dart`.
