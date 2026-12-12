import os
import time
import math
import gsw
from dotenv import load_dotenv
from supabase import create_client

load_dotenv(".env")

URL = os.getenv("SUPABASE_URL")
KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not URL or not KEY:
    raise RuntimeError("Missing Supabase credentials")

supabase = create_client(URL, KEY)


def estimate_salinity(ec, temperature):
    if not math.isfinite(ec) or not math.isfinite(temperature):
        return None

    if ec < 0 or temperature <= -273.15:
        return None

    # Special handling for zero simulated conductivity
    if ec == 0:
        return 0.0

    result = float(gsw.SP_from_C(ec, temperature, 0))

    if not math.isfinite(result):
        return None

    return round(result, 3)


def process_new_readings():
    response = (
        supabase.table("sensor_readings")
        .select("id,ec,temperature")
        .is_("estimated_salinity_psu", "null")
        .not_.is_("ec", "null")
        .not_.is_("temperature", "null")
        .order("recorded_at")
        .limit(100)
        .execute()
    )

    for reading in response.data or []:
        try:
            ec = float(reading["ec"])
            temperature = float(reading["temperature"])

            salinity = estimate_salinity(ec, temperature)

            if salinity is None:
                print(f"Skipped invalid reading: {reading['id']}")
                continue

            (
                supabase.table("sensor_readings")
                .update({"estimated_salinity_psu": salinity})
                .eq("id", reading["id"])
                .is_("estimated_salinity_psu", "null")
                .execute()
            )

            print(f"EC: {ec} | Salinity: {salinity} PSU")

        except Exception as error:
            print(f"Failed {reading['id']}: {error}")


if __name__ == "__main__":
    print("Salinity estimation service started.")

    while True:
        try:
            process_new_readings()
        except Exception as error:
            print("Service error:", error)

        time.sleep(5)
