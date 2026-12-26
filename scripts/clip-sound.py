"""Turns the sound of a published video into a small picture that the wall can raise.

Usage: python scripts/clip-sound.py <video> <start in seconds> <clip id>

Writes public/project/<clip id>-sound.webp: one column per frame of the clip (30 per
second) and one row per band, from low to high. Brighter is louder. It needs FFmpeg.
"""

import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RATE = 16_000
SECONDS = 6
FRAMES_PER_SECOND = 30
BANDS = 28
WINDOW = 1024
LOW, HIGH = 90, 7_000
OUTPUT = Path(__file__).parent.parent / "public" / "project"


def read_sound(video: str, start: float) -> np.ndarray:
    command = ["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(SECONDS), "-i", video]
    command += ["-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"]
    sound = np.frombuffer(subprocess.run(command, capture_output=True, check=True).stdout, dtype=np.float32)
    # A window before the first frame and another after the last one.
    return np.pad(sound, (WINDOW // 2, WINDOW))


def measure(sound: np.ndarray) -> np.ndarray:
    """Loudness of each band in each frame, from 0 to 1."""
    starts = np.arange(SECONDS * FRAMES_PER_SECOND) * RATE // FRAMES_PER_SECOND
    frames = np.stack([sound[at : at + WINDOW] for at in starts]) * np.hanning(WINDOW)
    power = np.abs(np.fft.rfft(frames, axis=1)) ** 2
    # Bands grow like the ear hears them: narrow at the bottom, wide at the top.
    edges = np.geomspace(LOW, HIGH, BANDS + 1) / RATE * WINDOW
    bands = [power[:, int(low) : max(int(low) + 1, int(high))].mean(axis=1) for low, high in zip(edges, edges[1:])]
    loudness = 10 * np.log10(np.stack(bands) + 1e-9)
    # High bands are always quieter, so each one is lifted to be seen.
    loudness += np.linspace(0, 16, BANDS)[:, None]
    top = np.percentile(loudness, 99.7)
    return np.clip((loudness - top + 42) / 42, 0, 1) ** 1.6


def main() -> None:
    video, start, clip = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    picture = (measure(read_sound(video, start)) * 255).astype(np.uint8)
    Image.fromarray(picture).save(OUTPUT / f"{clip}-sound.webp", lossless=True)


if __name__ == "__main__":
    main()
