"""Rebuild Taru's 15 standalone poses with python3 design_src/pets/taru/generate.py."""

from copy import deepcopy
import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from export import EXPRESSIONS, MIRROR, XLINK, copy_part, node, parts


# Golden coat and lower-right sweep in Ella's orange family (#FF7A00).
COAT = {
    "#59B9B0": "#F6AD55",
    "#50AFA6": "#E79D47",
    "#50ADA5": "#EAA04B",
    "#469D95": "#D38B3F",
}
BROWS = {
    "happy": ((123, 194, -3), (197, 194, 3)),
    "excited": ((122, 189, -10), (198, 189, 10)),
    "proud": ((124, 197, 9), (196, 192, -11)),
    "sleepy": ((125, 205, 13), (195, 205, -13)),
    "thinking": ((124, 199, 20), (195, 187, -21)),
}
SNOUT_SCALE = {"baby": 0.78, "young": 0.91, "grown": 1}


def coat_markings(features, stage, body):
    # Expand the editable spot symbols into paths, clipped to the shared dome.
    result = node("g", id="coat-markings")
    clip = node("clipPath", id="coat-edge")
    clip.append(node("path", d=body["body"][0].get("d")))
    result.append(clip)
    marks = node("g", **{"clip-path": "url(#coat-edge)"})
    for placement in features[f"spots-{stage}"]:
        source = placement.get(f"{{{XLINK}}}href")[1:]
        mark = deepcopy(features[source])
        del mark.attrib["id"]
        mark.set("transform", placement.get("transform"))
        marks.append(mark)
    result.append(marks)
    return result


def render(rig, body, features, stage, mood):
    width, height = rig["canvas"]
    svg = node("svg", width=str(width), height=str(height), viewBox=f"0 0 {width} {height}")
    title = node("title")
    title.text = f"Taru, {stage} and {mood}"
    svg.append(title)
    matrix = " ".join(f"{n:g}" for n in rig["stages"][stage]["canonicalToStage"])
    cat = node("g", id="stage", transform=f"matrix({matrix})")
    svg.append(cat)
    cat.append(node("g", id="wear-back"))
    cat.append(copy_part(features, f"tail-{stage}", "tail"))
    ears = node("g", id="ears")
    ears.append(copy_part(features, f"ear-{stage}", "ear-left"))
    ears.append(copy_part(features, f"ear-{stage}", "ear-right", MIRROR))
    cat.append(ears)
    for part in ("feet", "arms", "body"):
        cat.append(copy_part(body, part, part))
    cat.append(coat_markings(features, stage, body))
    cat.append(node("g", id="wear-body"))
    cat.append(node("g", id="wear-neck"))
    cat.append(copy_part(features, f"muzzle-{stage}", "muzzle"))
    if stage == "grown":
        cat.append(copy_part(features, "whiskers", "whiskers-left"))
        cat.append(copy_part(features, "whiskers", "whiskers-right", MIRROR))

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
    cat.extend([brows, eyes])
    snout = f"translate(160 248) scale({SNOUT_SCALE[stage]}) translate(-160 -248)"
    cat.append(copy_part(features, f"mouth-{mood}", "mouth", snout))
    cat.append(copy_part(features, "nose", "nose", snout))
    cat.append(node("g", id="wear-face"))
    cat.append(node("g", id="wear-head"))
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
            svg = render(rig, body, features, stage, mood)
            ET.indent(svg, space="  ")
            (folder / f"{mood}.svg").write_text(ET.tostring(svg, encoding="unicode") + "\n")


if __name__ == "__main__":
    main()
