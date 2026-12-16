# Ella — expression & motion library

The [six-mood character guide](canonical/README.md) contains the full-body
model, layered SVGs, [live card preview](canonical/index.html) and
[overview PNG](canonical/overview.png). The island map's stop and the pet
meeting draw its Happy pose (`IslandElla` in
`app/lib/widgets/island/island_stop.dart`, which copies the numbers in
`moods/happy.svg`, so a change to Happy needs the same change there). Every
other placement still uses the Flutter painters documented below.

From `canonical/`, run `node draw.js` to regenerate the SVGs from `moods.js`.
`node render.cjs` also exports the overview with Playwright and Chrome.

This library reuses Ella's existing vector geometry and colors. The interactive
sheet, app states, and PNG exports all use the same Flutter painter.

## Current source and exports

[The interactive Flutter sheet](../../app/lib/mascot_sheet.dart) uses the
production painters for expression selection, replay, pause, scrubbing,
individual mouth selection, and a silent four-mouth morph preview.

`flutter test --no-pub tool/render_mascot_sheet.dart` from `app/` renders:

- `expression-sheet.png`: five faces, listening, and two Home moods.
- `mouth-sheet.png`: 22 poses including rest.
- `interactive-sheet-desktop.png` and `interactive-sheet-mobile.png`.
- `expressions/`: eight transparent portraits, 900 × 750.
- `mouths/`: 22 transparent overlays, 300 × 240, with shared center and scale.

These outputs live in ignored `app/screenshots/ella-expression-motion/` and
are replaced on each run. Flutter geometry is the editable source.

## Open the interactive sheet

From the repository root, using Flutter on your PATH:

```sh
cd app/tool/mascot_sheet_preview
flutter run -d web-server --web-port 8765 --target ../../lib/mascot_sheet.dart
```

Open the localhost URL printed by Flutter. This small preview project bundles
the existing fonts through a relative symlink; it includes no voice model,
account services, or learner data.

Generate a release web build in the ignored
`app/tool/mascot_sheet_preview/build/web/` folder with:

```sh
flutter build web --release --no-web-resources-cdn --target ../../lib/mascot_sheet.dart
python3 -m http.server 8765 --bind 127.0.0.1 --directory build/web
```

Then open `http://127.0.0.1:8765`. Serve the build over HTTP; opening its
`index.html` directly with a `file:` URL does not load Flutter's runtime.

The sheet can also run on a device from `app/`:
`flutter run --target lib/mascot_sheet.dart`.

## Motion direction

| State | Timing | Movement |
| --- | --- | --- |
| Happy | 2.8 s loop | Soft eyes, closed smile, gentle float |
| Proud | 1.1 s once | Joyful eyes, open grin, squash and one buoyant hop; settles into proud face |
| Surprised | 0.7 s once | Wide eyes, round mouth, quick lift and settle |
| Confused | 1.4 s once | One raised brow, asymmetric ears, small smile, questioning lean |
| Head tilt | 1.6 s once | Closed smile, 9° tilt and hold |
| Listening | 3.6 s loop | Lifted ears, quiet mouth, focused gaze, small nod |
| Home eager | 2.2 s loop | Bright eyes, open smile, perked ears, light bounce |
| Home happy | 3.2 s loop | Relaxed eyes, broader smile, slow sway |

Facial changes blend over the existing 160 ms face transition. Reduced-motion
settings hold a static expression. A new `expressionToken` replays a reaction.
The expression, body movement, and speaking mouth are separate inputs.

## Reuse in Flutter

```dart
import 'package:ella/widgets/mascot/ella_mascot.dart';

EllaMascot(
  spec: MascotSpec.home,
  tracker: gaze,
  expression: EllaExpression.homeEager,
);
```

Use `EllaExpression.proud` with a changing `expressionToken` for achievements.
Use `animate: false` and `motionProgress: 0.5` for a deterministic still.
All eight expressions work with every existing `MascotSpec` placement.

Home selects eager by default and happy after a completed non-placement talk
in the current session. `HomeScreen(mood: EllaHomeMood.happy)` can override it.
Both conversation and placement screens use the shared listening state.

## Live speech

Live phoneme-aligned speech is connected in both conversation and placement.
The existing on-device voice now returns its own sound durations from the same
inference as the waveform. Sentence pause edits preserve alignment. Playback,
replay, buffering, and cancellation drive the shared mouth rig through
`Voice.speechPlayback`. See the [native build and test guide](../../app/tool/native/README.md).

The standalone web sheet still has a silent, illustrative speech preview; the
real synthesis pipeline runs in the mobile app.

`EllaViseme.forPhoneme` accepts one tokenized IPA sound, as Piper's voice
writes it. Unknown sounds return rest. Spelling is not
phoneme alignment, and other languages need reviewed mappings. Multiple
sounds share visible shapes; these 22 poses are not 22 distinct phonemes.
Ella's IDs are local, not provider IDs. Diphthongs are anchor poses: glides
need successive cues, such as AW → OO, OY → EE, AY → EE, and EH → EE for EY.

Use the live controller in a speaking placement:

```dart
EllaMascot(
  spec: MascotSpec.conversation,
  tracker: gaze,
  pose: MascotPose.speaking,
  speechPlayback: voice.speechPlayback,
);
```

A standalone animation can still pass `speechMouth: track.sample(position)`.

The sampler eases across open-mouth boundaries over up to 100 ms, starting
the movement slightly before the next sound. Opening and closing take up to
80 ms; M/B/P reach a full seal at their boundary and hold it for the sound.
Short cues use shorter transitions. Gaps and the end return to rest, and
interruptions close immediately. A four-shape
version can use `EllaViseme.core`, with rest for silence, but it cannot convey
the consonant contacts in the full set.

[Duolingo's account](https://blog.duolingo.com/world-character-visemes/)
confirms 20+ mouth designs per character and phoneme timing from speech
recognition/pronunciation models, with independent mouth and body states.
[Microsoft's viseme reference](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme)
describes a 22-pose English starting palette. Ella's drawings are original
extensions of this app's mascot; her grouping deliberately combines both TH
sounds into one visible tongue-between-teeth pose.

## Validation and regeneration

```sh
cd app
flutter analyze --no-pub
flutter test --no-pub
flutter test --no-pub tool/render_mascot_sheet.dart
```

The export tool regenerates every PNG above. Tests cover phoneme mapping,
silence/gaps, stop and seek behavior, invalid timings, every expression at all
six placements, reduced motion, and desktop/phone sheet interactions.
