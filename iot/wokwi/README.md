cat > iot/wokwi/README.md <<'EOF'
# Cherthala Water Watch - Wokwi ESP32 Simulation

## Hardware
- ESP32
- DS18B20 Temperature Sensor
- EC Sensor
- pH Sensor
- Water Level Sensor

## GPIO Connections
- DS18B20: GPIO 4
- Water Level: GPIO 34
- pH: GPIO 35
- EC: GPIO 32

## WiFi
- SSID: Wokwi-GUEST

## Backend
- Supabase REST API

## Purpose
Simulates sensor readings and sends them to Supabase
for Cherthala Water Watch monitoring.
EOF