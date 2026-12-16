# Rewards art

Approved one by one from the
[rewards art brief](https://claude.ai/artifact/F7PmT2nRsNfn5rJVj57beQ), whose
Decisions table lists each item's colours. Nothing in the app draws the chests
or the souvenirs yet; #433 wires them in. Every file is flat filled paths, with
no strokes, gradients, opacity, text or images, so each path can be redrawn in
code.

## Chests

Each chest comes closed and open, with the same groups in both: `base`, `lid`,
`inside` (the dark inside seen when it's open) and `glow` (fades in over the
open chest).

| Chest | Files | viewBox | Lid hinge | Notes |
| --- | --- | --- | --- | --- |
| Daily | `chest-daily-closed.svg`, `chest-daily-open.svg` | `0 0 160 160` | (80, 74), back edge (34, 74) to (126, 74) | Teal band |
| Island | `chest-island-closed.svg`, `chest-island-open.svg` | `0 0 240 240` | (120, 112), back edge (50, 112) to (190, 112) | `island-colour` takes each island's colour; drawn #68B506 |

## Souvenirs

One per island, drawn once on the pets' shared body in the grown stage's
320 × 420 box (`../pets/rig/`), so it fits every pet at every stage. `front`
is drawn over the pet; `back`, where there is one, behind it, as the part of a
strap, a lei or a scarf that goes round the back of the neck. Each has a
closet-tile icon, `souvenir-<island>-icon.svg`, viewBox `0 0 88 88`.

Every souvenir is worn on the head, the face or the neck, and has to be seen
there from the front, at the size it shows: a pet is only ever drawn facing
the learner, so nothing is worn on its back. Nothing is worn on its body
either: the closet has no body slot.

| Island | Souvenir | Slot | Groups |
| --- | --- | --- | --- |
| Iceland | Pom-pom hat | head | front |
| Greenland | Snow goggles | face | front |
| Manhattan | Foam crown | head | front |
| Galápagos | Binoculars | neck | back, front |
| Hawaii | Flower lei | neck | back, front |
| New Zealand | Cream wool scarf | neck | back, front |
| Japan | Origami crane clip | head | front |
| Singapore | Merlion hat | head | front |

Komodo and Andaman have none for now. Their scale cape and turtle-shell
backpack were worn on the back, where they could never be seen, so they were
taken out on 3 Dec 2026; each island's souvenir is to be drawn again, to be
worn in front.

Great Britain and Jamaica have none for now either. Their double-decker bus
pin and doctor-bird pin were worn on the body, so they were taken out with the
body slot on 4 Dec 2026; each is to be drawn again for the head, the face or
the neck.

Sri Lanka, Maldives, Mauritius, Madagascar and Venice keep the souvenirs drawn
in `app/lib/widgets/pets/closet_art.dart`.
