"""Rebuild Tilly’s 15 poses with python3 design_src/pets/tilly/generate.py."""

import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from export import EXPRESSIONS, MIRROR, copy_part, node, parts


# Ella's ink with Kiko's teal undertone. The coat deepens with age.
# Each palette colours the shared dome, sweep, arms and feet in that order.
COAT = {
    "baby": ("#576560", "#4C5A55", "#4A5852", "#404F49"),
    "young": ("#485752", "#3F4E49", "#3C4B45", "#34433D"),
    "grown": ("#3C4A45", "#34433E", "#32413B", "#2B3933"),
}
MUZZLE_SCALE = {"baby": 0.73, "young": 0.88, "grown": 1}
EAR_TILTS = {"excited": (8, -8), "proud": (2, 3), "sleepy": (-14, 14), "thinking": (7, 17)}
BROWS = {
    "happy": ((125, 192, -5), (195, 192, 5)),
    "excited": ((123, 188, -13), (196, 187, 9)),
    "proud": ((125, 195, 15), (196, 190, -14)),
    "sleepy": ((125, 203, 13), (195, 203, -13)),
    "thinking": ((125, 198, 23), (195, 187, -15)),
}


def pair(features, source, group_name, part_name):
    group = node("g", id=group_name)
    group.append(copy_part(features, source, f"{part_name}-left"))
    group.append(copy_part(features, source, f"{part_name}-right", MIRROR))
    return group


def render(rig, body, features, kiko, stage, mood):
    width, height = rig["canvas"]
    svg = node("svg", width=str(width), height=str(height), viewBox=f"0 0 {width} {height}")
    title = node("title")
    title.text = f"Tilly, {stage} and {mood}"
    svg.append(title)
    matrix = " ".join(f"{n:g}" for n in rig["stages"][stage]["canonicalToStage"])
    pose = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(pose)
    pose.append(node("g", id="wear-back"))
    pose.append(copy_part(features, f"tail-{stage}", "tail"))
    ears = pair(features, f"ear-{stage}", "ears", "ear")
    left_tilt, right_tilt = EAR_TILTS.get(mood, (0, 0))
    ears[0].set("transform", f"rotate({left_tilt} 98 185)")
    ears[1].set("transform", f"rotate({right_tilt} 222 185) {MIRROR}")
    pose.append(ears)

    coat, sweep, arms, feet = COAT[stage]
    for part, colour in (("feet", feet), ("arms", arms)):
        group = copy_part(body, part, part)
        group.set("fill", colour)
        pose.append(group)
    dome = copy_part(body, "body", "body")
    dome[0].set("fill", coat)
    dome[1].set("fill", sweep)
    pose.append(dome)
    if stage != "baby":
        pose.append(pair(features, f"cheek-{stage}", "cheeks", "cheek"))
    pose.append(copy_part(features, f"markings-{stage}", "coat-markings"))
    pose.append(node("g", id="wear-body"))
    pose.append(node("g", id="wear-neck"))

    brows = node("g", id="brows")
    eyes = node("g", id="eyes")
    # Use Kiko's eye whites, pupils and glints directly. A light lid reads on dark fur.
    eye_parts = features if mood == "sleepy" else kiko
    eye_id = "eye-open" if mood == "happy" else f"eye-{mood}"
    for side, (bx, by, angle) in zip(("left", "right"), BROWS[mood]):
        flip = " scale(-1 1)" if side == "right" else ""
        brows.append(copy_part(features, "brow", f"brow-{side}",
                               f"translate({bx} {by}) rotate({angle}){flip}"))
        x, y = rig["stages"]["grown"][f"eye{side.title()}"]
        eye = copy_part(eye_parts, eye_id, f"eye-{side}", f"translate({x:g} {y:g})")
        pupil = eye.find("./*[@data-part='pupil']")
        if side == "right" and pupil is not None and mood != "thinking":
            pupil.set("transform", "translate(-4 0)")
        eyes.append(eye)
    pose.extend((brows, eyes))

    snout = f"translate(160 242) scale({MUZZLE_SCALE[stage]}) translate(-160 -242)"
    pose.append(copy_part(features, "muzzle", "muzzle", snout))
    if stage != "baby":
        whiskers = pair(features, f"whiskers-{stage}", "whiskers", "whiskers")
        whiskers.set("transform", snout)
        pose.append(whiskers)
    pose.append(copy_part(features, f"mouth-{mood}", "mouth", snout))
    pose.append(node("g", id="wear-face"))
    pose.append(node("g", id="wear-head"))
    return svg


def main():
    rig_dir = HERE.parent / "rig"
    rig = json.loads((rig_dir / "anchors.json").read_text())
    body = parts(rig_dir / "body.svg")
    features = parts(HERE / "features.svg")
    kiko = parts(HERE.parent / "kiko/features.svg")
    for stage in rig["stages"]:
        folder = HERE / stage
        folder.mkdir(exist_ok=True)
        for mood in EXPRESSIONS:
            pose = render(rig, body, features, kiko, stage, mood)
            ET.indent(pose, space="  ")
            (folder / f"{mood}.svg").write_text(ET.tostring(pose, encoding="unicode") + "\n")


if __name__ == "__main__":
    main()
