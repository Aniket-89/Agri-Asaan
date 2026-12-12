"""Index maths, cloud masking and per-pixel processing (no network)."""

import numpy as np
import pytest
from shapely.geometry import Polygon, box

from satellite.indices import (
    cire,
    evi2,
    gndvi,
    msavi2,
    nbr,
    ndmi,
    ndre,
    ndvi,
    ndwi,
    normalized_difference,
    true_colour,
)
from satellite.masking import clear_mask, field_sky
from satellite.processing.field_pass import Bands, pixel_boxes, process_pass

# A 6 x 6 grid of 10 m pixels in a projected CRS, origin (500000, 3000060).
TRANSFORM = (10.0, 0.0, 500000.0, 0.0, -10.0, 3000060.0)


def identity(xs: np.ndarray, ys: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    return xs, ys


def grid(value: float) -> np.ndarray:
    return np.full((6, 6), value, dtype=np.float64)


def bands(scl: np.ndarray | None = None, **overrides: np.ndarray) -> Bands:
    values = {
        "blue": grid(0.04),
        "green": grid(0.08),
        "red": grid(0.05),
        "nir": grid(0.45),
        "rededge": grid(0.20),
        "rededge3": grid(0.40),
        "nir08": grid(0.45),
        "swir": grid(0.25),
        "swir2": grid(0.15),
    }
    values.update(overrides)
    return Bands(
        scl=scl if scl is not None else np.full((6, 6), 4, dtype=np.uint8),
        transform=TRANSFORM,
        **values,
    )


# The middle 4 x 4 pixels.
FIELD = box(500010, 3000010, 500050, 3000050)


class TestIndices:
    def test_values(self) -> None:
        assert ndvi(np.array([0.05]), np.array([0.45]))[0] == pytest.approx(0.8)
        assert ndre(np.array([0.2]), np.array([0.45]))[0] == pytest.approx(0.3846, abs=1e-4)
        assert ndmi(np.array([0.45]), np.array([0.25]))[0] == pytest.approx(0.2857, abs=1e-4)

    def test_missing_and_zero_inputs_give_nan(self) -> None:
        result = normalized_difference(np.array([np.nan, 0.0]), np.array([0.3, 0.0]))
        assert np.isnan(result).all()

    def test_new_indices(self) -> None:
        red, nir = np.array([0.05]), np.array([0.45])
        assert evi2(red, nir)[0] == pytest.approx(0.6369, abs=1e-4)
        assert msavi2(red, nir)[0] == pytest.approx(0.6298, abs=1e-4)
        assert gndvi(np.array([0.08]), nir)[0] == pytest.approx(0.6981, abs=1e-4)
        assert cire(np.array([0.2]), np.array([0.4]))[0] == pytest.approx(1.0)
        assert nbr(np.array([0.45]), np.array([0.15]))[0] == pytest.approx(0.5)

    def test_ndwi_is_positive_over_water_and_negative_over_crops(self) -> None:
        # Water reflects more green than near-infrared; crops the reverse.
        assert ndwi(np.array([0.08]), np.array([0.02]))[0] > 0
        assert ndwi(np.array([0.08]), np.array([0.45]))[0] < 0

    def test_msavi2_and_evi2_stay_in_range_for_odd_inputs(self) -> None:
        red, nir = np.array([0.9, -0.1, np.nan]), np.array([0.0, 1.2, 0.4])
        for values in (evi2(red, nir), msavi2(red, nir)):
            finite = values[np.isfinite(values)]
            assert ((finite >= -1) & (finite <= 1)).all()
        assert np.isnan(evi2(red, nir)[2])

    def test_cire_zero_red_edge_is_nan_and_large_values_are_capped(self) -> None:
        result = cire(np.array([0.0, 0.001]), np.array([0.3, 0.5]))
        assert np.isnan(result[0]) and result[1] == 10.0

    def test_true_colour(self) -> None:
        colours = true_colour(
            np.array([[0.3, np.nan]]), np.array([[0.0, 0.1]]), np.array([[0.15, 0.1]])
        )
        assert colours[0, 0].tolist() == [255, 0, 174]
        assert colours[0, 1].tolist() == [-1, -1, -1]

    def test_clipped_to_valid_range(self) -> None:
        # Negative reflectance can appear after the L2A offset.
        result = normalized_difference(np.array([0.5]), np.array([-0.4]))
        assert result[0] == 1.0


class TestMasking:
    def test_clear_classes(self) -> None:
        # Unclassified (7) is often haze at a cloud edge, so it is not clear.
        scl = np.array([0, 3, 4, 5, 6, 7, 8, 9, 10, 11])
        assert clear_mask(scl).tolist() == [False, False, True, True, True] + [False] * 5

    def test_pixels_near_cloud_and_shadow_are_masked(self) -> None:
        scl = np.full((7, 7), 4, dtype=np.uint8)
        scl[3, 3] = 3  # one shadow pixel in the middle
        clear = clear_mask(scl, buffer=2)
        assert not clear[1:6, 1:6].any()  # 2-pixel ring around it
        assert clear[0, :].all() and clear[:, 0].all() and clear[6, :].all()

    def test_no_buffer_round_soil_or_water(self) -> None:
        scl = np.full((5, 5), 4, dtype=np.uint8)
        scl[2, 2] = 6
        assert clear_mask(scl).all()

    def test_quality_bands(self) -> None:
        inside = np.ones(100, dtype=bool)
        clear = np.ones(100, dtype=bool)
        assert field_sky(clear, inside).quality == "good"
        clear[:25] = False
        assert field_sky(clear, inside).quality == "partly_cloudy"
        assert field_sky(clear, inside).cloud_cover_pct == 25.0
        clear[:60] = False
        assert field_sky(clear, inside).quality == "cloudy"

    def test_cloud_outside_the_field_does_not_count(self) -> None:
        inside = np.array([True] * 10 + [False] * 90)
        clear = np.array([True] * 10 + [False] * 90)
        assert field_sky(clear, inside).cloud_cover_pct == 0.0

    def test_too_few_clear_pixels_is_cloudy(self) -> None:
        sky = field_sky(np.array([True, True, False]), np.ones(3, dtype=bool))
        assert sky.quality == "cloudy"


class TestPixelBoxes:
    def test_boxes_follow_the_grid(self) -> None:
        boxes = pixel_boxes((6, 6), TRANSFORM)
        assert boxes[0, 0].bounds == (500000.0, 3000050.0, 500010.0, 3000060.0)
        assert boxes[5, 5].area == pytest.approx(100.0)


class TestProcessPass:
    def test_clear_field_means_and_cells(self) -> None:
        result = process_pass(bands(), FIELD, identity)
        assert result.sky.quality == "good"
        assert result.means == {
            "ndvi": 0.8,
            "ndre": 0.385,
            "ndmi": 0.286,
            "evi2": 0.637,
            "msavi2": 0.63,
            "gndvi": 0.698,
            "cire": 1.0,
            "ndwi": -0.698,
            "nbr": 0.5,
        }
        assert len(result.cells) == 16
        assert all(cell.values["ndvi"] == 0.8 for cell in result.cells)
        assert all(cell.values["nbr"] == 0.5 for cell in result.cells)
        assert result.cells[0].rgb == (94, 122, 83)

    def test_cells_are_clipped_to_the_boundary(self) -> None:
        triangle = Polygon([(500010, 3000010), (500050, 3000010), (500010, 3000050)])
        result = process_pass(bands(), triangle, identity)
        area = sum(Polygon(cell.ring).area for cell in result.cells)
        assert area == pytest.approx(triangle.area)

    def test_uses_the_narrow_nir_band_for_ndre_and_ndmi(self) -> None:
        result = process_pass(bands(nir08=grid(0.5)), FIELD, identity)
        assert result.means is not None
        picked = {name: result.means[name] for name in ("ndvi", "ndre", "ndmi")}
        assert picked == {"ndvi": 0.8, "ndre": 0.429, "ndmi": 0.333}

    def test_mean_is_the_plain_average_of_every_touching_pixel(self) -> None:
        # The field runs half-way into the ring of pixels round the middle
        # 4 x 4. Those 20 edge pixels (NDVI 0.059) count fully, like the 16
        # inside ones (NDVI 0.8), however little of them is inside.
        field = box(500005, 3000005, 500055, 3000055)
        red = grid(0.4)
        red[1:5, 1:5] = 0.05
        result = process_pass(bands(red=red), field, identity)
        assert result.means is not None
        assert result.means["ndvi"] == 0.388

    def test_pixels_that_only_share_an_edge_do_not_count(self) -> None:
        red = grid(0.4)
        red[1:5, 1:5] = 0.05
        result = process_pass(bands(red=red), FIELD, identity)
        assert result.means is not None
        assert result.means["ndvi"] == 0.8

    def test_cloudy_pixels_are_masked_but_kept_as_cells(self) -> None:
        scl = np.full((6, 6), 4, dtype=np.uint8)
        scl[0, 0] = 9  # cloud just outside the field's corner
        red = grid(0.05)
        # Its hazy fringe, which SCL calls vegetation, would drag NDVI down.
        red[1:3, 1:3] = 0.4
        result = process_pass(bands(scl=scl, red=red), FIELD, identity)
        assert result.sky.quality == "partly_cloudy"
        assert result.sky.cloud_cover_pct == 25.0
        assert result.means is not None
        assert result.means["ndvi"] == 0.8
        masked = [cell for cell in result.cells if cell.values["ndvi"] is None]
        assert len(masked) == 4
        # Hidden pixels lose every index but keep their colour.
        assert all(set(cell.values.values()) == {None} for cell in masked)
        assert all(cell.rgb is not None for cell in masked)

    def test_cloudy_pass_has_no_values_or_cells(self) -> None:
        result = process_pass(bands(scl=np.full((6, 6), 8, dtype=np.uint8)), FIELD, identity)
        assert result.sky.quality == "cloudy"
        assert result.means is None
        assert result.cells == []

    def test_no_data_pixels_count_as_not_clear(self) -> None:
        red = grid(np.nan)
        result = process_pass(bands(red=red), FIELD, identity)
        assert result.sky.quality == "cloudy"
