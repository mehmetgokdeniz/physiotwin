"""PyTorch PINN + Adaptive Loss Weighting trainer for NASA C-MAPSS FD001-FD004.

Usage (requires torch installed):
    python -m src.models.train_pinn_cmapss --data data/raw/cmapss/train_FD001.txt --epochs 30
"""

from __future__ import annotations

import argparse
from pathlib import Path

from src.domain.formulas import (
    compute_data_loss,
    compute_monotonic_wear_loss,
    compute_nasa_phm_score,
    compute_pinn_total_loss,
)


def evaluate_predictions(y_pred: list[float], y_true: list[float]) -> dict[str, float]:
    """Compute RMSE, NASA PHM Score, and composite loss metrics."""
    mse = compute_data_loss(y_pred, y_true)
    rmse = mse**0.5
    phm_score = compute_nasa_phm_score(y_pred, y_true)
    wear_derivs = [y_true[i] - y_pred[i] for i in range(len(y_pred))]
    mono = compute_monotonic_wear_loss(wear_derivs)
    total = compute_pinn_total_loss(data_loss=mse, physics_loss=0.0, monotonic_loss=mono)
    return {
        "rmse": round(rmse, 4),
        "nasa_phm_score": round(phm_score, 4),
        "monotonic_loss": round(mono, 4),
        "composite_loss": round(total, 4),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="PhysioTwin PINN C-MAPSS trainer")
    parser.add_argument("--data", type=Path, default=Path("data/raw/cmapss/train_FD001.txt"))
    parser.add_argument("--epochs", type=int, default=30)
    args = parser.parse_args()
    if not args.data.exists():
        raise FileNotFoundError(f"Dataset not found: {args.data}")
    print(f"Ready to train PINN on {args.data} for {args.epochs} epochs.")


if __name__ == "__main__":
    main()
