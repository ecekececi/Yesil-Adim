// ─────────────────────────────────────────────────────────────
//  LocationService.js
//  GPS konum takibi ve mesafe hesaplama servisi
//  Projeye ekle: /utils/LocationService.js
// ─────────────────────────────────────────────────────────────

import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * İki GPS koordinatı arasındaki mesafeyi metre cinsinden hesaplar
 * Haversine Formülü
 */
export function haversineDistance(coord1, coord2) {
  const R = 6371000; // Dünya yarıçapı (metre)
  const φ1 = (coord1.latitude * Math.PI) / 180;
  const φ2 = (coord2.latitude * Math.PI) / 180;
  const Δφ = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const Δλ = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * GPS hızından ulaşım modunu tahmin eder (otomatik tespit için)
 * @param {number} speedMs - m/s cinsinden anlık hız
 */
export function detectModeFromSpeed(speedMs) {
  if (speedMs < 0.5) return 'stationary';
  if (speedMs < 2.5) return 'walking';    // 0–9 km/s → yürüyüş
  if (speedMs < 8.5) return 'cycling';   // 9–30 km/s → bisiklet
  if (speedMs < 20)  return 'bus';       // 30–72 km/s → toplu taşıma
  return 'car';                          // >72 km/s → araç
}

/**
 * useLocationTracking Hook
 * Kullanıcıdan konum izni alır, anlık konum ve mesafe ölçer
 *
 * @returns {object} { isTracking, permissionGranted, currentLocation,
 *                     totalDistanceMeters, currentSpeedMs, detectedMode,
 *                     startTracking, stopTracking, resetTracking }
 */
export function useLocationTracking() {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [totalDistanceMeters, setTotalDistanceMeters] = useState(0);
  const [currentSpeedMs, setCurrentSpeedMs] = useState(0);
  const [detectedMode, setDetectedMode] = useState('stationary');

  const locationSubscription = useRef(null);
  const prevLocation = useRef(null);

  // ── İzin iste ────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setPermissionGranted(true);
      } else {
        setPermissionGranted(false);
        alert(
          'Konum izni gerekli!\n\nMesafe hesaplaması için lütfen ayarlardan konum iznini etkinleştirin.'
        );
      }
    })();
  }, []);

  // ── Takibi başlat ─────────────────────────────────────────
  const startTracking = useCallback(async () => {
    if (!permissionGranted) {
      alert('Konum izni verilmedi. Ayarları kontrol edin.');
      return;
    }

    setIsTracking(true);
    prevLocation.current = null;

    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000,      // Her 2 saniyede bir güncelle
        distanceInterval: 5,     // 5 metreden az değişimi yok say
      },
      (location) => {
        const coords = location.coords;
        const speed = coords.speed > 0 ? coords.speed : 0; // m/s

        setCurrentLocation(coords);
        setCurrentSpeedMs(speed);
        setDetectedMode(detectModeFromSpeed(speed));

        if (prevLocation.current) {
          const dist = haversineDistance(prevLocation.current, coords);
          // Gürültüyü filtrele: 3m'den küçük sıçramaları say
          if (dist > 3) {
            setTotalDistanceMeters((prev) => prev + dist);
          }
        }

        prevLocation.current = coords;
      }
    );
  }, [permissionGranted]);

  // ── Takibi durdur ─────────────────────────────────────────
  const stopTracking = useCallback(() => {
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
    setIsTracking(false);
    setCurrentSpeedMs(0);
    setDetectedMode('stationary');
    prevLocation.current = null;
  }, []);

  // ── Sıfırla ───────────────────────────────────────────────
  const resetTracking = useCallback(() => {
    stopTracking();
    setTotalDistanceMeters(0);
    setCurrentLocation(null);
  }, [stopTracking]);

  // ── Temizlik ─────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
    };
  }, []);

  return {
    isTracking,
    permissionGranted,
    currentLocation,
    totalDistanceMeters,
    totalDistanceKm: totalDistanceMeters / 1000,
    currentSpeedMs,
    currentSpeedKmh: currentSpeedMs * 3.6,
    detectedMode,
    startTracking,
    stopTracking,
    resetTracking,
  };
}
