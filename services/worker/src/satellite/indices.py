"""Vegetation indices from Sentinel-2 surface reflectance (pure functions)."""

import numpy as np
from numpy.typing import NDArray

FloatArray = NDArray[np.float64]


def normalized_difference(a: FloatArray, b: FloatArray) -> FloatArray:
    """(a - b) / (a + b), NaN where either input is missing or the sum is zero."""
    with np.errstate(divide="ignore", invalid="ignore"):
        total = a + b
        result = np.where(total != 0, (a - b) / total, np.nan)
    return np.clip(result, -1.0, 1.0)


def ndvi(red: FloatArray, nir: FloatArray) -> FloatArray:
    """Vegetation vigour: NIR (B08) against red (B04)."""
    return normalized_difference(nir, red)


def ndre(rededge: FloatArray, nir08: FloatArray) -> FloatArray:
    """Chlorophyll: narrow NIR (B8A) against red edge (B05), both 20 m bands,
    the usual Sentinel-2 NDRE."""
    return normalized_difference(nir08, rededge)


def ndmi(nir08: FloatArray, swir: FloatArray) -> FloatArray:
    """Leaf water: narrow NIR (B8A) against short-wave infrared (B11), both
    20 m bands, the usual Sentinel-2 moisture index."""
    return normalized_difference(nir08, swir)


def evi2(red: FloatArray, nir: FloatArray) -> FloatArray:
    """Two-band enhanced vegetation index: keeps rising in dense canopy where
    NDVI levels off. 2.5 (NIR - red) / (NIR + 2.4 red + 1)."""
    with np.errstate(divide="ignore", invalid="ignore"):
        denominator = nir + 2.4 * red + 1.0
        result = np.where(denominator != 0, 2.5 * (nir - red) / denominator, np.nan)
    return np.clip(result, -1.0, 1.0)


def msavi2(red: FloatArray, nir: FloatArray) -> FloatArray:
    """Modified soil-adjusted vegetation index: less thrown by bare soil
    between young plants. (2 NIR + 1 - sqrt((2 NIR + 1)^2 - 8 (NIR - red))) / 2."""
    with np.errstate(invalid="ignore"):
        term = 2.0 * nir + 1.0
        result = (term - np.sqrt(np.maximum(term**2 - 8.0 * (nir - red), 0.0))) / 2.0
    return np.clip(result, -1.0, 1.0)


def gndvi(green: FloatArray, nir: FloatArray) -> FloatArray:
    """Green NDVI: NIR (B08) against green (B03), tracks chlorophyll and
    nitrogen."""
    return normalized_difference(nir, green)


def cire(rededge: FloatArray, rededge3: FloatArray) -> FloatArray:
    """Red-edge chlorophyll index: B07 / B05 - 1. Not bounded to [-1, 1];
    capped at 10, far above any crop."""
    with np.errstate(divide="ignore", invalid="ignore"):
        result = np.where(rededge != 0, rededge3 / rededge - 1.0, np.nan)
    return np.clip(result, -1.0, 10.0)


def ndwi(green: FloatArray, nir: FloatArray) -> FloatArray:
    """Open water (McFeeters): green (B03) against NIR (B08). Positive over
    standing water, negative over crops and soil."""
    return normalized_difference(green, nir)


def nbr(nir08: FloatArray, swir2: FloatArray) -> FloatArray:
    """Normalised burn ratio: narrow NIR (B8A) against the second short-wave
    infrared band (B12). Drops sharply where stubble has been burnt."""
    return normalized_difference(nir08, swir2)


def true_colour(red: FloatArray, green: FloatArray, blue: FloatArray) -> NDArray[np.int64]:
    """0-255 display colour per pixel (rows x cols x 3), -1 where a band is
    missing. A plain stretch of reflectance 0-0.3 with a gamma lift, enough
    to recognise fields, water and burnt ground."""
    stacked = np.stack([red, green, blue], axis=-1)
    with np.errstate(invalid="ignore"):
        scaled = np.clip(stacked / 0.3, 0.0, 1.0) ** (1 / 1.8) * 255
    missing = np.isnan(stacked).any(axis=-1, keepdims=True)
    return np.where(missing, -1, np.rint(np.nan_to_num(scaled))).astype(np.int64)
