// utils/LocationService.js
// GPS konum takibi ve mesafe hesaplama

import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";

export function haversineDistance(coord1, coord2) {
  const R  = 6371000;
  const φ1 = (coord1.latitude  * Math.PI) / 180;
  const φ2 = (coord2.latitude  * Math.PI) / 180;
  const Δφ = ((coord2.latitude  - coord1.latitude)  * Math.PI) / 180;
  const Δλ = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;
  const a  = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useLocationTracking() {
  const [isTracking,        setIsTracking]        = useState(false);
  const [totalDistanceKm,   setTotalDistanceKm]   = useState(0);
  const [currentSpeedKmh,   setCurrentSpeedKmh]   = useState(0);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const locationSub  = useRef(null);
  const prevLocation = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionGranted(status === "granted");
    })();
  }, []);

  const startTracking = useCallback(async () => {
    if (!permissionGranted) {
      alert("Konum izni gereklidir. Ayarlardan izin verin.");
      return;
    }
    setIsTracking(true);
    setTotalDistanceKm(0);
    prevLocation.current = null;

    locationSub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 2000, distanceInterval: 5 },
      (location) => {
        const coords = location.coords;
        const speed  = Math.max(0, coords.speed ?? 0) * 3.6; // m/s → km/h
        setCurrentSpeedKmh(speed);

        if (prevLocation.current) {
          const dist = haversineDistance(prevLocation.current, coords);
          if (dist > 3) {
            setTotalDistanceKm((prev) => prev + dist / 1000);
          }
        }
        prevLocation.current = coords;
      },
    );
  }, [permissionGranted]);

  const stopTracking = useCallback(() => {
    locationSub.current?.remove();
    locationSub.current = null;
    setIsTracking(false);
    setCurrentSpeedKmh(0);
    prevLocation.current = null;
  }, []);

  const resetTracking = useCallback(() => {
    stopTracking();
    setTotalDistanceKm(0);
  }, [stopTracking]);

  useEffect(() => {
    return () => { locationSub.current?.remove(); };
  }, []);

  return {
    isTracking,
    totalDistanceKm,
    currentSpeedKmh,
    permissionGranted,
    startTracking,
    stopTracking,
    resetTracking,
  };
}