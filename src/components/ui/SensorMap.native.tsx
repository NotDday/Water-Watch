
import type { Sensor } from "@/hooks/useSupabaseData";
import MapView, { Marker } from "react-native-maps";

type SensorMapProps = {
  sensors: Sensor[];
};

export default function SensorMap({ sensors }: SensorMapProps) {
  return (
    <MapView
      style={{ width: "100%", height: 240, borderRadius: 14 }}
      initialRegion={{
        latitude: 9.684,
        longitude: 76.335,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      }}
    >
      {sensors.map((sensor) => (
        <Marker
          key={sensor.id}
          coordinate={{
            latitude: sensor.lat,
            longitude: sensor.lng,
          }}
          title={sensor.name}
          description={sensor.category}
        />
      ))}
    </MapView>
  );
}
