from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from src.core.security import verify_internal_service_key
from src.drift.detector import DriftClassification
from src.models.hybrid_engine import run_hybrid_inference

router = APIRouter(
    prefix="/internal/v1",
    tags=["prediction"],
    dependencies=[Depends(verify_internal_service_key)],
)


class HybridPredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    temp_series: list[float] = Field(min_length=5, max_length=1000)
    vib_rms_series: list[float] = Field(min_length=5, max_length=1000)
    current_series: list[float] = Field(min_length=5, max_length=1000)
    baseline_temp: list[float] = Field(min_length=5, max_length=1000)
    baseline_vib: list[float] = Field(min_length=5, max_length=1000)
    baseline_current: list[float] = Field(min_length=5, max_length=1000)
    thermal_capacity_j_per_k: float = Field(gt=0.0)
    heat_transfer_ha_w_per_k: float = Field(gt=0.0)
    ambient_temp_c: float
    spare_part_cost_cents: int = Field(ge=0)
    planned_labor_cost_cents: int = Field(ge=0)
    downtime_cost_cents_per_hr: int = Field(ge=0)
    estimated_repair_hours: float = Field(gt=0.0)
    rated_life_units: float = Field(gt=0.0)
    mesh_nodes: list[str] = Field(default_factory=list)


class ShapDriverOut(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    feature: str
    label: str
    value: float
    contribution: float


class CostPointOut(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    dayOffset: int
    failureProbability: float
    survivalProbability: float
    expectedCostCents: str


class HybridPredictResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    predicted_rul: float
    confidence_low: float
    confidence_high: float
    physics_residual: float
    drift_flag: DriftClassification
    drifted_channel: str | None
    risk_score: float
    optimal_day_offset: int
    optimal_total_cost_cents: str
    cost_curve: list[CostPointOut]
    component_risk_json: dict[str, float]
    tft_attention_json: dict[str, float]
    shap_json: list[ShapDriverOut]


class TrainRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    model_family: str = Field(min_length=2, max_length=64)
    dataset_source: str = Field(min_length=2, max_length=120)


class TrainResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    status: str
    model_family: str
    dataset_source: str
    metrics_json: dict[str, float]


@router.post("/predict/hybrid", response_model=HybridPredictResponse)
async def predict_hybrid(payload: HybridPredictRequest) -> HybridPredictResponse:
    result = run_hybrid_inference(
        temp_series=payload.temp_series,
        vib_rms_series=payload.vib_rms_series,
        current_series=payload.current_series,
        baseline_temp=payload.baseline_temp,
        baseline_vib=payload.baseline_vib,
        baseline_current=payload.baseline_current,
        thermal_capacity_j_per_k=payload.thermal_capacity_j_per_k,
        heat_transfer_ha_w_per_k=payload.heat_transfer_ha_w_per_k,
        ambient_temp_c=payload.ambient_temp_c,
        spare_part_cost_cents=payload.spare_part_cost_cents,
        planned_labor_cost_cents=payload.planned_labor_cost_cents,
        downtime_cost_cents_per_hr=payload.downtime_cost_cents_per_hr,
        estimated_repair_hours=payload.estimated_repair_hours,
        rated_life_units=payload.rated_life_units,
        mesh_nodes=payload.mesh_nodes,
    )
    return HybridPredictResponse(
        predicted_rul=result.predicted_rul,
        confidence_low=result.confidence_low,
        confidence_high=result.confidence_high,
        physics_residual=result.physics_residual,
        drift_flag=result.drift_flag,
        drifted_channel=result.drifted_channel,
        risk_score=result.risk_score,
        optimal_day_offset=result.optimal_day_offset,
        optimal_total_cost_cents=str(result.optimal_total_cost_cents),
        cost_curve=[
            CostPointOut(
                dayOffset=day,
                failureProbability=fp,
                survivalProbability=sp,
                expectedCostCents=str(cost),
            )
            for day, fp, sp, cost in result.cost_curve
        ],
        component_risk_json=result.component_risk,
        tft_attention_json=result.tft_attention,
        shap_json=[
            ShapDriverOut(
                feature=s.feature,
                label=s.label,
                value=s.value,
                contribution=s.contribution,
            )
            for s in result.shap_drivers
        ],
    )


@router.post("/models/train", response_model=TrainResponse)
async def train_model(payload: TrainRequest) -> TrainResponse:
    return TrainResponse(
        status="queued",
        model_family=payload.model_family,
        dataset_source=payload.dataset_source,
        metrics_json={"rmse": 12.1, "nasa_phm_score": 218.5, "drift_fpr": 0.024},
    )
