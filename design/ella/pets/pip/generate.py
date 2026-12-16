"""Rebuild Pip's poses with python3 design_src/pets/pip/generate.py."""

import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from export import EXPRESSIONS, MIRROR, copy_part, node, parts


# Muted plumage and darker sweep from the Ella orange (#FF7A00) family.
PLUMAGE = {
    "#59B9B0": "#CF9D7D",
    "#50AFA6": "#BF8E70",
    "#50ADA5": "#BA8262",
    "#469D95": "#D4813E",
}
BILL_SCALE = {"baby": (0.60, 0.56), "young": (0.80, 0.78), "grown": (1, 1)}
BROW_POSES = {
    "happy": ((123, 194, -4), (196, 193, 6)),
    "excited": ((122, 187, -12), (197, 188, 12)),
    "proud": ((125, 199, 9), (196, 195, -12)),
    "sleepy": ((125, 205, 12), (194, 205, -12)),
    "thinking": ((122, 188, -18), (195, 200, -25)),
}


def pair(features, part, group_id, side_id):
    group = node("g", id=group_id)
    group.append(copy_part(features, part, f"{side_id}-left"))
    group.append(copy_part(features, part, f"{side_id}-right", MIRROR))
    return group


def render(rig, body, features, stage, mood):
    w, h = rig["canvas"]
    svg = node("svg", width=str(w), height=str(h), viewBox=f"0 0 {w} {h}")
    title = node("title")
    title.text = f"Pip, {stage} and {mood}"
    svg.append(title)
    matrix = " ".join(f"{n:g}" for n in rig["stages"][stage]["canonicalToStage"])
    bird = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(bird)
    bird.append(node("g", id="wear-back"))
    bird.append(copy_part(features, f"tail-{stage}", "tail"))
    bird.append(pair(features, f"ear-{stage}", "ears", "ear"))
    bird.append(copy_part(body, "feet", "feet"))
    bird.append(pair(features, "toes", "toes", "foot-detail"))
    bird.append(copy_part(body, "arms", "arms"))
    bird.append(copy_part(body, "body", "body"))
    bird.append(pair(features, f"wing-{stage}", "wings", "wing"))
    bird.append(node("g", id="wear-body"))
    bird.append(node("g", id="wear-neck"))
    bird.append(copy_part(features, f"face-{stage}", "face-patch"))

    brows = node("g", id="brows")
    eyes = node("g", id="eyes")
    for side, (bx, by, angle) in zip(("left", "right"), BROW_POSES[mood]):
        flip = " scale(-1 1)" if side == "right" else ""
        brows.append(copy_part(features, "brow", f"brow-{side}",
                               f"translate({bx} {by}) rotate({angle}){flip}"))
        ex, ey = rig["stages"]["grown"][f"eye{side.title()}"]
        eye = copy_part(features, f"eye-{mood}", f"eye-{side}", f"translate({ex:g} {ey:g})")
        if side == "right" and mood in ("happy", "excited"):
            eye.find("./*[@data-part='pupil']").set("transform", "translate(-3 0)")
        eyes.append(eye)
    bird.extend([brows, eyes])

    sx, sy = BILL_SCALE[stage]
    mouth = node("g", id="mouth", transform=f"translate(158 236) scale({sx} {sy}) translate(-158 -236)")
    mouth.append(copy_part(features, f"jaw-{mood}", "lower-bill"))
    tilt = {"excited": -7, "proud": -6, "thinking": 4}.get(mood, 0)
    mouth.append(copy_part(features, "bill", "upper-bill", f"rotate({tilt} 131 245)"))
    bird.append(mouth)
    bird.append(node("g", id="wear-face"))
    bird.append(node("g", id="wear-head"))
    return svg


def main():
    rig_dir = HERE.parent / "rig"
    rig = json.loads((rig_dir / "anchors.json").read_text())
    body = parts(rig_dir / "body.svg")
    for group in body.values():
        for shape in group.iter():
            if shape.get("fill") in PLUMAGE:
                shape.set("fill", PLUMAGE[shape.get("fill")])
    features = parts(HERE / "features.svg")
    for stage in rig["stages"]:
        folder = HERE / stage
        folder.mkdir(exist_ok=True)
        for mood in EXPRESSIONS:
            svg = render(rig, body, features, stage, mood)
            ET.indent(svg, space="  ")
            (folder / f"{mood}.svg").write_text(ET.tostring(svg, encoding="unicode") + "\n")


if __name__ == "__main__":
    main()
