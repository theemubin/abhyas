"""Rebuild Nuka's 15 transparent poses with python3 design_src/pets/nuka/generate.py."""

import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from export import EXPRESSIONS, MIRROR, copy_part, node, parts


# Icy tints of Ella blue (#5B7DEF) for the shared rig.
COAT = {
    "#59B9B0": "#DCE7FC",
    "#50AFA6": "#C8D8F3",
    "#50ADA5": "#CADAF4",
    "#469D95": "#B8CAEA",
}
# (x, y, angle) for the viewer's left and right eyebrows.
BROWS = {
    "happy": ((124, 195, 0), (196, 195, 0)),
    "excited": ((123, 191, -6), (197, 191, 6)),
    "proud": ((124, 197, 12), (196, 194, -12)),
    "sleepy": ((125, 205, 15), (195, 205, -15)),
    "thinking": ((124, 201, 26), (195, 190, -20)),
}


def pose_svg(rig, body, features, stage, mood):
    width, height = rig["canvas"]
    svg = node("svg", width=str(width), height=str(height), viewBox=f"0 0 {width} {height}")
    title = node("title")
    title.text = f"Nuka, {stage} and {mood}"
    svg.append(title)
    matrix = " ".join(f"{n:g}" for n in rig["stages"][stage]["canonicalToStage"])
    pose = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(pose)
    pose.append(node("g", id="wear-back"))
    pose.append(copy_part(features, f"tail-{stage}", "tail"))
    ears = node("g", id="ears")
    ears.append(copy_part(features, f"ear-{stage}", "ear-left"))
    ears.append(copy_part(features, f"ear-{stage}", "ear-right", MIRROR))
    pose.append(ears)
    if stage == "grown":
        pose.append(copy_part(features, "cheek-grown", "cheek-left"))
        pose.append(copy_part(features, "cheek-grown", "cheek-right", MIRROR))
    for part in ("feet", "arms", "body"):
        pose.append(copy_part(body, part, part))
    if stage != "baby":
        pose.append(copy_part(features, f"chest-{stage}", "chest"))
    pose.append(node("g", id="wear-body"))
    pose.append(node("g", id="wear-neck"))
    pose.append(copy_part(features, f"muzzle-{stage}", "muzzle"))

    brows = node("g", id="brows")
    eyes = node("g", id="eyes")
    for side, (x, y, angle) in zip(("left", "right"), BROWS[mood]):
        flip = " scale(-1 1)" if side == "right" else ""
        placement = f"translate({x} {y}) rotate({angle}){flip}"
        brows.append(copy_part(features, "brow", f"brow-{side}", placement))
        x, y = rig["stages"]["grown"][f"eye{side.title()}"]
        eye = copy_part(features, f"eye-{mood}", f"eye-{side}", f"translate({x:g} {y:g})")
        pupil = eye.find("./*[@data-part='pupil']")
        if side == "right" and pupil is not None and mood in ("happy", "excited"):
            pupil.set("transform", "translate(-2.4 0)")
        eyes.append(eye)
    pose.extend([brows, eyes])
    scale = {"baby": 0.82, "young": 0.92, "grown": 1}[stage]
    snout = f"translate(160 250) scale({scale}) translate(-160 -250)"
    pose.append(copy_part(features, "nose", "nose", snout))
    pose.append(copy_part(features, f"mouth-{mood}", "mouth", snout))
    pose.append(node("g", id="wear-face"))
    pose.append(node("g", id="wear-head"))
    return svg


def main():
    rig_dir = HERE.parent / "rig"
    rig = json.loads((rig_dir / "anchors.json").read_text())
    body = parts(rig_dir / "body.svg")
    for group in body.values():
        for shape in group.iter():
            if shape.get("fill") in COAT:
                shape.set("fill", COAT[shape.get("fill")])
    features = parts(HERE / "features.svg")
    for stage in rig["stages"]:
        folder = HERE / stage
        folder.mkdir(exist_ok=True)
        for mood in EXPRESSIONS:
            svg = pose_svg(rig, body, features, stage, mood)
            ET.indent(svg, space="  ")
            (folder / f"{mood}.svg").write_text(ET.tostring(svg, encoding="unicode") + "\n")


if __name__ == "__main__":
    main()
