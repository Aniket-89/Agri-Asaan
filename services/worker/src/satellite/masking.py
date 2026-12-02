"""Cloud masking with the Sentinel-2 scene classification layer (SCL)."""

from dataclasses import dataclass
from typing import Literal

import numpy as np
from numpy.typing import NDArray

# SCL classes treated as a clear view of the ground: vegetation (4), bare
# soil (5) and water (6). Everything else is no data, saturated,
# dark/shadow, unclassified (often haze at cloud edges), cloud, cirrus or
# snow.
CLEAR_SCL_CLASSES = (4, 5, 6)
# Cloud shadow (3), cloud (8, 9) and cirrus (10). Pixels next to these are
# masked too: SCL misses thin cloud edges and the fringe of a shadow.
CLOUD_SCL_CLASSES = (3, 8, 9, 10)
# How far round cloud and shadow to mask, in 10 m pixels (one 20 m SCL pixel).
CLOUD_BUFFER_PIXELS = 2

CLOUDY_FROM_PCT = 60.0
PARTLY_CLOUDY_FROM_PCT = 20.0
# Below this many clear pixels a field mean is not meaningful.
MIN_CLEAR_PIXELS = 3

Quality = Literal["good", "partly_cloudy", "cloudy"]


@dataclass(frozen=True)
class FieldSky:
    cloud_cover_pct: float
    quality: Quality


def clear_mask(scl: NDArray[np.integer], buffer: int = CLOUD_BUFFER_PIXELS) -> NDArray[np.bool_]:
    """Clear pixels, minus a `buffer`-pixel ring around cloud and shadow."""
    clear = np.isin(scl, CLEAR_SCL_CLASSES)
    if buffer <= 0 or scl.ndim != 2:
        return clear
    cloud = np.isin(scl, CLOUD_SCL_CLASSES)
    rows, cols = cloud.shape
    near = cloud.copy()
    for dy in range(-buffer, buffer + 1):
        for dx in range(-buffer, buffer + 1):
            shifted = np.zeros_like(cloud)
            shifted[max(dy, 0) : rows + min(dy, 0), max(dx, 0) : cols + min(dx, 0)] = cloud[
                max(-dy, 0) : rows + min(-dy, 0), max(-dx, 0) : cols + min(-dx, 0)
            ]
            near |= shifted
    return clear & ~near


def field_sky(clear: NDArray[np.bool_], inside: NDArray[np.bool_]) -> FieldSky:
    """Cloud share over the field's own pixels, and the resulting quality."""
    total = int(inside.sum())
    if total == 0:
        return FieldSky(100.0, "cloudy")
    clear_count = int((clear & inside).sum())
    cloud_pct = round(100.0 * (total - clear_count) / total, 2)
    if cloud_pct >= CLOUDY_FROM_PCT or clear_count < MIN_CLEAR_PIXELS:
        return FieldSky(cloud_pct, "cloudy")
    if cloud_pct >= PARTLY_CLOUDY_FROM_PCT:
        return FieldSky(cloud_pct, "partly_cloudy")
    return FieldSky(cloud_pct, "good")
