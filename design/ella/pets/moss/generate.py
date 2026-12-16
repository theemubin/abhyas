"""Rebuild the standalone poses with python3 design_src/pets/moss/generate.py."""

import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from export import EXPRESSIONS, MIRROR, copy_part, node, parts


# Skin tints and shell shades are based on Ella green (#68B506).
SKIN = {"#59B9B0": "#A6CF6F", "#50AFA6": "#94BF61",
        "#50ADA5": "#86AF5A", "#469D95": "#80A553"}
SHELL_SCALE = {"baby": (.83, .84), "young": (.94, .94), "grown": (1, 1)}
SCUTES = (("shoulder", 68, 211), ("side", 46, 265), ("hip", 31, 313))
BROWS = {
    "happy": ((124, 194, 0), (196, 194, 0)),
    "excited": ((123, 187, -7), (197, 187, 7)),
    "proud": ((125, 198, 9), (196, 195, -9)),
    "sleepy": ((125, 205, 13), (195, 205, -13)),
    "thinking": ((122, 188, -16), (195, 200, -22)),
}


def shell(features, stage, placement):
    dome = copy_part(features, "dome", "carapace")
    group = node("g", id="shell", transform=placement)
    group.append(dome)
    clip = node("clipPath", id="shell-edge")
    clip.append(node("path", d=dome.get("d")))
    group.append(clip)
    pattern = node("g", **{"clip-path": "url(#shell-edge)"})
    if stage != "baby":
        for side, transform in (("left", ""), ("right", MIRROR)):
            flank = node("g", id=f"plates-{side}")
            if transform:
                flank.set("transform", transform)
            for name, cx, cy in SCUTES:
                plate = copy_part(features, f"{name}-plate", f"{name}-{side}")
                flank.append(plate)
                if stage == "grown":
                    for scale, paint in ((.75, "#58793F"), (.60, "#8DA75B"), (.38, "#74914C")):
                        inset = f"translate({cx} {cy}) scale({scale}) translate({-cx} {-cy})"
                        flank.append(node("path", d=plate.get("d"), fill=paint, transform=inset))
            pattern.append(flank)
    pattern.append(copy_part(features, "shell-lip", "shell-rim"))
    group.append(pattern)
    return group


def render(rig, body, features, stage, mood):
    w, h = rig["canvas"]
    svg = node("svg", width=str(w), height=str(h), viewBox=f"0 0 {w} {h}")
    title = node("title")
    title.text = f"Moss, {stage} and {mood}"
    svg.append(title)
    matrix = " ".join(f"{n:g}" for n in rig["stages"][stage]["canonicalToStage"])
    pose = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(pose)
    sx, sy = SHELL_SCALE[stage]
    placement = f"translate(160 357) scale({sx} {sy}) translate(-160 -357)"
    pose.append(copy_part(features, "tail", "tail", placement))
    pose.append(shell(features, stage, placement))
    pose.append(node("g", id="wear-back"))
    for part in ("feet", "arms", "body"):
        pose.append(copy_part(body, part, part))
    pose.append(copy_part(features, "claws", "claws-left"))
    pose.append(copy_part(features, "claws", "claws-right", MIRROR))
    pose.append(copy_part(features, "plastron", "plastron"))
    pose.append(copy_part(features, "foreleg", "foreleg-left"))
    pose.append(copy_part(features, "foreleg", "foreleg-right", MIRROR))
    pose.append(node("g", id="wear-body"))
    if stage != "baby":
        pose.append(copy_part(features, "fold-short", "lower-fold"))
    if stage == "grown":
        pose.append(copy_part(features, "fold-wide", "upper-fold"))
    pose.append(node("g", id="wear-neck"))
    pose.append(copy_part(features, f"forehead-{stage}", "forehead"))
    ears = node("g", id="ears")
    ears.append(copy_part(features, "ear", "ear-left"))
    ears.append(copy_part(features, "ear", "ear-right", MIRROR))
    pose.append(ears)
    brows = node("g", id="brows")
    eyes = node("g", id="eyes")
    for side, (bx, by, angle) in zip(("left", "right"), BROWS[mood]):
        flip = " scale(-1 1)" if side == "right" else ""
        brows.append(copy_part(features, "brow", f"brow-{side}",
                               f"translate({bx} {by}) rotate({angle}){flip}"))
        x, y = rig["stages"]["grown"][f"eye{side.title()}"]
        eye = copy_part(features, f"eye-{mood}", f"eye-{side}", f"translate({x:g} {y:g})")
        if side == "right" and mood in ("happy", "excited"):
            eye.find("./*[@data-part='pupil']").set("transform", "translate(-3 0)")
        eyes.append(eye)
    pose.extend([brows, eyes])
    scale = {"baby": .82, "young": .93, "grown": 1}[stage]
    snout = f"translate(160 245) scale({scale}) translate(-160 -245)"
    pose.append(copy_part(features, "beak", "beak", snout))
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
            if shape.get("fill") in SKIN:
                shape.set("fill", SKIN[shape.get("fill")])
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
