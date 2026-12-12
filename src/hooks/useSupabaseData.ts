
import { useCallback, useEffect, useState } from "react";

import type { Database } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

// Generate unique names for Realtime channels
let realtimeChannelCounter = 0;

type Station = Database["public"]["Tables"]["stations"]["Row"];
type Sensor = Database["public"]["Tables"]["sensors"]["Row"];
type SensorReading = Database["public"]["Tables"]["sensor_readings"]["Row"];
type Prediction = Database["public"]["Tables"]["predictions"]["Row"];
type Complaint = Database["public"]["Tables"]["complaints"]["Row"];

export type { Complaint, Prediction, Sensor, SensorReading, Station };

// Fetch all monitoring stations
export function useStations() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from("stations")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (!cancelled) {
          if (error) {
            console.error("Stations fetch error:", error.message);
          } else {
            setStations(data ?? []);
          }
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { stations, loading };
}

// Fetch sensors belonging to a selected station
export function useSensors(stationId: string | null) {
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stationId) {
      queueMicrotask(() => {
        setSensors([]);
        setLoading(false);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => setLoading(true));

    supabase
      .from("sensors")
      .select("*")
      .eq("station_id", stationId)
      .order("name")
      .then(({ data, error }) => {
        if (!cancelled) {
          if (error) {
            console.error("Sensors fetch error:", error.message);
          } else {
            setSensors(data ?? []);
          }
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [stationId]);

  return { sensors, loading };
}

// Fetch the latest +15m and +30m salinity forecasts for each sensor
export function useSalinityForecasts(sensorIds: string[]) {
  type SalinityForecast =
    Database["public"]["Tables"]["salinity_forecasts"]["Row"];

  const [forecasts, setForecasts] = useState<
    Record<string, Partial<Record<15 | 30, SalinityForecast>>>
  >({});
  const [loading, setLoading] = useState(false);

  const key = sensorIds.join(",");

  const fetchForecasts = useCallback(async () => {
    const ids = key ? key.split(",") : [];

    if (ids.length === 0) {
      setForecasts({});
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("salinity_forecasts")
      .select("*")
      .in("sensor_id", ids)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Salinity forecasts fetch error:", error.message);
      setLoading(false);
      return;
    }

    const map: Record<
      string,
      Partial<Record<15 | 30, SalinityForecast>>
    > = {};

    for (const forecast of data ?? []) {
      const horizon = forecast.horizon_minutes;

      if (horizon !== 15 && horizon !== 30) continue;

      map[forecast.sensor_id] ??= {};

      if (!map[forecast.sensor_id][horizon]) {
        map[forecast.sensor_id][horizon] = forecast;
      }
    }

    setForecasts(map);
    setLoading(false);
  }, [key]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      await fetchForecasts();
    };

    if (!cancelled) run();

    return () => {
      cancelled = true;
    };
  }, [fetchForecasts]);

  return { forecasts, loading, refresh: fetchForecasts };
}

// Fetch the latest reading for every selected sensor
export function useLatestReadings(sensorIds: string[]) {
  const [readings, setReadings] = useState<
    Record<string, SensorReading>
  >({});
  const [loading, setLoading] = useState(true);

  const key = sensorIds.join(",");

  useEffect(() => {
    const ids = key ? key.split(",") : [];

    if (ids.length === 0) {
      queueMicrotask(() => { setReadings({}); setLoading(false); });
      return;
    }

    let cancelled = false;
    const sensorSet = new Set(ids);

    queueMicrotask(() => setLoading(true));

    Promise.all(
      ids.map((id) =>
        supabase
          .from("sensor_readings")
          .select("*")
          .eq("sensor_id", id)
          .order("recorded_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      )
    )
      .then((results) => {
        if (cancelled) return;

        const map: Record<string, SensorReading> = {};

        results.forEach(({ data, error }) => {
          if (error) {
            console.error("Reading fetch error:", error.message);
          } else if (data) {
            map[data.sensor_id] = data;
          }
        });

        setReadings(map);
        setLoading(false);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Readings fetch error:", error);
          setLoading(false);
        }
      });

    const channelName = `sensor-readings-live-${++realtimeChannelCounter}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "sensor_readings",
        },
        (payload) => {
          const reading = payload.new as SensorReading;

          if (!sensorSet.has(reading.sensor_id)) return;

          setReadings((previous) => {
            const current = previous[reading.sensor_id];

            if (
              current &&
              current.recorded_at >= reading.recorded_at
            ) {
              return previous;
            }

            return {
              ...previous,
              [reading.sensor_id]: reading,
            };
          });
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error("Sensor readings Realtime channel error");
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [key]);

  return { readings, loading };
}

// Fetch the latest prediction for every selected sensor
export function useLatestPredictions(sensorIds: string[]) {
  const [predictions, setPredictions] = useState<
    Record<string, Prediction>
  >({});
  const [loading, setLoading] = useState(true);

  const key = sensorIds.join(",");

  useEffect(() => {
    const ids = key ? key.split(",") : [];

    if (ids.length === 0) {
      queueMicrotask(() => { setPredictions({}); setLoading(false); });
      return;
    }

    let cancelled = false;
    const sensorSet = new Set(ids);

    queueMicrotask(() => setLoading(true));

    Promise.all(
      ids.map((id) =>
        supabase
          .from("predictions")
          .select("*")
          .eq("sensor_id", id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      )
    )
      .then((results) => {
        if (cancelled) return;

        const map: Record<string, Prediction> = {};

        results.forEach(({ data, error }) => {
          if (error) {
            console.error("Prediction fetch error:", error.message);
          } else if (data) {
            map[data.sensor_id] = data;
          }
        });

        setPredictions(map);
        setLoading(false);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Predictions fetch error:", error);
          setLoading(false);
        }
      });

    const channelName = `sensor-predictions-live-${++realtimeChannelCounter}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "predictions",
        },
        (payload) => {
          const prediction = payload.new as Prediction;

          if (!sensorSet.has(prediction.sensor_id)) return;

          setPredictions((previous) => {
            const current = previous[prediction.sensor_id];

            if (
              current &&
              current.created_at >= prediction.created_at
            ) {
              return previous;
            }

            return {
              ...previous,
              [prediction.sensor_id]: prediction,
            };
          });
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error("Predictions Realtime channel error");
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [key]);

  return { predictions, loading };
}

// Existing complaints functionality
export function useComplaints() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!cancelled) {
          if (error) {
            console.error("Complaints fetch error:", error.message);
          } else {
            setComplaints(data ?? []);
          }
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const refresh = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  return { complaints, loading, refresh };
}

export async function submitComplaint(fields: {
  category: string;
  description: string;
  location: string;
  photoUrl?: string | null;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("complaints").insert({
    user_id: user.id,
    category: fields.category,
    description: fields.description,
    location: fields.location,
    photo_url: fields.photoUrl ?? null,
  });

  if (error) throw error;
}

export function useComplaintCount(userId?: string) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    let query = supabase
      .from("complaints")
      .select("id", { count: "exact", head: true });

    if (userId) {
      query = query.eq("user_id", userId);
    }

    query.then(({ count: c, error }) => {
      if (!cancelled) {
        if (error) {
          console.error("Complaint count error:", error.message);
        } else {
          setCount(c ?? 0);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return count;
}
