# Island pets

Six friends, each an animal from an island, share one body and one set of stage anchors. Kiko’s artwork is approved. Start a new friend from the shared body and stage anchors, with Kiko as the visual reference.

| Friend | Animal | From | Review sheet | Rebuild its poses |
| --- | --- | --- | --- | --- |
| Kiko | Ring-tailed lemur | Madagascar | [kiko/preview.png](kiko/preview.png) | `python3 design_src/pets/export.py` |
| Nuka | Polar bear | Greenland | [nuka/preview.png](nuka/preview.png) | `python3 design_src/pets/nuka/generate.py` |
| Pip | Dodo | Mauritius | [pip/preview.png](pip/preview.png) | `python3 design_src/pets/pip/generate.py` |
| Taru | Sri Lankan leopard | Sri Lanka | [taru/preview.png](taru/preview.png) | `python3 design_src/pets/taru/generate.py` |
| Moss | Galápagos giant tortoise | Santa Cruz Island, Galápagos | [moss/preview.png](moss/preview.png) | `python3 design_src/pets/moss/generate.py` |
| Tilly | Tasmanian devil | Tasmania, Australia | [tilly/preview.png](tilly/preview.png) | `python3 design_src/pets/tilly/generate.py` |

Each friend’s folder holds its `features.svg`, a `baby`, `young` and `grown` folder of poses, `profile.svg` (its profile card) and `profile.json` (the card’s text). Each stage folder contains `happy.svg`, `excited.svg`, `proud.svg`, `sleepy.svg` and `thinking.svg`. Each file is a self-contained, transparent 320 × 420 front view.

## Kiko · Madagascar

[Review sheet](kiko/preview.png) · [Profile card](kiko/profile.svg) · [Profile text](kiko/profile.json)

The grown lemur follows Kiko in the supplied Talk partners card. The outward tips of the eye masks, the cream eye whites around dark pupils, the small nose and the rising smile define the face. The tail rises on the viewer’s left and curls across the lower body. The yellow background belongs to the review card.

| Stage | Resting artwork | Growth detail |
| --- | --- | --- |
| Baby | [Front view](kiko/baby/happy.svg) | Rounder ears and masks. A banded tail peeks out beside the hip. |
| Young | [Front view](kiko/young/happy.svg) | The ears gain points. The longer tail makes its first curl across the belly. |
| Grown | [Front view](kiko/grown/happy.svg) | The eye masks take their swept shape. The tail curls higher and gains more rings. |

## Placement and animation

[anchors.json](rig/anchors.json) records each stage’s head top, head width, neck, back, body and eye positions. The common body stands at `[160, 404]`. Head width is measured across the dome at the neck line, excluding the ears. Coordinates increase to the right and down.

The artwork groups sit under `stage`. Its SVG matrix scales all parts around the floor. The named `ears`, `eyes`, `mouth` and `tail` groups can be animated independently. Each eye and ear also has a left and right group, named from the viewer’s perspective. Keep the eye masks still during a blink and move the glint with its pupil. The tail’s clipping path and rings travel together.

The five empty `wear-` groups mark the head, face, neck and body slots, and, at the very back, `wear-back`. Nothing is worn on the back, because a pet is only ever seen from the front: `wear-back` is where the part of an item behind the pet goes, such as the loop of a scarf or a lei. Nothing is worn on the body either: the closet has no body slot, and the app leaves `wear-body` out. An item drawn in grown coordinates inherits the stage transform when placed in its slot. The young and grown tails pass in front of the lower body.

## Editable sources

[body.svg](rig/body.svg) contains the common silhouette, feet and arms. [features.svg](kiko/features.svg) contains Kiko’s stage features and expressions. Run `python3 design_src/pets/export.py` from the repository root to regenerate Kiko’s 15 standalone poses and the placement JSON. Each other friend’s `generate.py` builds its poses from the same body and anchors and its own `features.svg`, using the helpers in `export.py`.
