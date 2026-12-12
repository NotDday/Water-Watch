import os
import json
import time
import numpy as np
import pandas as pd

from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv
from supabase import create_client
from catboost import CatBoostRegressor

# --------------------------------------------------
# Configuration
# --------------------------------------------------

load_dotenv(".env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

SENSOR_ID = "8cf3deef-810d-486b-9754-264747148584"

# Florida Specific Conductivity was used as the raw
# training feature in uS/cm. Wokwi EC is stored in mS/cm.
EC_TO_MODEL_SCALE = 1.0

HYBRID_THRESHOLDS = {
    15: 2.41,
    30: 2.41
}

MIN_READINGS_PER_BUCKET = 30
LOOKBACK_HOURS = 3

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Supabase credentials missing from .env")

db = create_client(SUPABASE_URL, SUPABASE_KEY)

# --------------------------------------------------
# Load models and metadata
# --------------------------------------------------

with open("salinity_regression_metadata.json") as f:
    metadata = json.load(f)

feature_names = metadata[0]["features"]

models = {}

for horizon in [15, 30]:
    model = CatBoostRegressor()
    model.load_model(f"salinity_regression_{horizon}m.cbm")
    models[horizon] = model

print("Salinity forecasting service started.")


# --------------------------------------------------
# Retrieve sensor history
# --------------------------------------------------

def fetch_readings():

    start_time = (
        datetime.now(timezone.utc) -
        timedelta(hours=LOOKBACK_HOURS)
    ).isoformat()

    rows = []
    offset = 0

    while True:
        result = (
            db.table("sensor_readings")
            .select(
                "ec,temperature,estimated_salinity_psu,recorded_at"
            )
            .eq("sensor_id", SENSOR_ID)
            .gte("recorded_at", start_time)
            .order("recorded_at")
            .range(offset, offset + 999)
            .execute()
        )

        batch = result.data or []
        rows.extend(batch)

        if len(batch) < 1000:
            break

        offset += 1000

    return pd.DataFrame(rows)


# --------------------------------------------------
# Build 15-minute sensor buckets
# --------------------------------------------------

def build_buckets(readings):

    if readings.empty:
        return None

    readings["recorded_at"] = pd.to_datetime(
        readings["recorded_at"], format="mixed", utc=True
    )

    for col in ["ec", "temperature", "estimated_salinity_psu"]:
        readings[col] = pd.to_numeric(
            readings[col], errors="coerce"
        )

    readings = readings.dropna(
        subset=["ec", "temperature", "recorded_at"]
    )

    if readings.empty:
        return None

    # Model features use EC in uS/cm.
    readings["EC_model"] = (
        readings["ec"] * EC_TO_MODEL_SCALE
    )

    readings["bucket"] = (
        readings["recorded_at"].dt.floor("15min")
    )

    buckets = readings.groupby("bucket").agg(
        EC=("EC_model", "mean"),
        Temperature=("temperature", "mean"),
        Salinity=("estimated_salinity_psu", "mean"),
        reading_count=("ec", "count")
    ).sort_index()

    now = pd.Timestamp.now(tz="UTC")

    # Only use fully completed 15-minute buckets.
    latest_complete = now.floor("15min") - pd.Timedelta(minutes=15)

    buckets = buckets.loc[buckets.index <= latest_complete]

    if len(buckets) < 5:
        return None

    # Require five consecutive complete buckets.
    expected = pd.date_range(
        end=latest_complete,
        periods=5,
        freq="15min"
    )

    recent = buckets.reindex(expected)

    if recent[["EC", "Temperature", "Salinity"]].isna().any().any():
        return None

    if (recent["reading_count"] < MIN_READINGS_PER_BUCKET).any():
        return None

    return recent


# --------------------------------------------------
# Generate the exact 18 training features
# --------------------------------------------------

def create_features(buckets):

    features = pd.DataFrame(index=buckets.index)

    for col in ["EC", "Temperature"]:
        for lag in range(4):
            features[f"{col}_lag{lag}"] = (
                buckets[col].shift(lag)
            )

    for col in ["EC", "Temperature"]:
        for window in [1, 2, 4]:
            features[f"{col}_change_{window}"] = (
                buckets[col] - buckets[col].shift(window)
            )

    for col in ["EC", "Temperature"]:
        features[f"{col}_rolling_mean"] = (
            buckets[col].rolling(4).mean()
        )

        # pandas default: sample standard deviation (ddof=1)
        features[f"{col}_rolling_std"] = (
            buckets[col].rolling(4).std()
        )

    features = features.replace(
        [np.inf, -np.inf], np.nan
    )

    latest = features.iloc[[-1]][feature_names]

    if latest.isna().any().any():
        return None

    return latest


# --------------------------------------------------
# Hybrid forecast and database insertion
# --------------------------------------------------

def save_forecast(base_time, horizon, value):

    target_time = (
        base_time + pd.Timedelta(minutes=horizon)
    ).isoformat()

    # Prevent duplicate forecasts for the same target.
    existing = (
        db.table("salinity_forecasts")
        .select("id")
        .eq("sensor_id", SENSOR_ID)
        .eq("target_time", target_time)
        .eq("horizon_minutes", horizon)
        .limit(1)
        .execute()
    )

    if existing.data:
        print(f"{horizon}m forecast already exists.")
        return

    db.table("salinity_forecasts").insert({
        "sensor_id": SENSOR_ID,
        "target_time": target_time,
        "horizon_minutes": horizon,
        "predicted_salinity_psu": float(value),
        "model_name": "hybrid_catboost_persistence",
        "model_version": "florida_irnp_experimental"
    }).execute()

    print(
        f"Saved +{horizon}m forecast: "
        f"{value:.4f} PSU"
    )


# --------------------------------------------------
# Main forecasting cycle
# --------------------------------------------------

def run_forecast():

    readings = fetch_readings()

    print(f"Retrieved {len(readings)} sensor readings.")

    buckets = build_buckets(readings)

    if buckets is None:
        print(
            "Waiting for five consecutive completed "
            "15-minute buckets with sufficient readings."
        )
        return

    features = create_features(buckets)

    if features is None:
        print("Could not construct valid model features.")
        return

    current_salinity = float(
        buckets["Salinity"].iloc[-1]
    )

    if not np.isfinite(current_salinity):
        print("Current estimated salinity is unavailable.")
        return

    # Same switching signal as the hybrid evaluation.
    signal_columns = [
        "EC_change_1",
        "EC_change_2",
        "EC_change_4",
        "Temperature_change_1",
        "Temperature_change_2",
        "Temperature_change_4"
    ]

    signal = float(
        features[signal_columns].abs().max(axis=1).iloc[0]
    )

    base_time = buckets.index[-1]

    print(f"Base bucket: {base_time}")
    print(f"Current estimated salinity: {current_salinity:.4f} PSU")
    print(f"Hybrid switching signal: {signal:.4f}")

    for horizon in [15, 30]:

        model_prediction = float(
            models[horizon].predict(features)[0]
        )

        if signal >= HYBRID_THRESHOLDS[horizon]:
            prediction = model_prediction
            method = "CatBoost"
        else:
            prediction = current_salinity
            method = "Persistence"

        if not np.isfinite(prediction):
            print(f"Invalid {horizon}m prediction. Skipping.")
            continue

        print(
            f"+{horizon}m: {prediction:.4f} PSU "
            f"({method})"
        )

        save_forecast(
            base_time,
            horizon,
            prediction
        )


if __name__ == "__main__":
    run_forecast()
