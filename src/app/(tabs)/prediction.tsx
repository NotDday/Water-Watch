import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "@/components/ui/glass-card";
import { GradientBackground } from "@/components/ui/gradient-background";
import { useAppTheme } from "@/context/theme-context";
import {
  useLatestReadings,
  useSalinityForecasts,
  useSensors,
  useStations,
} from "@/hooks/useSupabaseData";
import { supabase } from "@/lib/supabase";

type HistoryPoint = {
  value: number;
  time: string;
};

const CHART_WIDTH = 340;
const CHART_HEIGHT = 190;

export default function PredictionScreen() {
  const { palette } = useAppTheme();
  const styles = useMemo(() => createStyles(palette), [palette]);

  const { stations, loading: stationsLoading } = useStations();

  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!selectedStationId && stations.length > 0) {
      setSelectedStationId(stations[0].id);
    }
  }, [stations, selectedStationId]);

  const selectedStation = stations.find(
    (station) => station.id === selectedStationId
  );

  const { sensors, loading: sensorsLoading } = useSensors(selectedStationId);

  const sensorIds = useMemo(
    () => sensors.map((sensor) => sensor.id),
    [sensors]
  );

  const { readings, loading: readingsLoading } = useLatestReadings(sensorIds);

  const {
    forecasts,
    loading: forecastsLoading,
    refresh: refreshForecasts,
  } = useSalinityForecasts(sensorIds);

  const selectedSensor = sensors[0];
  const sensorId = selectedSensor?.id;

  const currentReading = sensorId ? readings[sensorId] : undefined;

  const sensorForecasts = sensorId ? forecasts[sensorId] : undefined;
  const forecast15 = sensorForecasts?.[15];
  const forecast30 = sensorForecasts?.[30];

  const fetchHistory = async () => {
    if (!sensorId) {
      setHistory([]);
      return;
    }

    setHistoryLoading(true);

    const { data, error } = await supabase
      .from("sensor_readings")
      .select("estimated_salinity_psu, recorded_at")
      .eq("sensor_id", sensorId)
      .not("estimated_salinity_psu", "is", null)
      .order("recorded_at", { ascending: false })
      .limit(24);

    if (error) {
      console.error("Salinity history fetch error:", error.message);
    } else {
      setHistory(
        (data ?? [])
          .filter(
            (item) =>
              item.estimated_salinity_psu != null &&
              Number.isFinite(Number(item.estimated_salinity_psu))
          )
          .map((item) => ({
            value: Number(item.estimated_salinity_psu),
            time: item.recorded_at,
          }))
          .reverse()
      );
    }

    setHistoryLoading(false);
  };

  useEffect(() => {
    setHistory([]);
    void fetchHistory();
  }, [sensorId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchHistory(), refreshForecasts()]);
    setRefreshing(false);
  };

  const currentSalinity = currentReading?.estimated_salinity_psu;

  const forecastPoints = [
    forecast15
      ? { value: Number(forecast15.predicted_salinity_psu), label: "+15m" }
      : null,
    forecast30
      ? { value: Number(forecast30.predicted_salinity_psu), label: "+30m" }
      : null,
  ].filter(
    (point): point is { value: number; label: string } =>
      point !== null && Number.isFinite(point.value)
  );

  const chartHistory = history.filter(
    (point) => Number.isFinite(point.value)
  );

  const chartValues = [
    ...chartHistory.map((point) => point.value),
    ...(currentSalinity != null && Number.isFinite(currentSalinity)
      ? [currentSalinity]
      : []),
    ...forecastPoints.map((point) => point.value),
  ];

  const chartMin = chartValues.length
    ? Math.min(...chartValues)
    : 0;

  const chartMax = chartValues.length
    ? Math.max(...chartValues)
    : 1;

  const chartRange = Math.max(chartMax - chartMin, 0.1);
  const yMin = Math.max(0, chartMin - chartRange * 0.2);
  const yMax = chartMax + chartRange * 0.2;
  const yRange = Math.max(yMax - yMin, 0.1);

  const chartPoints = chartHistory.map((point, index) => ({
    x:
      chartHistory.length > 1
        ? 30 + (index / (chartHistory.length + 1)) * 220
        : 30,
    y: 145 - ((point.value - yMin) / yRange) * 115,
  }));

  if (
    currentSalinity != null &&
    Number.isFinite(currentSalinity)
  ) {
    chartPoints.push({
      x: 250,
      y: 145 - ((currentSalinity - yMin) / yRange) * 115,
    });
  }

  const forecastChartPoints = forecastPoints.map((point, index) => ({
    x: index === 0 ? 285 : 325,
    y: 145 - ((point.value - yMin) / yRange) * 115,
  }));

  const historicalPath = chartPoints
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const forecastPath = [
    chartPoints.length > 0
      ? `M ${chartPoints[chartPoints.length - 1].x} ${chartPoints[chartPoints.length - 1].y}`
      : "",
    ...forecastChartPoints.map((point) => `L ${point.x} ${point.y}`),
  ]
    .filter(Boolean)
    .join(" ");

  const formatSalinity = (value: number | null | undefined) =>
    value != null && Number.isFinite(value)
      ? value.toFixed(3)
      : "—";

  const latestForecast = forecast15 ?? forecast30;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>AI-POWERED ANALYTICS</Text>
              <Text style={styles.title}>Salinity Prediction</Text>
              <Text style={styles.subtitle}>
                Short-term salinity forecasting
              </Text>
            </View>

            <Pressable
              style={styles.refreshButton}
              onPress={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <ActivityIndicator color={palette.accentCyan} />
              ) : (
                <Ionicons
                  name="refresh"
                  size={21}
                  color={palette.accentCyan}
                />
              )}
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>SELECT MONITORING STATION</Text>

          {stationsLoading ? (
            <ActivityIndicator color={palette.accentCyan} />
          ) : stations.length === 0 ? (
            <GlassCard>
              <Text style={styles.emptyText}>No monitoring stations found.</Text>
            </GlassCard>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.stationSelector}>
                {stations.map((station) => {
                  const active = station.id === selectedStationId;

                  return (
                    <Pressable
                      key={station.id}
                      onPress={() => setSelectedStationId(station.id)}
                      style={[
                        styles.stationChip,
                        active && styles.stationChipActive,
                      ]}
                    >
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color={active ? palette.accentCyan : palette.textSecondary}
                      />
                      <Text
                        style={[
                          styles.stationChipText,
                          active && styles.stationChipTextActive,
                        ]}
                      >
                        {station.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}

          {sensorsLoading || readingsLoading || forecastsLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={palette.accentCyan} />
              <Text style={styles.mutedText}>Loading prediction data...</Text>
            </View>
          ) : !selectedSensor ? (
            <GlassCard>
              <Ionicons
                name="hardware-chip-outline"
                size={30}
                color={palette.textTertiary}
              />
              <Text style={styles.emptyTitle}>No sensor available</Text>
              <Text style={styles.emptyText}>
                This station does not currently have an associated sensor.
              </Text>
            </GlassCard>
          ) : (
            <>
              <View style={styles.sensorInfo}>
                <Ionicons
                  name="radio-outline"
                  size={15}
                  color={palette.textTertiary}
                />
                <Text style={styles.mutedText}>
                  {selectedStation?.name} · {selectedSensor.name}
                </Text>
              </View>

              <GlassCard highlight style={styles.currentCard}>
                <View style={styles.cardHeading}>
                  <View>
                    <Text style={styles.cardEyebrow}>CURRENT ESTIMATED SALINITY</Text>
                    <Text style={styles.currentValue}>
                      {formatSalinity(currentSalinity)}
                      <Text style={styles.unit}> PSU</Text>
                    </Text>
                  </View>
                  <View style={styles.currentIcon}>
                    <Ionicons
                      name="water"
                      size={25}
                      color={palette.accentCyan}
                    />
                  </View>
                </View>

                <View style={styles.currentFooter}>
                  <View style={styles.liveDot} />
                  <Text style={styles.mutedText}>
                    Latest sensor estimate
                  </Text>
                  <Text style={styles.timestamp}>
                    {currentReading?.recorded_at
                      ? new Date(currentReading.recorded_at).toLocaleTimeString(
                          [],
                          { hour: "2-digit", minute: "2-digit" }
                        )
                      : "No reading"}
                  </Text>
                </View>
              </GlassCard>

              <Text style={styles.sectionLabel}>PREDICTED SALINITY</Text>

              <View style={styles.forecastRow}>
                <GlassCard style={styles.forecastCard}>
                  <View style={styles.forecastIcon}>
                    <Ionicons
                      name="time-outline"
                      size={19}
                      color={palette.accentBlue}
                    />
                  </View>
                  <Text style={styles.forecastHorizon}>+15 MIN</Text>
                  <Text style={styles.forecastValue}>
                    {formatSalinity(forecast15?.predicted_salinity_psu)}
                  </Text>
                  <Text style={styles.forecastUnit}>PSU</Text>
                </GlassCard>

                <GlassCard style={styles.forecastCard}>
                  <View style={styles.forecastIcon}>
                    <Ionicons
                      name="time"
                      size={19}
                      color={palette.accentPurple}
                    />
                  </View>
                  <Text style={styles.forecastHorizon}>+30 MIN</Text>
                  <Text style={styles.forecastValue}>
                    {formatSalinity(forecast30?.predicted_salinity_psu)}
                  </Text>
                  <Text style={styles.forecastUnit}>PSU</Text>
                </GlassCard>
              </View>

              <GlassCard style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <View>
                    <Text style={styles.chartTitle}>Salinity Trend</Text>
                    <Text style={styles.mutedText}>
                      Historical readings and future forecasts
                    </Text>
                  </View>
                  <Ionicons
                    name="analytics-outline"
                    size={23}
                    color={palette.accentCyan}
                  />
                </View>

                {historyLoading ? (
                  <ActivityIndicator
                    style={{ marginVertical: 35 }}
                    color={palette.accentCyan}
                  />
                ) : chartValues.length === 0 ? (
                  <View style={styles.chartEmpty}>
                    <Ionicons
                      name="stats-chart-outline"
                      size={30}
                      color={palette.textTertiary}
                    />
                    <Text style={styles.emptyText}>
                      No salinity readings available for the graph yet.
                    </Text>
                  </View>
                ) : (
                  <>
                    <Svg
                      width="100%"
                      height={CHART_HEIGHT}
                      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                    >
                      {[30, 68, 106, 145].map((y) => (
                        <Line
                          key={y}
                          x1="25"
                          y1={y}
                          x2="330"
                          y2={y}
                          stroke={palette.textTertiary}
                          strokeOpacity={0.25}
                          strokeDasharray="4 5"
                        />
                      ))}

                      <SvgText
                        x="2"
                        y="33"
                        fill={palette.textTertiary}
                        fontSize="9"
                      >
                        {yMax.toFixed(2)}
                      </SvgText>
                      <SvgText
                        x="2"
                        y="145"
                        fill={palette.textTertiary}
                        fontSize="9"
                      >
                        {yMin.toFixed(2)}
                      </SvgText>

                      {historicalPath ? (
                        <Path
                          d={historicalPath}
                          fill="none"
                          stroke={palette.accentCyan}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : null}

                      {forecastPath ? (
                        <Path
                          d={forecastPath}
                          fill="none"
                          stroke={palette.accentPurple}
                          strokeWidth="2.5"
                          strokeDasharray="6 5"
                          strokeLinecap="round"
                        />
                      ) : null}

                      {chartPoints.map((point, index) => (
                        <Circle
                          key={`history-${index}`}
                          cx={point.x}
                          cy={point.y}
                          r="3"
                          fill={palette.accentCyan}
                        />
                      ))}

                      {forecastChartPoints.map((point, index) => (
                        <Circle
                          key={`forecast-${index}`}
                          cx={point.x}
                          cy={point.y}
                          r="5"
                          fill={palette.accentPurple}
                          stroke={palette.bgDeep}
                          strokeWidth="2"
                        />
                      ))}

                      <SvgText
                        x="30"
                        y="174"
                        fill={palette.textTertiary}
                        fontSize="10"
                      >
                        Past
                      </SvgText>
                      <SvgText
                        x="235"
                        y="174"
                        fill={palette.textTertiary}
                        fontSize="10"
                      >
                        Now
                      </SvgText>
                      <SvgText
                        x="285"
                        y="174"
                        fill={palette.accentPurple}
                        fontSize="10"
                      >
                        Future
                      </SvgText>
                    </Svg>

                    <View style={styles.legend}>
                      <View style={styles.legendItem}>
                        <View
                          style={[
                            styles.legendLine,
                            { backgroundColor: palette.accentCyan },
                          ]}
                        />
                        <Text style={styles.legendText}>Historical</Text>
                      </View>
                      <View style={styles.legendItem}>
                        <View
                          style={[
                            styles.legendLine,
                            { backgroundColor: palette.accentPurple },
                          ]}
                        />
                        <Text style={styles.legendText}>Forecast</Text>
                      </View>
                    </View>
                  </>
                )}
              </GlassCard>

              <GlassCard style={styles.modelCard}>
                <View style={styles.modelHeader}>
                  <Ionicons
                    name="hardware-chip-outline"
                    size={20}
                    color={palette.accentCyan}
                  />
                  <Text style={styles.chartTitle}>Forecast Information</Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Model</Text>
                  <Text style={styles.infoValue}>
                    {latestForecast?.model_name ?? "Awaiting forecast"}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Model version</Text>
                  <Text style={styles.infoValue}>
                    {latestForecast?.model_version ?? "—"}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Last forecast generated</Text>
                  <Text style={styles.infoValue}>
                    {latestForecast?.created_at
                      ? new Date(latestForecast.created_at).toLocaleString()
                      : "No forecast available"}
                  </Text>
                </View>

                <Text style={styles.disclaimer}>
                  Forecasts are experimental model estimates, not guaranteed
                  measurements. Accuracy requires validation against calibrated
                  local sensor data.
                </Text>
              </GlassCard>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

function createStyles(palette: ReturnType<typeof useAppTheme>["palette"]) {
  return StyleSheet.create({
    safeArea: { flex: 1 },
    content: { padding: 18, paddingBottom: 35, gap: 16 },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    eyebrow: {
      color: palette.accentCyan,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.5,
    },
    title: {
      color: palette.textPrimary,
      fontSize: 25,
      fontWeight: "800",
      marginTop: 5,
    },
    subtitle: {
      color: palette.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },
    refreshButton: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: palette.bgElevated,
      borderWidth: 1,
      borderColor: palette.glassBorder,
      justifyContent: "center",
      alignItems: "center",
    },
    sectionLabel: {
      color: palette.textSecondary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 1.1,
      marginTop: 5,
    },
    stationSelector: {
      flexDirection: "row",
      gap: 9,
      paddingVertical: 3,
    },
    stationChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: palette.glassBorder,
      backgroundColor: palette.bgCard,
    },
    stationChipActive: {
      borderColor: palette.accentCyan,
      backgroundColor: palette.bgElevated,
    },
    stationChipText: {
      color: palette.textSecondary,
      fontSize: 12,
      fontWeight: "600",
    },
    stationChipTextActive: {
      color: palette.accentCyan,
    },
    loadingRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      padding: 30,
    },
    sensorInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    currentCard: {
      borderColor: palette.accentCyan + "65",
    },
    cardHeading: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardEyebrow: {
      color: palette.textSecondary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },
    currentValue: {
      color: palette.textPrimary,
      fontSize: 37,
      fontWeight: "800",
      marginTop: 8,
      fontVariant: ["tabular-nums"],
    },
    unit: {
      color: palette.textSecondary,
      fontSize: 15,
      fontWeight: "600",
    },
    currentIcon: {
      width: 51,
      height: 51,
      borderRadius: 17,
      backgroundColor: palette.accentCyan + "18",
      justifyContent: "center",
      alignItems: "center",
    },
    currentFooter: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      borderTopWidth: 1,
      borderTopColor: palette.glassBorder,
      paddingTop: 12,
      marginTop: 15,
    },
    liveDot: {
      width: 7,
      height: 7,
      borderRadius: 5,
      backgroundColor: palette.accentGreen,
    },
    timestamp: {
      color: palette.textTertiary,
      fontSize: 11,
      marginLeft: "auto",
    },
    forecastRow: {
      flexDirection: "row",
      gap: 12,
    },
    forecastCard: {
      flex: 1,
      minWidth: 0,
      padding: 14,
    },
    forecastIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      backgroundColor: palette.bgElevated,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    forecastHorizon: {
      color: palette.textSecondary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },
    forecastValue: {
      color: palette.textPrimary,
      fontSize: 22,
      fontWeight: "800",
      marginTop: 7,
      fontVariant: ["tabular-nums"],
    },
    forecastUnit: {
      color: palette.textTertiary,
      fontSize: 11,
      marginTop: 2,
    },
    chartCard: { padding: 15 },
    chartHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    chartTitle: {
      color: palette.textPrimary,
      fontSize: 15,
      fontWeight: "800",
    },
    mutedText: {
      color: palette.textTertiary,
      fontSize: 11,
      marginTop: 4,
    },
    chartEmpty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 35,
      gap: 10,
    },
    legend: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 24,
      marginTop: 2,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    legendLine: {
      width: 18,
      height: 3,
      borderRadius: 2,
    },
    legendText: {
      color: palette.textSecondary,
      fontSize: 11,
    },
    modelCard: { gap: 13 },
    modelHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      marginBottom: 3,
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 12,
    },
    infoLabel: {
      color: palette.textTertiary,
      fontSize: 11,
      flex: 1,
    },
    infoValue: {
      color: palette.textPrimary,
      fontSize: 11,
      fontWeight: "600",
      flex: 1.3,
      textAlign: "right",
    },
    disclaimer: {
      color: palette.textTertiary,
      fontSize: 10,
      lineHeight: 16,
      borderTopWidth: 1,
      borderTopColor: palette.glassBorder,
      paddingTop: 11,
    },
    emptyTitle: {
      color: palette.textPrimary,
      fontSize: 15,
      fontWeight: "700",
      marginTop: 10,
    },
    emptyText: {
      color: palette.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 6,
    },
  });
}
