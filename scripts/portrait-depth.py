"""Builds public/avatar-depth.webp from two depth maps of the portrait.

Usage: python scripts/portrait-depth.py <full depth> <face depth>

Both maps come from MoGe 2 (white is near): one of the whole photo and one of the
square crop around the head given by FACE. The face has far more detail in its own
map, so it replaces the head of the first one.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 400
# Left, top and side of the head crop, in pixels of the photo at 400 px.
FACE = (112, 38, 180)
OUTPUT = Path(__file__).parent.parent / "public" / "avatar-depth.webp"


def read(path: str, size: int) -> np.ndarray:
    image = Image.open(path).convert("L").resize((size, size), Image.Resampling.LANCZOS)
    return np.asarray(image, dtype=np.float32) / 255


def spread(values: np.ndarray, low: float, high: float) -> np.ndarray:
    return np.clip((values - low) / (high - low), 0, 1)


def main() -> None:
    body = spread(read(sys.argv[1], SIZE), 0.05, 1) * 0.8
    left, top, side = FACE
    head = np.zeros((SIZE, SIZE), dtype=np.float32)
    face = read(sys.argv[2], side)
    # Each map has its own scale, so the farthest part of the head sets the lowest point.
    skull = face[: int(side * 0.65)]
    low = float(np.percentile(skull[skull > 0.02], 4))
    head[top : top + side, left : left + side] = spread(face, low, 1)

    # The head fades into the body along the neck.
    rows = np.arange(SIZE, dtype=np.float32)[:, None] / SIZE
    weight = 1 - np.clip((rows - 0.45) / 0.07, 0, 1)
    depth = head * weight + body * (1 - weight)
    Image.fromarray((depth * 255).astype(np.uint8)).save(OUTPUT, quality=90)


if __name__ == "__main__":
    main()
