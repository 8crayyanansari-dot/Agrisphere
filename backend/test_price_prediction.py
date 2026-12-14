from backend.services import ModelRegistry


class FakeV7Model:
    def __init__(self):
        self.inputs = None

    def __call__(self, latitude, longitude, crop):
        self.inputs = (latitude, longitude, crop)
        return 2500.0


def test_price_prediction_passes_existing_location_and_crop_to_v7():
    registry = ModelRegistry()
    registry.price = FakeV7Model()
    result = registry.predict_price({
        "latitude": 18.52043,
        "longitude": 73.856744,
        "crop": "rice",
    })

    assert result["crop"] == "rice"
    assert result["unit"] == "₹/Quintal"
    assert result["predicted_price"] == 2500.0
    assert result["model_version"] == "V7"
    assert registry.price.inputs == (18.52043, 73.856744, "rice")


if __name__ == "__main__":
    test_price_prediction_passes_existing_location_and_crop_to_v7()
