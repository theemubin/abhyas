"""Export Kiko's standalone stage artwork and the shared attachment points."""

from copy import deepcopy
import json
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
SVG = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", XLINK)

FLOOR = (160, 404)
SCALES = {"baby": 0.72, "young": 0.86, "grown": 1.0}
POINTS = {"headTop": (160, 150), "neck": (160, 284), "back": (160, 312),
          "body": (160, 340), "face": (160, 218),
          "eyeLeft": (127, 218), "eyeRight": (193, 218)}
HEAD_WIDTH = 194  # The dome crosses the neck line at x=63 and x=257.
EXPRESSIONS = ("happy", "excited", "proud", "sleepy", "thinking")
MIRROR = "translate(320 0) scale(-1 1)"


def node(tag, **attrs):
    return ET.Element(f"{{{SVG}}}{tag}", attrs)


def parts(path):
    return {e.get("id"): e for e in ET.parse(path).iter() if e.get("id")}


def copy_part(source, part, name, transform=None):
    result = deepcopy(source[part])
    result.set("id", name)
    if transform:
        result.set("transform", transform)
    return result


def anchors():
    stages = {}
    for stage, scale in SCALES.items():
        dx, dy = [round(value * (1 - scale), 2) for value in FLOOR]
        coords = {key: [round(x * scale + dx, 2), round(y * scale + dy, 2)]
                  for key, (x, y) in POINTS.items()}
        stages[stage] = {"canonicalToStage": [scale, 0, 0, scale, dx, dy],
                         **coords, "headWidth": round(HEAD_WIDTH * scale, 2)}
    return {"canvas": [320, 420], "floor": list(FLOOR), "stages": stages}


def tail_group(features, stage):
    tail = copy_part(features, f"tail-{stage}", "tail")
    # Expand the local use in the clip so static clients only need paths and a clipPath.
    clip = tail.find(f"{{{SVG}}}clipPath")
    clip.remove(clip[0])
    clip.append(node("path", d=features[f"edge-{stage}"].get("d")))
    return tail


def render(stage, expression, rig, body, features):
    svg = node("svg", width="320", height="420", viewBox="0 0 320 420")
    ET.SubElement(svg, f"{{{SVG}}}title").text = f"Kiko, {stage} and {expression}"
    matrix = " ".join(f"{v:g}" for v in rig["stages"][stage]["canonicalToStage"])
    pose = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(pose)
    pose.append(node("g", id="wear-back"))
    tail = tail_group(features, stage)
    if stage == "baby":
        pose.append(tail)

    ears = node("g", id="ears")
    pose.append(ears)
    ears.append(copy_part(features, f"ear-{stage}", "ear-left"))
    ears.append(copy_part(features, f"ear-{stage}", "ear-right", MIRROR))
    for part in ("feet", "arms", "body"):
        pose.append(deepcopy(body[part]))
    pose.append(node("g", id="wear-body"))
    if stage != "baby":
        pose.append(tail)
    pose.append(node("g", id="wear-neck"))

    masks = node("g", id="face-masks")
    masks.append(copy_part(features, f"mask-{stage}", "mask-left"))
    right = copy_part(features, f"mask-{stage}", "mask-right", MIRROR)
    if expression == "thinking":
        right.set("transform", "rotate(-8 193 218) " + MIRROR)
    masks.append(right)
    pose.append(masks)

    eyes = node("g", id="eyes")
    pose.append(eyes)
    source = "eye-open" if expression == "happy" else f"eye-{expression}"
    for side, point in (("left", "eyeLeft"), ("right", "eyeRight")):
        x, y = POINTS[point]
        eye = copy_part(features, source, f"eye-{side}", f"translate({x} {y})")
        pupil = eye.find("./*[@data-part='pupil']")
        if side == "right" and pupil is not None and expression != "thinking":
            pupil.set("transform", "translate(-4 0)")
        eyes.append(eye)
    pose.append(deepcopy(features["nose"]))
    pose.append(copy_part(features, f"mouth-{expression}", "mouth"))
    pose.append(node("g", id="wear-face"))
    pose.append(node("g", id="wear-head"))
    return svg


def main():
    rig = anchors()
    (ROOT / "rig/anchors.json").write_text(json.dumps(rig, indent=2) + "\n")
    body = parts(ROOT / "rig/body.svg")
    features = parts(ROOT / "kiko/features.svg")
    for stage in SCALES:
        folder = ROOT / "kiko" / stage
        folder.mkdir(exist_ok=True)
        for expression in EXPRESSIONS:
            svg = render(stage, expression, rig, body, features)
            ET.indent(svg, space="  ")
            (folder / f"{expression}.svg").write_text(
                ET.tostring(svg, encoding="unicode") + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
