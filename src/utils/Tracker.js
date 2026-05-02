// ─────────────────────────────────────────────────────────────
//  Tracker.js
//  Karbon hesaplama motoru + uygulama state yönetimi
//  Projeye ekle: /utils/Tracker.js  (veya components/Tracker.js)
// ─────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

// ── Emisyon Sabitleri (g CO₂ / km) ───────────────────────────
export const EMISSION_RATES = {
  car:      150,   // Kişisel otomobil — referans noktası
  bus:       40,   // Toplu taşıma (otobüs / metro) — kişi başı
  cycling:    0,   // Bisiklet
  walking:    0,   // Yürüyüş
  stationary: 0,
};

// ── Ulaşım Modu Etiketi & Görseli ────────────────────────────
export const MODE_CONFIG = {
  walking:    { label: 'Yürüyüş',      emoji: '🚶', color: '#2196F3' },
  cycling:    { label: 'Bisiklet',     emoji: '🚴', color: '#4CAF50' },
  bus:        { label: 'Toplu Taşıma', emoji: '🚌', color: '#FF9800' },
  car:        { label: 'Araç',         emoji: '🚗', color: '#F44336' },
  stationary: { label: 'Bekliyor',     emoji: '⏸️', color: '#9E9E9E' },
};

// ── Günlük / Haftalık Hedefler ────────────────────────────────
export const GOALS = {
  dailyCarbonSavedG:   500,    // 500g günlük tasarruf → "Yeşil Kahraman" rozeti
  weeklyPointsForTree: 3500,   // 3500 puan (≈ 500g × 7 gün) → Fidan ödülü
  dailySteps:          8000,
  dailyDistanceKm:     5,
};

// ── Karbon Hesaplama Fonksiyonları ───────────────────────────

/**
 * Seçili ulaşım modunda kat edilen emisyonu hesaplar
 * @param {number} distanceKm
 * @param {string} mode  - 'walking' | 'cycling' | 'bus' | 'car'
 * @returns {number} gram CO₂
 */
export function calculateEmission(distanceKm, mode) {
  // Gelen mesafeyi sayıya zorla, geçersizse 0 yap
  const dist = Number(distanceKm) || 0;
  const rate = EMISSION_RATES[mode] ?? 0;
  return dist * rate;
}
/**
 * Olası otomobil emisyonunu hesaplar (referans)
 * @param {number} distanceKm
 * @returns {number} gram CO₂
 */
export function calculateCarEmission(distanceKm) {
  const dist = Number(distanceKm) || 0;
  return dist * EMISSION_RATES.car;
}

/**
 * Engellenen salınım = (Otomobil emisyonu) - (Mevcut ulaşım emisyonu)
 * @param {number} distanceKm
 * @param {string} mode
 * @returns {number} gram CO₂ tasarruf
 */
export function calculateBlockedEmission(distanceKm, mode) {
  const carEmission = calculateCarEmission(distanceKm);
  const currentEmission = calculateEmission(distanceKm, mode);
  // carEmission NaN ise sonuç NaN olur, o yüzden Math.max koruması önemli
  const diff = carEmission - currentEmission;
  return isNaN(diff) ? 0 : Math.max(0, diff);
}

/**
 * Tasarruf yüzdesini hesaplar
 * @param {number} distanceKm
 * @param {string} mode
 * @returns {number} 0–100 arası yüzde
 */
export function calculateSavingPercent(distanceKm, mode) {
  const car = calculateCarEmission(distanceKm);
  if (!car || car === 0) return 0; // 0'a bölünme hatasını engeller
  const blocked = calculateBlockedEmission(distanceKm, mode);
  const percent = Math.round((blocked / car) * 100);
  return isNaN(percent) ? 0 : percent;
}

/**
 * Karbon tasarrufunu puana çevirir (1g = 1 puan)
 */
export function co2ToPoints(co2Grams) {
  return Math.round(co2Grams);
}

// ── useCarbon Hook ──────────────────────────────────────────
/**
 * Tüm karbon verilerini ve oyunlaştırma mantığını yöneten hook
 *
 * @param {number} distanceKm    - LocationService'ten gelen mesafe
 * @param {string} selectedMode  - Kullanıcının seçtiği ulaşım modu
 */
export function useCarbon(distanceKm = 0, selectedMode = 'walking') {
  const cleanDistance = Number(distanceKm) || 0;
  const cleanMode = selectedMode || 'walking';

  
  const [weeklyPoints, setWeeklyPoints]       = useState(0);
  const [todayPoints, setTodayPoints]         = useState(0);
  const [showTreeBadge, setShowTreeBadge]     = useState(false);
  const [showHeroBadge, setShowHeroBadge]     = useState(false);
  const [badgeHistory, setBadgeHistory]       = useState([]);

  // ── Anlık hesaplamalar (türetilmiş) ───────────────────────
  const blockedEmissionG  = calculateBlockedEmission(distanceKm, selectedMode);
  const carEmissionG      = calculateCarEmission(distanceKm);
  const currentEmissionG  = calculateEmission(distanceKm, selectedMode);
  const savingPercent     = calculateSavingPercent(distanceKm, selectedMode);
  const todayCarbonSaved  = blockedEmissionG;

  // ── Rozet: "Yeşil Kahraman" — günlük 500g hedefi ─────────
  useEffect(() => {
    if (todayCarbonSaved >= GOALS.dailyCarbonSavedG && !showHeroBadge) {
      setShowHeroBadge(true);
      setBadgeHistory((prev) => [
        ...prev,
        { id: 'green_hero', title: '🌿 Yeşil Kahraman', date: new Date().toLocaleDateString('tr-TR') },
      ]);
    }
  }, [todayCarbonSaved, showHeroBadge]);

  // ── Rozet: "Fidan" — haftalık puan hedefi ─────────────────
  useEffect(() => {
    if (weeklyPoints >= GOALS.weeklyPointsForTree && !showTreeBadge) {
      setShowTreeBadge(true);
      setBadgeHistory((prev) => [
        ...prev,
        { id: 'tree', title: '🌳 Fidan Dikti', date: new Date().toLocaleDateString('tr-TR') },
      ]);
    }
  }, [weeklyPoints, showTreeBadge]);

  // ── Oturum tamamlandığında puanı kaydet ───────────────────
  const commitSession = useCallback(async () => {
    const pts = co2ToPoints(blockedEmissionG);

    setTodayPoints((prev) => prev + pts);
    setWeeklyPoints((prev) => prev + pts);

    // AsyncStorage'e kaydet (opsiyonel)
    try {
      const raw = await AsyncStorage.getItem('@kp_weekly_points');
      const saved = raw ? parseInt(raw, 10) : 0;
      await AsyncStorage.setItem('@kp_weekly_points', String(saved + pts));
    } catch (_) {}

    return pts;
  }, [blockedEmissionG]);

  // ── Haftalık puanı yükle ──────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('@kp_weekly_points');
        if (raw) setWeeklyPoints(parseInt(raw, 10));
      } catch (_) {}
    })();
  }, []);

  return {
    // Anlık veriler
    blockedEmissionG:    Math.round(blockedEmissionG),
    carEmissionG:        Math.round(carEmissionG),
    currentEmissionG:    Math.round(currentEmissionG),
    savingPercent,

    // Puan & Rozetler
    todayPoints,
    weeklyPoints,
    showHeroBadge,
    showTreeBadge,
    badgeHistory,

    // Aksiyonlar
    commitSession,
    resetBadges: () => { setShowHeroBadge(false); setShowTreeBadge(false); },
  };
}

// ── Yardımcı formatlayıcılar ─────────────────────────────────
export function formatCO2(grams) {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`;
  return `${grams} g`;
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}
