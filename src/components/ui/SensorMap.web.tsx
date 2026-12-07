
import React from "react";
import { Text, View } from "react-native";

import type { Sensor } from "@/hooks/useSupabaseData";

type SensorMapProps = {
  sensors: Sensor[];
};

export default function SensorMap({ sensors }: SensorMapProps) {
  const [MapComponent, setMapComponent] =
    React.useState<React.ComponentType<any> | null>(null);

  React.useEffect(() => {
    import("react-leaflet").then((ReactLeaflet) => {
      import("leaflet").then((LeafletModule) => {
        const L = LeafletModule.default;

        const icon = new L.Icon({
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        });

        const Map = () => (
          <ReactLeaflet.MapContainer
            center={[9.684, 76.335]}
            zoom={14}
            style={{ width: "100%", height: "240px" }}
          >
            <ReactLeaflet.TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {sensors.map((sensor) => (
              <ReactLeaflet.Marker
                key={sensor.id}
                position={[sensor.lat, sensor.lng]}
                icon={icon}
              >
                <ReactLeaflet.Popup>
                  <strong>{sensor.name}</strong>
                  <br />
                  Category: {sensor.category}
                </ReactLeaflet.Popup>
              </ReactLeaflet.Marker>
            ))}
          </ReactLeaflet.MapContainer>
        );

        setMapComponent(() => Map);
      });
    });
  }, [sensors]);

  if (!MapComponent) {
    return (
      <View style={{ height: 240, alignItems: "center", justifyContent: "center" }}>
        <Text>Loading sensor map...</Text>
      </View>
    );
  }

  return (
    <View style={{ height: 240, overflow: "hidden", borderRadius: 14 }}>
      <MapComponent />
    </View>
  );
}

