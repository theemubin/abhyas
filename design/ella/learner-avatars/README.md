# Learner avatars

Six avatars a learner picks to stand for them on Profile and their level's
page. Five follow a reference sheet of characters; Blue Gem is an original
sixth in the same style. Each SVG is drawn at the size it keeps against the
others.

| Avatar | Source | Stored as | Face |
| --- | --- | --- | --- |
| Purple Pebble | `purple-pebble.svg` | `beat` | Closed curved eyes; a small bean-shaped smile below the right eye |
| Orange Capsule | `orange-capsule.svg` | `nook` | Dot eyes high on the body; a round mouth below the left eye. A flat bottom with soft corners |
| Blue Gem | `blue-gem.svg` | `dash` | Dot eyes near the centre; a small closed U-smile |
| Pink Capsule | `pink-capsule.svg` | `pixa` | Dot eyes and a small U-smile, left of centre |
| Green Orb | `green-orb.svg` | `lumo` | Dot eyes just below the centre; a kidney-bean smirk below-right, kin to Purple Pebble's |
| Teal Arch | `teal-arch.svg` | `orbit` | Dot eyes high and left of centre; an open D-shaped smile |

Bodies use Ella's colours: purple `#9347DD`, orange `#FF7A00`, blue
`#5B7DEF`, pink `#FF3181`, green `#68B506` and teal `#12A594`. All but pink
have a darker sweep across the lower right, clipped to the body. Faces are
black. Each SVG names its `body`, `eyes` and `mouth`, and its `viewBox` leaves
2 units of room round the body.

## In the app

`app/lib/widgets/learner_avatar.dart` draws each one from its SVG's paths and
colours, at the SVG's own size, so they keep their sizes against each other.
Each stands centred on the floor of the 152×108 box the layout keeps, and the
card's edge or the level page's step bar hides only a sliver of its foot. On
arrival, and when another is picked, it hops twice, the second lower, landing
with a squash. Then it breathes gently on its floor, as Ella's talk partners
do: 2.5% wider and 3.5% taller at the top of each breath, one every 4.2s. Dot
eyes follow touches and blink with Ella's; Purple Pebble's closed eyes stay
still. With reduced motion on, nothing moves.

The server stores each under the name of the avatar it replaced, the one of
its colour (`supabase/schema/0018_avatars.sql`): coral became pink and light
purple became teal.
