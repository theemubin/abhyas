# Ella’s six expressions

Open [the live guide](index.html) in a browser. Select a mood or use the arrow
keys. **Play motion** runs both views together. **In a card** switches the
gallery to the current crop. **Save SVG** exports the selected reference pose.

## Character sheet

[Happy](moods/happy.svg) is the everyday model. A single ellipse carries the
logo’s round silhouette. Two short ears sit low on the upper right. The eyes
keep the logo’s four-point glints, with softened points at small sizes.
The [overview](overview.png) shows both uses of each drawing.

| Mood | When to use it | Motion | Timing |
| --- | --- | --- | --- |
| [Caring](moods/caring.svg) | A learner shares something sad. Never for a missed lesson. | Leans in gently and holds still. | 1.8 s once |
| [Thinking](moods/thinking.svg) | Ella prepares a reply. | Looks up and tips one ear. | 3.2 s loop |
| [Listening](moods/listening.svg) | The learner is speaking. | Perks both ears and nods softly. | 3.6 s loop |
| [Happy](moods/happy.svg) | Everyday greeting | Floats up and down gently. | 2.8 s loop |
| [You can do it](moods/you-can-do-it.svg) | Before a second try | Winks once with a small nod. | 1.2 s once |
| [Excited](moods/excited.svg) | Crossing an island or moving up a league | Springs high and rebounds once. | 1.6 s once |

## Drawing and motion

- All six poses share a transparent 420 × 420 artboard. For the default card,
  clip at y = 273, or 65% of the artboard. Align this line with the bottom of
  the card. Keep the scale uniform. Both live views reference the same group.
- The 328 × 312 body is centred at (210, 220). Ears pivot at (278, 106)
  and (311, 119). Left and right refer to the viewer’s side.
- Eye anchors are (160, 189) and (260, 189). The mouth centre is (210, 231).
  Each eye, glint, lid, brow and cheek has a separate layer, even when hidden.
  Every pose uses the same path commands and transform order.
- The mouth uses one four-cubic contour with a round lip stroke. The closed
  curve doubles back on itself. The open contour clips the tongue and teeth.
  For Flutter lip-sync, use the mood’s `mouth` values as `MouthShape`, a width
  unit of 48 and a stroke of 8.5. Blend toward the active speech shape with
  `MouthShape.lerp` and let `paintMouth` draw it.
- The live guide starts on a still. Reduced motion skips the transitions
  between moods. Playback always requires a deliberate click.
