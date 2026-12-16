"""Turns the hero name into outlines, so the pigment can sit exactly on the HTML letters.

Run once, or again if the name, font, width, weight or letter spacing changes:
  python3 scripts/name-outline.py <variable-font.woff2> src/scene/nameOutline.json
"""
import json
import sys

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WORDS = ["Divyansh", "Khatter"]
WIDTH, WEIGHT, LETTER_SPACING, CURVE_STEPS = 122, 800, -0.05, 5

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wdth": WIDTH, "wght": WEIGHT})
upm = font["head"].unitsPerEm
cmap, glyphs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]


def flatten(name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    contours, current, at = [], [], (0, 0)
    for op, args in pen.value:
        if op == "moveTo":
            current, at = [args[0]], args[0]
        elif op == "lineTo":
            current.append(args[0])
            at = args[0]
        elif op == "qCurveTo":
            points = list(args)
            for i, ctrl in enumerate(points[:-1]):
                last = i == len(points) - 2
                end = points[-1] if last else tuple((a + b) / 2 for a, b in zip(ctrl, points[i + 1]))
                for s in range(1, CURVE_STEPS + 1):
                    t = s / CURVE_STEPS
                    current.append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e for a, c, e in zip(at, ctrl, end)))
                at = end
        elif op == "curveTo":
            c1, c2, end = args
            for s in range(1, CURVE_STEPS + 1):
                t = s / CURVE_STEPS
                current.append(tuple((1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d for a, b, c, d in zip(at, c1, c2, end)))
            at = end
        elif op in ("closePath", "endPath"):
            contours.append(current)
    return contours


words = []
for word in WORDS:
    x, contours = 0.0, []
    for char in word:
        name = cmap[ord(char)]
        for contour in flatten(name):
            contours.append([round(v, 4) for px, py in contour for v in (x + px / upm, py / upm)])
        x += hmtx[name][0] / upm + LETTER_SPACING
    words.append({"text": word, "advance": round(x, 4), "contours": contours})

metrics = font["hhea"]
json.dump(
    {"ascent": metrics.ascent / upm, "descent": -metrics.descent / upm, "words": words},
    open(sys.argv[2], "w"),
    separators=(",", ":"),
)
