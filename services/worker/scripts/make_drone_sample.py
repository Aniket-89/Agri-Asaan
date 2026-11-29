"""Make the fake multispectral drone GeoTIFF used by the pilot drone-survey demo.

The image is synthetic: a 120 m x 120 m wheat field seen by a five-band
multispectral camera (Blue, Green, Red, Red edge, NIR, the MicaSense
RedEdge-MX / DJI P4 Multispectral order) at about 33 cm per pixel. Values are
surface reflectance x 10000 as uint16, as calibrated drone mosaics are
commonly delivered. It has crop canopy with gentle variation, tram lines,
two stressed patches and a waterlogged low spot, so the
demo has something to find. No real farm or location is depicted.

    uv run python scripts/make_drone_sample.py ../../apps/web/public/demo/drone-survey-sample.tif
"""

from __future__ import annotations

import sys

import numpy as np
import rasterio
from rasterio.transform import from_bounds

SIZE = 360  # pixels per side
GSD_M = 120 / SIZE  # metres per pixel (~0.33 m)
# Arbitrary placement; the demo stretches the image onto the open field.
WEST, SOUTH = 77.0, 28.0
DEG_LAT = 120 / 111_320
DEG_LNG = 120 / (111_320 * np.cos(np.radians(SOUTH)))

# Reflectance spectra (Blue, Green, Red, Red edge, NIR).
HEALTHY = np.array([0.030, 0.075, 0.040, 0.175, 0.460])
STRESSED = np.array([0.045, 0.085, 0.085, 0.210, 0.300])
SOIL = np.array([0.100, 0.135, 0.170, 0.215, 0.255])
WET_SOIL = np.array([0.050, 0.065, 0.075, 0.085, 0.090])


def blob(x: np.ndarray, y: np.ndarray, cx: float, cy: float, r: float) -> np.ndarray:
    return np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * r**2)))


def main(path: str) -> None:
    rng = np.random.default_rng(2026)
    y, x = np.mgrid[0:SIZE, 0:SIZE] * GSD_M  # metres from the north-west corner

    # Canopy cover: dense with a gentle west-east gradient and some lumps.
    cover = 0.88 - 0.08 * (x / 120) + 0.05 * np.sin(x / 9) * np.sin(y / 13)
    # Tram lines every 18 m (wheel tracks with little crop).
    cover = np.where((x % 18) < 0.6, 0.25, cover)

    # Stress: one patch north-east, a smaller one south-west.
    stress = np.clip(blob(x, y, 88, 30, 11) + 0.8 * blob(x, y, 28, 82, 7), 0, 1)
    # Waterlogged low spot near the middle: crop thin, soil wet.
    wet = blob(x, y, 62, 64, 6)

    cover = cover * (1 - 0.35 * stress) * (1 - 0.85 * wet)
    leaf = (1 - stress)[..., None] * HEALTHY + stress[..., None] * STRESSED
    ground = (1 - wet)[..., None] * SOIL + wet[..., None] * WET_SOIL
    cover = np.clip(cover, 0, 1)[..., None]
    reflectance = cover * leaf + (1 - cover) * ground
    reflectance *= rng.normal(1.0, 0.025, reflectance.shape)

    bands = np.clip(reflectance * 10_000, 0, 65_535).astype(np.uint16).transpose(2, 0, 1)
    transform = from_bounds(WEST, SOUTH, WEST + DEG_LNG, SOUTH + DEG_LAT, SIZE, SIZE)
    with rasterio.open(
        path,
        "w",
        driver="GTiff",
        width=SIZE,
        height=SIZE,
        count=5,
        dtype="uint16",
        crs="EPSG:4326",
        transform=transform,
        compress="deflate",
        predictor=2,
    ) as out:
        out.write(bands)
        for index, name in enumerate(["Blue", "Green", "Red", "RedEdge", "NIR"], start=1):
            out.set_band_description(index, name)


if __name__ == "__main__":
    main(sys.argv[1])
