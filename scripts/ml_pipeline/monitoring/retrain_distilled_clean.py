"""Retrain distilled_price_model.pkl on clean, leakage-free features.

Root cause of $17.7k garbage predictions:
- Original pkl was trained WITH price_percentile_global (target leakage)
  and on StandardScaler-transformed features, but the runtime predict()
  path feeds RAW features and drops the leakage column -> doubly wrong.
- Feature order also shifted (leak col sat mid-list).

This script rebuilds the model so train/serve are consistent:
- Target: 'Launched Price (USA)' (USD, matches API reporting)
- Features: exactly the 13 names predictions_distilled.py produces after
  LEAKAGE_FEATURES filtering, recomputed with the runtime's own formulas
  (train/serve parity — CSV engineered cols use different percentile math)
- Battery normalized Ah->mAh (CSV mixes 3.0 and 5000 for the same spec)
- Rows with USA price > $5000 dropped (Nokia T21 @ $39,622 is corrupt)
- Student = DecisionTree trained on GBM teacher soft targets (distillation,
  same hyperparams as model_compression_distillation.py)
- No scaler: trees don't need it; package scaler=None, runtime skips it.
"""
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

CSV = "data/Mobiles_Dataset_Clean.csv"
OUT = "python_api/trained_models/distilled_price_model.pkl"
RANDOM_STATE = 42

FEATURE_NAMES = [
    "RAM", "Battery Capacity", "Screen Size", "Mobile Weight", "Launched Year",
    "spec_density", "temporal_decay",
    "battery_weight_ratio", "screen_weight_ratio", "ram_weight_ratio",
    "ram_battery_interaction_v2",
    "ram_percentile_global", "battery_percentile_global",
]

df = pd.read_csv(CSV)
for c in ["RAM", "Battery Capacity", "Screen Size", "Mobile Weight",
          "Launched Year", "Launched Price (USA)"]:
    df[c] = pd.to_numeric(df[c], errors="coerce")
df = df.dropna(subset=["Launched Price (USA)", "RAM", "Battery Capacity",
                       "Screen Size", "Mobile Weight", "Launched Year"])

# Normalize mixed battery units: values < 100 are Ah -> mAh
df.loc[df["Battery Capacity"] < 100, "Battery Capacity"] *= 1000

# Drop corrupt prices (sanity ceiling matches api USD_PRICE_SANITY_CEILING)
df = df[df["Launched Price (USA)"] <= 5000]
print(f"training rows: {len(df)}")

ram = df["RAM"]; bat = df["Battery Capacity"]; scr = df["Screen Size"]
wgt = df["Mobile Weight"]; yr = df["Launched Year"]

# Recompute features with the EXACT runtime formulas from
# predictions_distilled.py::_compute_derived_feature (train/serve parity)
X = pd.DataFrame({
    "RAM": ram,
    "Battery Capacity": bat,
    "Screen Size": scr,
    "Mobile Weight": wgt,
    "Launched Year": yr,
    "spec_density": (ram + bat / 1000 + scr) / wgt.clip(lower=1),
    "temporal_decay": np.exp(-np.maximum(0, (2025 - yr) * 12) / 24),
    "battery_weight_ratio": bat / wgt.clip(lower=1),
    "screen_weight_ratio": scr / wgt.clip(lower=1),
    "ram_weight_ratio": ram / wgt.clip(lower=1),
    "ram_battery_interaction_v2": ram * (bat / 1000),
    "ram_percentile_global": (ram / 16.0).clip(upper=1.0),
    "battery_percentile_global": (bat / 6000.0).clip(upper=1.0),
})[FEATURE_NAMES]

y = df["Launched Price (USA)"].values
Xv = X.values

Xtr, Xte, ytr, yte = train_test_split(Xv, y, test_size=0.2, random_state=RANDOM_STATE)

# Teacher GBM -> soft targets -> student DecisionTree (distillation)
teacher = GradientBoostingRegressor(random_state=RANDOM_STATE)
teacher.fit(Xtr, ytr)
y_soft = teacher.predict(Xtr)

student = DecisionTreeRegressor(
    max_depth=8, min_samples_split=20, min_samples_leaf=10,
    random_state=RANDOM_STATE,
)
student.fit(Xtr, y_soft)

t_pred = teacher.predict(Xte)
s_pred = student.predict(Xte)
t_rmse = float(np.sqrt(mean_squared_error(yte, t_pred)))
s_rmse = float(np.sqrt(mean_squared_error(yte, s_pred)))
t_r2 = float(r2_score(yte, t_pred))
s_r2 = float(r2_score(yte, s_pred))
retention = (1 - abs(s_rmse - t_rmse) / t_rmse) * 100

print(f"teacher  RMSE=${t_rmse:.2f} R2={t_r2:.4f}")
print(f"student  RMSE=${s_rmse:.2f} R2={s_r2:.4f}  retention={retention:.1f}%")

# Sanity: flagship-ish input through the same feature math as runtime
def feats(ram_, bat_, scr_, wgt_, yr_):
    return np.array([[
        ram_, bat_, scr_, wgt_, yr_,
        (ram_ + bat_ / 1000 + scr_) / max(wgt_, 1),
        float(np.exp(-max(0, (2025 - yr_) * 12) / 24)),
        bat_ / max(wgt_, 1), scr_ / max(wgt_, 1), ram_ / max(wgt_, 1),
        ram_ * (bat_ / 1000),
        min(ram_ / 16.0, 1.0), min(bat_ / 6000.0, 1.0),
    ]])

for label, args in [
    ("iPhone-16-Pro-ish", (8, 3562, 6.3, 206, 2024)),
    ("midrange-2025", (8, 5000, 6.7, 190, 2025)),
    ("budget-2024", (4, 4500, 6.5, 180, 2024)),
]:
    p = student.predict(feats(*args))[0]
    print(f"  {label}: ${p:.0f}")

joblib.dump({
    "model": student,
    "scaler": None,
    "feature_names": FEATURE_NAMES,
    "metadata": {
        "target": "Launched Price (USA)",
        "currency": "USD",
        "n_features": len(FEATURE_NAMES),
        "n_train_rows": len(Xtr),
        "teacher_rmse": t_rmse, "teacher_r2": t_r2,
        "student_rmse": s_rmse, "student_r2": s_r2,
        "accuracy_retention_pct": round(retention, 1),
        "retrained": "2026-12-clean-features-no-leakage",
    },
}, OUT)
print(f"saved -> {OUT}")
