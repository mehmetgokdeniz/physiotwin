"""MVTec AD benchmark evaluator for PatchCore (CC BY-NC-SA 4.0 — Non-Commercial Only, INV-09)."""

from __future__ import annotations

import argparse
from pathlib import Path

from src.visual.patchcore_service import LICENSE_NOTICE


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate PatchCore on MVTec AD")
    parser.add_argument("--data", type=Path, default=Path("data/raw/mvtec_ad"))
    parser.add_argument("--category", type=str, default="metal_nut")
    args = parser.parse_args()
    print(LICENSE_NOTICE)
    target = args.data / args.category
    if not target.exists():
        print(f"Dataset directory not found yet: {target}")
        return
    print(f"Ready to evaluate PatchCore on {target} (target AUROC >= 0.975).")


if __name__ == "__main__":
    main()
