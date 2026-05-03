// utils/Tracker.js
// Karbon hesaplama motoru + useCarbon hook

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export const EMISSION_RATES = {
  car:        150,
  bus:         40,
  cycling:      0,
  walking:      0,
  stationary:   0,
};

export const MODE_CONFIG = {
  walking:    { label: "Yürüyüş",      emoji: "🚶", color: "#2196F3" },
  cycling:    { label: "Bisiklet",     emoji: "🚴", color: "#4CAF50" },
  bus:        { label: "Toplu Taşıma", emoji: "🚌", color: "#FF9800" },
  car:        { label: "Araç",         emoji: "🚗", color: "#F44336" },
  stationary: { label: "Bekliyor",     emoji: "⏸️", color: "#9E9E9E" },
};

export const GOALS = {
  dailyCarbonSavedG:   500,
  weeklyPointsForTree: 3500,
  dailySteps:          8000,
};

export function calculateBlockedEmission(distanceKm, mode) {
  const car     = distanceKm * EMISSION_RATES.car;
  const current = distanceKm * (EMISSION_RATES[mode] ?? 0);
  return Math.max(0, car - current);
}

export function calculateCarEmission(distanceKm) {
  return Math.round(distanceKm * EMISSION_RATES.car);
}

export function calculateSavingPercent(distanceKm, mode) {
  const car = distanceKm * EMISSION_RATES.car;
  if (car === 0) return 0;
  return Math.round((calculateBlockedEmission(distanceKm, mode) / car) * 100);
}

export function co2ToScore(co2Grams) { return Math.round(co2Grams); }

export function formatCO2(grams) {
  return grams >= 1000 ? `${(grams / 1000).toFixed(2)} kg` : `${Math.round(grams)} g`;
}

export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(2)} km`;
}

// ── useCarbon Hook ────────────────────────────────────────────
export function useCarbon(distanceKm = 0, selectedMode = "walking") {
  const [weeklyPoints,   setWeeklyPoints]   = useState(0);
  const [todayPoints,    setTodayPoints]    = useState(0);
  const [showHeroBadge,  setShowHeroBadge]  = useState(false);
  const [showTreeBadge,  setShowTreeBadge]  = useState(false);

  const blockedEmissionG  = Math.round(calculateBlockedEmission(distanceKm, selectedMode));
  const carEmissionG      = calculateCarEmission(distanceKm);
  const currentEmissionG  = Math.round(distanceKm * (EMISSION_RATES[selectedMode] ?? 0));
  const savingPercent     = calculateSavingPercent(distanceKm, selectedMode);

  // Rozet: günlük hedef
  useEffect(() => {
    if (blockedEmissionG >= GOALS.dailyCarbonSavedG) setShowHeroBadge(true);
  }, [blockedEmissionG]);

  // Rozet: haftalık fidan
  useEffect(() => {
    if (weeklyPoints >= GOALS.weeklyPointsForTree) setShowTreeBadge(true);
  }, [weeklyPoints]);

  // Haftalık puanı AsyncStorage'den yükle
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem("@kp_weekly_points");
        if (raw) setWeeklyPoints(parseInt(raw, 10));
      } catch (_) {}
    })();
  }, []);

  const commitSession = async () => {
    const pts = co2ToScore(blockedEmissionG);
    setTodayPoints((p) => p + pts);

    const newWeekly = weeklyPoints + pts;
    setWeeklyPoints(newWeekly);

    try {
      await AsyncStorage.setItem("@kp_weekly_points", String(newWeekly));
    } catch (_) {}

    return pts;
  };

  return {
    blockedEmissionG,
    carEmissionG,
    currentEmissionG,
    savingPercent,
    todayPoints,
    weeklyPoints,
    showHeroBadge,
    showTreeBadge,
    commitSession,
  };
}