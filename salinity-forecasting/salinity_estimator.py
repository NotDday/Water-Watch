import gsw


def estimate_salinity(ec_ms_cm, temperature_c):
    """
    Estimate Practical Salinity using PSS-78.

    Args:
        ec_ms_cm: Conductivity in mS/cm
        temperature_c: Temperature in degrees Celsius

    Returns:
        Practical Salinity (approximately PSU)
    """

    if ec_ms_cm is None or temperature_c is None:
        return None

    if ec_ms_cm < 0:
        raise ValueError("Conductivity cannot be negative")

    salinity = gsw.SP_from_C(
        ec_ms_cm,
        temperature_c,
        0
    )

    return round(float(salinity), 3)


if __name__ == "__main__":
    ec = 1.183
    temperature = 22.0

    result = estimate_salinity(ec, temperature)

    print(f"EC: {ec} mS/cm")
    print(f"Temperature: {temperature} °C")
    print(f"Estimated Salinity: {result} PSU")
