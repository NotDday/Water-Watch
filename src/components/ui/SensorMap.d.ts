import type { Sensor } from '@/hooks/useSupabaseData';

type SensorMapProps = { sensors: Sensor[] };
declare const SensorMap: (props: SensorMapProps) => JSX.Element;
export default SensorMap;
