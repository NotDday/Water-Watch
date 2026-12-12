
#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ---------------- SENSOR PINS ----------------
#define ONE_WIRE_BUS 4
#define WATER_LEVEL_PIN 34
#define PH_PIN 35
#define EC_PIN 32

// ---------------- WIFI CONFIGURATION ----------------
const char* ssid = "Wokwi-GUEST";
const char* password = "";

// ---------------- SUPABASE CONFIGURATION ----------------
const char* supabaseUrl =
  "https://ovprhloorbxqlxritgzm.supabase.co/rest/v1/sensor_readings";

// Use your Supabase publishable key or legacy anon key
const char* supabaseKey = "";

// Sensor UUID
const char* sensorId =
  "8cf3deef-810d-486b-9754-264747148584";

// ---------------- TEMPERATURE SENSOR ----------------
OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

// ---------------- TIMING ----------------
unsigned long previousMillis = 0;
const unsigned long interval = 5000;

unsigned long lastWiFiCheck = 0;
const unsigned long wifiCheckInterval = 10000;

// ---------------- WIFI CONNECTION ----------------
bool connectWiFi() {
  Serial.println("\nConnecting to WiFi...");

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password, 6);

  int attempts = 0;

  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi connected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
    return true;
  }

  Serial.println("\nWiFi connection failed!");
  return false;
}

// ---------------- SETUP ----------------
void setup() {
  Serial.begin(115200);

  sensors.begin();

  analogReadResolution(12);

  connectWiFi();
}

// ---------------- MAIN LOOP ----------------
void loop() {

  // Check WiFi periodically
  if (millis() - lastWiFiCheck >= wifiCheckInterval) {
    lastWiFiCheck = millis();

    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("WiFi disconnected. Reconnecting...");
      connectWiFi();
    }
  }

  // Send readings every 5 seconds
  if (millis() - previousMillis >= interval) {
    previousMillis = millis();

    sensors.requestTemperatures();

    float temperature = sensors.getTempCByIndex(0);

    if (temperature == DEVICE_DISCONNECTED_C) {
      Serial.println("Temperature sensor disconnected!");
      return;
    }

    // Water level
    int waterLevelRaw = analogRead(WATER_LEVEL_PIN);
    float waterLevel =
      map(waterLevelRaw, 0, 4095, 0, 100);

    // pH
    int phRaw = analogRead(PH_PIN);
    float pH =
      map(phRaw, 0, 4095, 0, 1400) / 100.0;

    // Electrical Conductivity
    int ecRaw = analogRead(EC_PIN);
    float ec =
      map(ecRaw, 0, 4095, 0, 5000) / 1000.0;

    // TDS calculation
    float tds = ec * 640;

    // Display readings
    Serial.println("\n------ SENSOR READINGS ------");

    Serial.printf("Temperature: %.2f °C\n", temperature);
    Serial.printf("Water Level: %.0f %%\n", waterLevel);
    Serial.printf("pH: %.2f\n", pH);
    Serial.printf("EC: %.3f mS/cm\n", ec);
    Serial.printf("TDS: %.0f ppm\n", tds);

    // Upload to Supabase
    if (WiFi.status() == WL_CONNECTED) {
      sendToSupabase(
        temperature,
        waterLevel,
        pH,
        ec,
        tds
      );
    } else {
      Serial.println("WiFi unavailable. Reading not uploaded.");
    }
  }
}

// ---------------- SUPABASE UPLOAD ----------------
void sendToSupabase(
  float temperature,
  float waterLevel,
  float pH,
  float ec,
  float tds
) {

  if (strlen(supabaseKey) == 0 ||
      String(supabaseKey) == "YOUR_SUPABASE_PUBLISHABLE_KEY") {
    Serial.println("ERROR: Configure your Supabase API key!");
    return;
  }

  HTTPClient http;

  http.setTimeout(10000);

  if (!http.begin(supabaseUrl)) {
    Serial.println("HTTP connection initialization failed!");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", supabaseKey);
  http.addHeader(
    "Authorization",
    String("Bearer ") + supabaseKey
  );
  http.addHeader("Prefer", "return=minimal");

  // Prepare JSON payload
  String json = "{";

  json += "\"sensor_id\":\"" + String(sensorId) + "\",";
  json += "\"ec\":" + String(ec, 3) + ",";
  json += "\"tds\":" + String(tds, 2) + ",";
  json += "\"ph\":" + String(pH, 2) + ",";
  json += "\"temperature\":" + String(temperature, 2) + ",";
  json += "\"water_level\":" + String(waterLevel, 2);

  json += "}";

  Serial.println("\nSending to Supabase:");
  Serial.println(json);

  int httpResponseCode = http.POST(json);

  Serial.print("Supabase HTTP Status: ");
  Serial.println(httpResponseCode);

  if (httpResponseCode >= 200 &&
      httpResponseCode < 300) {

    Serial.println("Reading successfully uploaded!");

  } else {

    Serial.println("Upload failed:");

    if (httpResponseCode > 0) {
      Serial.println(http.getString());
    } else {
      Serial.println(http.errorToString(httpResponseCode));
    }
  }

  http.end();
}
