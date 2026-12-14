from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class BoundaryPoint(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class FarmLocation(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    boundary: list[BoundaryPoint] = Field(default_factory=list)
    area_square_meters: float | None = Field(default=None, ge=0)
    area_hectares: float | None = Field(default=None, ge=0)

    @field_validator("boundary")
    @classmethod
    def valid_boundary(cls, value: list[BoundaryPoint]) -> list[BoundaryPoint]:
        if value and len(value) < 3:
            raise ValueError("A farm boundary needs at least three points.")
        return value


class SoilInput(BaseModel):
    N: float = Field(ge=0, le=400)
    P: float = Field(ge=0, le=150)
    K: float = Field(ge=0, le=400)
    ph: float = Field(ge=0, le=14)


class CropRequest(BaseModel):
    farm_id: int = Field(gt=0)
    soil: SoilInput


class CanGrowRequest(CropRequest):
    crop_name: str = Field(min_length=1, max_length=80)


class Change(BaseModel):
    percent: float | None = Field(default=None, ge=-100, le=500)
    absolute: float | None = Field(default=None, ge=-1000, le=1000)

    @model_validator(mode="after")
    def one_change_type(self):
        if self.percent is None and self.absolute is None:
            raise ValueError("Provide percent or absolute.")
        return self


class WhatIfRequest(CropRequest):
    changes: dict[str, Change]


class PriceRequest(BaseModel):
    crop: str = Field(min_length=1, max_length=120)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    @field_validator("crop")
    @classmethod
    def non_blank_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field is required.")
        return value


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    services: dict[str, bool]
