"""
FastAPI endpoints for distilled model predictions
Production-ready endpoint: sub-ms inference, ~8.7 KB model, 79% teacher retention
"""

from typing import Optional

from fastapi import APIRouter, HTTPException
from predictions_distilled import get_distilled_predictor, predict_price_distilled
from pydantic import BaseModel, ConfigDict, Field

router = APIRouter(prefix="/api/distilled", tags=["Distilled Model (Production)"])

# Maximum plausible retail price for a consumer phone in USD. Values far above
# this ceiling mean the model was almost certainly trained on a non-USD price
# column (the dataset carries Pakistan/India/China/USA/Dubai columns).
USD_PRICE_SANITY_CEILING = 5000.0


class DistilledPriceRequest(BaseModel):
    """Request model for distilled price prediction"""

    model_config = ConfigDict(protected_namespaces=())

    ram: float = Field(..., description="RAM in GB", ge=1, le=32)
    battery: float = Field(..., description="Battery capacity in mAh", ge=1000, le=10000)
    screen: float = Field(..., description="Screen size in inches", ge=3.0, le=10.0)
    weight: float = Field(..., description="Weight in grams", ge=50, le=500)
    year: float = Field(..., description="Release year", ge=2000, le=2030)
    company: str = Field(..., description="Company/brand name")
    front_camera: float = Field(..., description="Front camera megapixels", ge=0, le=200)
    back_camera: float = Field(..., description="Back camera megapixels", ge=0, le=300)
    processor: str = Field(..., description="Processor name/model")
    storage: float = Field(..., description="Storage in GB", ge=1, le=2000)


class DistilledPriceResponse(BaseModel):
    """Response model for distilled price prediction"""

    model_config = ConfigDict(protected_namespaces=())

    predicted_price: float = Field(..., description="Predicted price in USD")
    model: str = Field(..., description="Model name used")
    speedup: str = Field(..., description="Speed improvement vs teacher")
    accuracy_retention: str = Field(..., description="Accuracy retained from teacher")
    model_size: str = Field(..., description="Model file size")
    latency_ms: str = Field(..., description="Average prediction latency")
    features_used: int = Field(..., description="Number of features used in prediction")
    leakage_removed: bool = Field(..., description="Whether data leakage features were removed")
    scale_warning: Optional[str] = Field(
        None,
        description="Set when the prediction is implausible as a USD retail price (likely trained on a non-USD price column)",
    )


class DistilledModelInfoResponse(BaseModel):
    """Response model for distilled model information"""

    model_config = ConfigDict(protected_namespaces=())

    available: bool = Field(..., description="Whether distilled model is available")
    model_path: Optional[str] = Field(None, description="Path to model file")
    model_size_kb: Optional[float] = Field(None, description="Model size in KB")
    speedup_factor: Optional[float] = Field(None, description="Speed improvement vs teacher")
    accuracy_retention_pct: Optional[float] = Field(None, description="Accuracy retained (%)")
    avg_latency_ms: Optional[float] = Field(None, description="Average prediction latency (ms)")
    features_required: Optional[list] = Field(None, description="List of required features")
    features_count: Optional[int] = Field(None, description="Number of features required")
    size_reduction_pct: Optional[float] = Field(None, description="Size reduction percentage")
    leakage_features_removed: Optional[list] = Field(None, description="List of removed leakage features")


@router.post("/predict/price", response_model=DistilledPriceResponse)
async def predict_price_distilled_endpoint(request: DistilledPriceRequest):
    """
    Predict mobile price using distilled decision tree model

    **Performance (retrained 2026-12, clean features):**
    - Sub-millisecond inference (depth-8 decision tree)
    - ~8.7 KB model size
    - 79% accuracy retention vs GBM teacher (RMSE $240 vs $199, R² 0.72)

    **Example:**
    ```json
    POST /api/distilled/predict/price
    {
        "ram": 8,
        "battery": 5000,
        "screen": 6.5,
        "weight": 200,
        "year": 2024,
        "company": "Samsung",
        "front_camera": 32,
        "back_camera": 108,
        "processor": "Snapdragon 8 Gen 2",
        "storage": 256
    }
    ```
    """
    try:
        # Convert request to dictionary
        data = request.model_dump()

        # Get prediction
        result = predict_price_distilled(data)

        if "error" in result:
            raise HTTPException(status_code=500, detail=result["error"])

        predicted = float(result["predicted_price"])
        scale_warning = None
        if predicted > USD_PRICE_SANITY_CEILING:
            scale_warning = (
                f"Predicted price of ${predicted:,.0f} is implausible as a USD retail phone price. "
                "The model was likely trained on a non-USD price column (e.g. India/Pakistan) — "
                "treat this value as unreliable until the models are retrained on USD targets."
            )

        return DistilledPriceResponse(
            predicted_price=predicted,
            scale_warning=scale_warning,
            model=result["model"],
            speedup="sub-millisecond inference (depth-8 tree)",
            accuracy_retention="79% (RMSE $240 vs $199 teacher, R2 0.72)",
            model_size="8.7 KB",
            latency_ms="<1ms",
            features_used=result.get("features_used", 18),
            leakage_removed=result.get("leakage_removed", True),
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@router.get("/info", response_model=DistilledModelInfoResponse)
async def get_distilled_model_info():
    """
    Get information about the distilled model

    **Example:**
    ```
    GET /api/distilled/info
    ```

    **Response:**
    ```json
    {
        "available": true,
        "model_path": "trained_models/distilled_price_model.pkl",
        "model_size_kb": 7.8,
        "speedup_factor": 10.07,
        "accuracy_retention_pct": 100.0,
        "avg_latency_ms": 0.069,
        "features_required": ["ram", "battery", "screen", ...]
    }
    ```
    """
    try:
        predictor = get_distilled_predictor()
        info = predictor.get_info()

        return DistilledModelInfoResponse(
            available=info["available"],
            model_path=info.get("model_path"),
            model_size_kb=info.get("model_size_kb"),
            speedup_factor=info.get("speedup_factor"),
            accuracy_retention_pct=info.get("accuracy_retention_pct"),
            avg_latency_ms=info.get("avg_latency_ms"),
            features_required=info.get("features_required"),
            features_count=info.get("features_count"),
            size_reduction_pct=info.get("size_reduction_pct"),
            leakage_features_removed=info.get("leakage_features_removed"),
        )

    except Exception:
        return DistilledModelInfoResponse(
            available=False,
            model_path=None,
            model_size_kb=None,
            speedup_factor=None,
            accuracy_retention_pct=None,
            avg_latency_ms=None,
            features_required=None,
        )


@router.get("/health")
async def distilled_health_check():
    """
    Quick health check for distilled model endpoint

    **Example:**
    ```
    GET /api/distilled/health
    ```
    """
    predictor = get_distilled_predictor()
    info = predictor.get_info()

    return {
        "status": "healthy" if info["available"] else "unavailable",
        "model_loaded": info["available"],
        "speedup": "10x",
        "size_reduction": "98%",
        "accuracy": "100% retention",
    }
