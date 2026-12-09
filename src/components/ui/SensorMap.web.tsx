
import "maplibre-gl/dist/maplibre-gl.css";
import React from "react";
import { View } from "react-native";

import type { Sensor } from "@/hooks/useSupabaseData";

type SensorMapProps = {
  sensors: Sensor[];
};

export default function SensorMap({ sensors }: SensorMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<any>(null);
  const mapLibreRef = React.useRef<any>(null);
  const markersRef = React.useRef<any[]>([]);

  const [mapReady, setMapReady] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    let map: any = null;

    async function initializeMap() {
      try {
        const MapLibre = await import("maplibre-gl");

        if (cancelled || !containerRef.current) return;

        // Configure the locally hosted worker before creating the map.
        MapLibre.setWorkerUrl("/maplibre-gl-worker.mjs");

        mapLibreRef.current = MapLibre;

        map = new MapLibre.Map({
          container: containerRef.current,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: [76.335, 9.684],
          zoom: 14,
        });

        mapRef.current = map;

        map.addControl(
          new MapLibre.NavigationControl(),
          "top-right"
        );

        map.on("load", () => {
          if (!cancelled) {
            setMapReady(true);
          }
        });

        map.on("error", (event: any) => {
          console.error("MapLibre error:", event.error);
        });
      } catch (error) {
        console.error("Map initialization failed:", error);
      }
    }

    initializeMap();

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      map?.remove();

      mapRef.current = null;
      mapLibreRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;
    const MapLibre = mapLibreRef.current;

    if (!map || !MapLibre || !mapReady) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    sensors.forEach((sensor) => {
      const element = document.createElement("div");

      Object.assign(element.style, {
        width: "18px",
        height: "18px",
        borderRadius: "50%",
        backgroundColor: "#0D9488",
        border: "3px solid white",
        boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
        cursor: "pointer",
      });

      const popup = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = sensor.name;

      const category = document.createElement("div");
      category.textContent = `Category: ${sensor.category}`;

      popup.appendChild(title);
      popup.appendChild(category);

      const marker = new MapLibre.Marker({ element })
        .setLngLat([sensor.lng, sensor.lat])
        .setPopup(
          new MapLibre.Popup({ offset: 20 }).setDOMContent(popup)
        )
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [sensors, mapReady]);

  return (
    <View
      style={{
        height: 240,
        width: "100%",
        overflow: "hidden",
        borderRadius: 14,
      }}
    >
      <div
        ref={containerRef}
        style={{
          height: "240px",
          width: "100%",
        }}
      />
    </View>
  );
}
