// Auto GPS capture for grievance submission. Gracefully degrades.
import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

type Coords = { lat: number; lng: number } | null;

export function useCurrentLocation() {
  const [coords, setCoords] = useState<Coords>(null);
  const [status, setStatus] = useState<'idle' | 'locating' | 'ready' | 'denied'>('idle');

  const locate = useCallback(async () => {
    if (Platform.OS === 'web') {
      setStatus('denied');
      return;
    }
    try {
      setStatus('locating');
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== 'granted') {
        setStatus('denied');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setStatus('ready');
    } catch {
      setStatus('denied');
    }
  }, []);

  // Call locate via setTimeout to avoid calling setState directly in useEffect body
  useEffect(() => {
    const timer = setTimeout(locate, 0);
    return () => clearTimeout(timer);
  }, [locate]);

  return { coords, status, retry: locate };
}

export function formatCoords(coords: NonNullable<Coords>): string {
  return `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;
}
