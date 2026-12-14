"""Fill the local database with fake satellite passes, for working on screens.

Every field with a boundary gets about ten synthetic passes over the last
seven weeks: a crop greening up, two cloudy days, one partly cloudy day, a
weak corner and a fall in vigour on the newest pass. The worker's own
scan_field does the processing, so the rows and pixel files have exactly the
shape a real scan gives. No imagery is downloaded and nothing here is real.

Local only: it takes its addresses and key from `supabase status` and stops
unless they point at this computer. Running it again adds only newer passes;
`npm run db:reset` removes everything.

    uv run python scripts/fake_readings.py
"""

from __future__ import annotations

import subprocess
import sys
import urllib.request
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry.base import BaseGeometry

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "services/worker/src"))

from db import PostgresRepository  # noqa: E402
from jobs.scan_fields import scan_all  # noqa: E402
from satellite.ingestion.stac import Scene  # noqa: E402
from satellite.processing.field_pass import Bands, ToLngLat  # noqa: E402
from storage import BUCKET  # noqa: E402

REVISIT_DAYS = 5
PASSES = 10
PIXEL_M = 10.0
CLEAR_SCL, CLOUD_SCL = 4, 9

# Crop cover by pass, newest first: a fall on the newest, green-up before it.
COVER = (0.70, 0.84, 0.82, 0.76, 0.68, 0.58, 0.46, 0.34, 0.24, 0.16)
CLOUDY = {3, 6}  # passes fully under cloud, newest = 0
PARTLY_CLOUDY = {2}

# Reflectance: blue, green, red, B05, B07, B08, B8A, B11, B12.
CROP = np.array([0.025, 0.065, 0.035, 0.105, 0.36, 0.44, 0.45, 0.20, 0.10])
SOIL = np.array([0.095, 0.125, 0.165, 0.195, 0.225, 0.245, 0.255, 0.31, 0.26])


def local_settings() -> tuple[str, str, str]:
    """(database URL, API URL, server key) of the local Supabase."""
    output = subprocess.run(
        "npx supabase status -o env",
        shell=True,
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    pairs = (line.split("=", 1) for line in output.splitlines() if "=" in line)
    values = {name: value.strip().strip('"') for name, value in pairs}
    database, api = values["DB_URL"], values["API_URL"]
    for url in (database, api):
        if urlsplit(url).hostname not in ("127.0.0.1", "localhost"):
            sys.exit("Refusing to run: Supabase is not on this computer.")
    return database, api, values["SERVICE_ROLE_KEY"]


class LocalPixelStore:
    def __init__(self, api_url: str, key: str) -> None:
        self._api_url = api_url
        self._key = key

    def put_json(self, path: str, body: bytes) -> None:
        request = urllib.request.Request(
            f"{self._api_url}/storage/v1/object/{BUCKET}/{path}",
            data=body,
            method="POST",
            headers={
                "Authorization": f"Bearer {self._key}",
                "apikey": self._key,
                "Content-Type": "application/json",
                "x-upsert": "true",
            },
        )
        with urllib.request.urlopen(request, timeout=30):
            pass


def pass_times(now: datetime) -> list[datetime]:
    """Newest first, on a fixed five-day cycle so a later run lines up."""
    newest = now.replace(hour=5, minute=30, second=0, microsecond=0) - timedelta(days=1)
    newest -= timedelta(days=newest.toordinal() % REVISIT_DAYS)
    return [newest - timedelta(days=REVISIT_DAYS * index) for index in range(PASSES)]


def fake_bands(scene: Scene, boundary: BaseGeometry) -> tuple[Bands, BaseGeometry, ToLngLat]:
    index = int(scene.id)
    centre = boundary.centroid
    zone = int((centre.x + 180) // 6) + 1
    crs = f"EPSG:{32600 + zone}"
    to_metres = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    to_degrees = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    projected = shapely.transform(
        boundary, lambda points: np.column_stack(to_metres.transform(*points.T))
    )

    west, south, east, north = projected.bounds
    west = np.floor(west / PIXEL_M) * PIXEL_M
    north = np.ceil(north / PIXEL_M) * PIXEL_M
    cols = int(np.ceil((east - west) / PIXEL_M))
    rows = int(np.ceil((north - south) / PIXEL_M))
    y, x = np.mgrid[0:rows, 0:cols]
    u, v = x / max(cols - 1, 1), y / max(rows - 1, 1)  # 0..1 from the north-west

    # The same lumps on every pass, plus a little noise per pass.
    noise = np.random.default_rng(index).normal(0, 0.02, (rows, cols))
    cover = COVER[index] + 0.06 * np.sin(u * 7) * np.cos(v * 5) + noise
    weak = np.exp(-(((u - 0.85) ** 2 + (v - 0.15) ** 2) / 0.05))
    cover = np.clip(cover * (1 - (0.65 if index == 0 else 0.35) * weak), 0.02, 0.98)
    bands = cover[..., None] * CROP + (1 - cover[..., None]) * SOIL

    scl = np.full((rows, cols), CLEAR_SCL)
    if index in CLOUDY:
        scl[:] = CLOUD_SCL
    elif index in PARTLY_CLOUDY:
        scl[(u < 0.25) & (v > 0.7)] = CLOUD_SCL

    layers = (bands[..., band] for band in range(bands.shape[-1]))
    blue, green, red, rededge, rededge3, nir, nir08, swir, swir2 = layers
    return (
        Bands(
            blue=blue,
            green=green,
            red=red,
            nir=nir,
            rededge=rededge,
            rededge3=rededge3,
            nir08=nir08,
            swir=swir,
            swir2=swir2,
            scl=scl,
            transform=(PIXEL_M, 0.0, west, 0.0, -PIXEL_M, north),
        ),
        projected,
        to_degrees.transform,
    )


def main() -> None:
    database, api, key = local_settings()
    now = datetime.now(UTC)

    def search(_boundary: dict[str, Any], start: datetime, end: datetime) -> list[Scene]:
        return [
            Scene(id=str(index), observed_at=moment, bands={})
            for index, moment in enumerate(pass_times(now))
            if start <= moment <= end
        ]

    # As the worker's own limited role, so RLS applies as in a real scan.
    repository = PostgresRepository(f"{database}?options=-c%20role%3Dcrop_worker")
    try:
        summary = scan_all(
            repository,
            LocalPixelStore(api, key),
            search,
            fake_bands,
            now=now,
            backfill_days=REVISIT_DAYS * (PASSES + 1),
            max_fields=200,
        )
    finally:
        repository.close()
    print(
        f"{summary.fields} fields, {summary.observations} fake passes added, "
        f"{summary.failures} failures"
    )


if __name__ == "__main__":
    main()
