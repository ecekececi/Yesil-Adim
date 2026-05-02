// ─────────────────────────────────────────────────────────────
//  src/utils/Tracker.js  — Firebase entegreli güncel versiyon
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { saveSession, getUserProfile, updateBadges, updateStreak } from './database';

// ── Emisyon Sabitleri (g CO₂ / km) ───────────────────────────
export const EMISSION_RATES = {
  car:        150,
  bus:         40,
  cycling:      0,
  walking:      0,
  stationary:   0,
};

export const MODE_CONFIG = {
  walking:    { label: 'Yürüyüş',      emoji: '🚶', color: '#2196F3' },
  cycling:    { label: 'Bisiklet',     emoji: '🚴', color: '#4CAF50' },
  bus:        { label: 'Toplu Taşıma', emoji: '🚌', color: '#FF9800' },
  car:        { label: 'Araç',         emoji: '🚗', color: '#F44336' },
  stationary: { label: 'Bekliyor',     emoji: '⏸️', color: '#9E9E9E' },
};

// ── Hedefler ──────────────────────────────────────────────────
export const GOALS = {
  dailyCarbonSavedG:   500,   // Günlük → "Günlük Kahraman" rozeti
  weeklyCarbonSavedG:  3000,  // Haftalık → "Haftalık Kahraman" rozeti
  dailySteps:          8000,
};

// ── Rozet tanımları ───────────────────────────────────────────
export const BADGE_DEFINITIONS = [
  {
    id:          'daily_hero',
    title:       '🌿 Günlük Kahraman',
    description: 'Günlük 500g CO₂ tasarrufu hedefine ulaştın!',
    color:       '#00C853',
    type:        'daily',
    threshold:   GOALS.dailyCarbonSavedG,
  },
  {
    id:          'weekly_hero',
    title:       '⚡ Haftalık Kahraman',
    description: 'Haftalık 3000g CO₂ tasarrufu hedefine ulaştın!',
    color:       '#FF9800',
    type:        'weekly',
    threshold:   GOALS.weeklyCarbonSavedG,
  },
  {
    id:          'monthly_tree',
    title:       '🌳 Fidan Sahibi',
    description: 'Bu ay en yüksek puanı aldın! Adına fidan dikildi.',
    color:       '#4CAF50',
    type:        'monthly',
  },
  {
    id:          'first_walk',
    title:       '👟 İlk Adım',
    description: 'İlk yürüyüş aktiviteni tamamladın.',
    color:       '#2196F3',
  },
  {
    id:          'streak_3',
    title:       '🔥 3 Günlük Seri',
    description: '3 gün üst üste aktif oldun!',
    color:       '#F44336',
  },
  {
    id:          'streak_7',
    title:       '🏆 Haftalık Seri',
    description: '7 gün üst üste aktif oldun!',
    color:       '#FFD700',
  },
];

// ── Hesaplama fonksiyonları ───────────────────────────────────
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

export function co2ToScore(co2Grams) {
  return Math.round(co2Grams);
}

export function formatCO2(grams) {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`;
  return `${Math.round(grams)} g`;
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}

// ── useCarbon Hook ────────────────────────────────────────────
export function useCarbon(distanceKm = 0, selectedMode = 'walking', uid = null) {

  const [profile,            setProfile]           = useState(null);
  const [todayCO2Saved,      setTodayCO2Saved]     = useState(0);
  const [weeklyCO2Saved,     setWeeklyCO2Saved]    = useState(0);
  const [earnedBadges,       setEarnedBadges]       = useState([]);
  const [newBadgePopup,      setNewBadgePopup]      = useState(null);
  const [isSaving,           setIsSaving]           = useState(false);

  // Anlık değerler
  const blockedEmissionG = Math.round(calculateBlockedEmission(distanceKm, selectedMode));
  const carEmissionG     = calculateCarEmission(distanceKm);
  const currentEmissionG = Math.round(distanceKm * (EMISSION_RATES[selectedMode] ?? 0));
  const savingPercent    = calculateSavingPercent(distanceKm, selectedMode);

  // Profili yükle
  useEffect(() => {
    if (!uid) return;
    (async () => {
      const p = await getUserProfile(uid);
      if (p) {
        setProfile(p);
        setEarnedBadges(p.badges || []);
      }
    })();
  }, [uid]);

  // ── Oturumu Firebase'e kaydet ─────────────────────────────
  const commitSession = useCallback(async (sessionDistanceKm, mode, steps = 0) => {
    if (!uid || sessionDistanceKm <= 0) return null;
    setIsSaving(true);

    const co2Saved  = calculateBlockedEmission(sessionDistanceKm, mode);
    const score     = co2ToScore(co2Saved);
    const session   = {
      mode,
      distanceKm:  sessionDistanceKm,
      co2Saved:    Math.round(co2Saved),
      score,
      steps,
      duration:    0,
      date:        new Date().toISOString().slice(0, 10),
    };

    try {
      await saveSession(uid, session);
      const newStreak = await updateStreak(uid);

      // Günlük / haftalık birikimi güncelle
      const newDailyCO2  = todayCO2Saved  + co2Saved;
      const newWeeklyCO2 = weeklyCO2Saved + co2Saved;
      setTodayCO2Saved(newDailyCO2);
      setWeeklyCO2Saved(newWeeklyCO2);

      // Rozet kontrolü
      const newBadges = await checkAndAwardBadges({
        uid,
        existingBadges: earnedBadges,
        dailyCO2:   newDailyCO2,
        weeklyCO2:  newWeeklyCO2,
        streak:     newStreak,
        mode,
        setEarnedBadges,
        setNewBadgePopup,
      });

      // Profili güncelle
      const updatedProfile = await getUserProfile(uid);
      setProfile(updatedProfile);

      setIsSaving(false);
      return { score, co2Saved: Math.round(co2Saved), newBadges };
    } catch (e) {
      console.error('Oturum kaydedilemedi:', e);
      setIsSaving(false);
      return null;
    }
  }, [uid, todayCO2Saved, weeklyCO2Saved, earnedBadges]);

  return {
    // Anlık
    blockedEmissionG,
    carEmissionG,
    currentEmissionG,
    savingPercent,

    // Birikim
    todayCO2Saved:    Math.round(todayCO2Saved),
    weeklyCO2Saved:   Math.round(weeklyCO2Saved),
    totalScore:       profile?.totalScore || 0,

    // Rozetler
    earnedBadges,
    newBadgePopup,
    clearBadgePopup: () => setNewBadgePopup(null),

    // Aksiyonlar
    commitSession,
    isSaving,
  };
}

// ── Rozet verme mantığı ───────────────────────────────────────
async function checkAndAwardBadges({
  uid, existingBadges, dailyCO2, weeklyCO2, streak, mode,
  setEarnedBadges, setNewBadgePopup,
}) {
  const awarded = [];
  const current = [...existingBadges];

  function tryAward(badgeId) {
    if (current.includes(badgeId)) return;
    const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
    if (!def) return;
    current.push(badgeId);
    awarded.push(def);
    // İlk yeni rozeti popup olarak göster
    setNewBadgePopup(def);
  }

  // Günlük hedef
  if (dailyCO2  >= GOALS.dailyCarbonSavedG)  tryAward('daily_hero');
  // Haftalık hedef
  if (weeklyCO2 >= GOALS.weeklyCarbonSavedG) tryAward('weekly_hero');
  // İlk yürüyüş
  if (mode === 'walking')                    tryAward('first_walk');
  // Seri
  if (streak >= 3)                           tryAward('streak_3');
  if (streak >= 7)                           tryAward('streak_7');

  if (awarded.length > 0) {
    setEarnedBadges(current);
    await updateBadges(uid, current);
  }

  return awarded;
}
