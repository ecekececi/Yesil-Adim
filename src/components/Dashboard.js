// ─────────────────────────────────────────────────────────────
//  src/screens/Dashboard.js
//  ▸ DÜZELTİLDİ: user/profile null guard eklendi
// ─────────────────────────────────────────────────────────────

import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal, Pressable, SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import PedometerCard from '../components/PedometerCard';
import { useAuth } from '../hooks/useAuth';
import { useLocationTracking } from '../utils/LocationService';
import {
  BADGE_DEFINITIONS,
  GOALS,
  MODE_CONFIG,
  formatDistance,
  useCarbon,
} from '../utils/Tracker';

const C = {
  bg: '#F0F4F8', white: '#FFFFFF', primary: '#2979FF',
  green: '#00C853', red: '#F44336', orange: '#FF9800',
  blue: '#2196F3', textDark: '#1A237E', textGray: '#546E7A',
  textLight: '#90A4AE', border: '#E0E7EF',
};

// ── Küçük bileşenler ──────────────────────────────────────────
function StatCard({ label, value, unit, color = C.textDark }) {
  return (
    <View style={s.statCard}>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      {unit && <Text style={s.statUnit}>{unit}</Text>}
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function ModeButton({ modeKey, selectedMode, onSelect }) {
  const cfg    = MODE_CONFIG[modeKey];
  const active = selectedMode === modeKey;
  return (
    <TouchableOpacity
      style={[s.modeBtn, active && { backgroundColor: cfg.color + '20', borderColor: cfg.color }]}
      onPress={() => onSelect(modeKey)}
      activeOpacity={0.75}
    >
      <Text style={s.modeEmoji}>{cfg.emoji}</Text>
      <Text style={[s.modeBtnLabel, active && { color: cfg.color }]}>{cfg.label}</Text>
    </TouchableOpacity>
  );
}

function ProgressBar({ progress, color = C.primary }) {
  return (
    <View style={s.progressTrack}>
      <View style={[
        s.progressFill,
        { width: `${Math.min(100, progress * 100)}%`, backgroundColor: color },
      ]} />
    </View>
  );
}

function BadgePopup({ badge, onClose }) {
  if (!badge) return null;
  return (
    <Modal transparent animationType="fade" visible={!!badge}>
      <View style={s.modalOverlay}>
        <View style={[s.modalCard, { borderTopWidth: 4, borderTopColor: badge.color }]}>
          <Text style={s.modalEmoji}>{badge.title.split(' ')[0]}</Text>
          <Text style={s.modalTitle}>{badge.title}</Text>
          <Text style={s.modalMessage}>{badge.description}</Text>
          <Pressable style={[s.modalBtn, { backgroundColor: badge.color }]} onPress={onClose}>
            <Text style={s.modalBtnText}>Harika! 🎉</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ── Ana Ekran ─────────────────────────────────────────────────
export default function Dashboard() {
  // ▸ DÜZELTİLDİ: user null olabilir, güvenli eriş
  const { user, profile, logout, refreshProfile } = useAuth();

  const [selectedMode,    setSelectedMode]    = useState('walking');
  const [pedometerDistKm, setPedometerDistKm] = useState(0);

  const {
    isTracking, totalDistanceKm: gpsDistKm,
    currentSpeedKmh, startTracking, stopTracking, resetTracking,
  } = useLocationTracking();

  const effectiveDistKm =
    selectedMode === 'walking' && pedometerDistKm > 0 ? pedometerDistKm : gpsDistKm;

  // ▸ DÜZELTİLDİ: user?.uid — user null ise undefined geçer, crash olmaz
  const {
    blockedEmissionG, carEmissionG, savingPercent,
    todayCO2Saved, weeklyCO2Saved, totalScore,
    earnedBadges, newBadgePopup, clearBadgePopup,
    commitSession, isSaving,
  } = useCarbon(effectiveDistKm, selectedMode, user?.uid);

  const dailyProgress  = Math.min(1, todayCO2Saved  / GOALS.dailyCarbonSavedG);
  const weeklyProgress = Math.min(1, weeklyCO2Saved / GOALS.weeklyCarbonSavedG);

  const handleToggle = async () => {
    if (isTracking) {
      stopTracking();
      await commitSession(effectiveDistKm, selectedMode, Math.round(effectiveDistKm * 1312));
      await refreshProfile();
      setPedometerDistKm(0);
    } else {
      await startTracking();
    }
  };

  const handleStepUpdate = useCallback(({ distanceKm }) => {
    setPedometerDistKm(distanceKm);
  }, []);

  // ▸ DÜZELTİLDİ: profile null ise güvenli fallback
  const displayName  = profile?.displayName ?? user?.displayName ?? 'Gezgin';
  const firstName    = displayName.split(' ')[0];
  const scoreDisplay = (totalScore ?? 0).toLocaleString('tr-TR');

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      {/* ── Üst bar ──────────────────────────────────── */}
      <View style={s.topBar}>
        <View>
          <Text style={s.greeting}>Merhaba, {firstName} 👋</Text>
          <Text style={s.totalScore}>Toplam: {scoreDisplay} puan</Text>
        </View>
        <TouchableOpacity onPress={logout} style={s.logoutBtn}>
          <Text style={s.logoutText}>Çıkış</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content}>

        {/* ── Üst stat kartı ─────────────────────────── */}
        <View style={s.topCard}>
          <StatCard
            label="Adım"
            value={Math.round(effectiveDistKm * 1312).toLocaleString('tr-TR')}
            color={C.blue}
          />
          <View style={s.divider} />
          <StatCard
            label="Engellenen Karbon"
            value={blockedEmissionG}
            unit="g CO₂"
            color={C.green}
          />
          <View style={s.divider} />
          <StatCard
            label="Mesafe"
            value={formatDistance(effectiveDistKm)}
            color={C.green}
          />
        </View>

        {/* ── Pedometre ──────────────────────────────── */}
        <PedometerCard
          isWalking={isTracking && selectedMode === 'walking'}
          userWeightKg={70}
          dailyGoal={GOALS.dailySteps}
          onStepUpdate={handleStepUpdate}
        />

        {/* ── Günlük hedef ───────────────────────────── */}
        <View style={s.sectionCard}>
          <View style={s.goalHeader}>
            <Text style={s.sectionLabel}>GÜNLÜK HEDEF</Text>
            <Text style={[s.goalPct, dailyProgress >= 1 && { color: C.green }]}>
              {Math.round(todayCO2Saved)}g / {GOALS.dailyCarbonSavedG}g
              {dailyProgress >= 1 ? ' ✓' : ''}
            </Text>
          </View>
          <ProgressBar progress={dailyProgress} color={C.green} />
          {dailyProgress >= 1 && (
            <Text style={s.goalReached}>🌿 Günlük hedef tamamlandı!</Text>
          )}
        </View>

        {/* ── Haftalık hedef ─────────────────────────── */}
        <View style={s.sectionCard}>
          <View style={s.goalHeader}>
            <Text style={s.sectionLabel}>HAFTALIK HEDEF</Text>
            <Text style={[s.goalPct, weeklyProgress >= 1 && { color: C.orange }]}>
              {Math.round(weeklyCO2Saved)}g / {GOALS.weeklyCarbonSavedG}g
              {weeklyProgress >= 1 ? ' ✓' : ''}
            </Text>
          </View>
          <ProgressBar progress={weeklyProgress} color={C.orange} />
          {weeklyProgress >= 1 && (
            <Text style={[s.goalReached, { color: C.orange }]}>⚡ Haftalık hedef tamamlandı!</Text>
          )}
        </View>

        {/* ── Karbon analizi ──────────────────────────── */}
        <View style={s.carbonCard}>
          <Text style={s.cardTitle}>🌿 Karbon Analizi</Text>
          <View style={s.carbonRow}>
            <View>
              <Text style={s.carbonBig}>{blockedEmissionG}g</Text>
              <Text style={s.carbonSub}>Engellenen Salınım</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[s.carbonBig, { color: C.red }]}>{carEmissionG}g</Text>
              <Text style={s.carbonSub}>Olası Otomobil Salınımı</Text>
            </View>
          </View>
          <View style={s.savingBadge}>
            <Text style={s.savingText}>%{savingPercent} Tasarruf</Text>
          </View>
          <View style={s.table}>
            {[{ mode: 'walking', rate: 0 }, { mode: 'bus', rate: 40 }, { mode: 'car', rate: 150 }]
              .map(({ mode, rate }) => {
                const em  = Math.round(effectiveDistKm * rate);
                const pct = Math.round(((150 - rate) / 150) * 100);
                const cfg = MODE_CONFIG[mode];
                return (
                  <View key={mode} style={s.tableRow}>
                    <Text style={s.tableMode}>{cfg.emoji} {cfg.label}</Text>
                    <Text style={[s.tableEm, { color: cfg.color }]}>{em}g</Text>
                    <Text style={s.tablePct}>%{pct} Tasarruf</Text>
                  </View>
                );
              })}
          </View>
        </View>

        {/* ── Mod seçimi ──────────────────────────────── */}
        <Text style={[s.sectionLabel, { marginBottom: 8 }]}>AKTİVİTE MODU SEÇİN</Text>
        <View style={s.modeGrid}>
          {(['walking', 'cycling', 'bus', 'car'])?.map((m) => (
            <ModeButton key={m} modeKey={m} selectedMode={selectedMode} onSelect={setSelectedMode} />
          ))}
        </View>

        {isTracking && (
          <View style={s.speedRow}>
            <Text style={s.speedText}>
              📍 GPS: {currentSpeedKmh.toFixed(1)} km/s
              {selectedMode === 'walking' ? '  ·  Mesafe: Pedometre' : '  ·  Mesafe: GPS'}
            </Text>
          </View>
        )}

        {/* ── Rozetler ────────────────────────────────── */}
<Text style={[s.sectionLabel, { marginTop: 20, marginBottom: 8 }]}>ROZETLER</Text>
<View style={s.badgeGrid}>
  {/* BADGE_DEFINITIONS?.map diyerek listenin boş gelme ihtimaline karşı önlem alıyoruz */}
  {BADGE_DEFINITIONS?.map((def) => {
    // earnedBadges?.includes diyerek 'undefined' hatasını engelliyoruz
    const earned = earnedBadges?.includes(def.id);
    
    return (
      <View
        key={def.id}
        style={[
          s.badgePill,
          earned
            ? { borderColor: def.color, backgroundColor: def.color + '18' }
            : { borderColor: '#ccc', opacity: 0.4 },
        ]}
      >
        <Text style={{ color: earned ? def.color : '#999' }}>
          {def.emoji} {def.label}
        </Text>
      </View>
    );
  })}
</View>


        

        {/* ── Başlat / Durdur ─────────────────────────── */}
        <TouchableOpacity
          style={[s.startBtn, isTracking && { backgroundColor: C.red }]}
          onPress={handleToggle}
          disabled={isSaving}
          activeOpacity={0.85}
        >
          {isSaving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.startBtnText}>
                {isTracking ? '⏹ AKTİVİTEYİ DURDUR' : '▶ AKTİVİTEYİ BAŞLAT'}
              </Text>
          }
        </TouchableOpacity>

        {!isTracking && effectiveDistKm > 0 && (
          <TouchableOpacity
            style={s.resetBtn}
            onPress={() => { resetTracking(); setPedometerDistKm(0); }}
          >
            <Text style={s.resetBtnText}>Sıfırla</Text>
          </TouchableOpacity>
        )}

      </ScrollView>

      <BadgePopup badge={newBadgePopup} onClose={clearBadgePopup} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: C.bg },
  scroll:  { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },

  topBar:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border },
  greeting:   { fontSize: 15, fontWeight: '700', color: C.textDark },
  totalScore: { fontSize: 12, color: C.textGray, marginTop: 2 },
  logoutBtn:  { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: C.border },
  logoutText: { fontSize: 12, color: C.textGray },

  topCard:   { backgroundColor: C.white, borderRadius: 16, padding: 20, flexDirection: 'row', marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  statCard:  { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700' },
  statUnit:  { fontSize: 11, color: C.textLight, marginTop: 1 },
  statLabel: { fontSize: 10, color: C.textLight, marginTop: 4, textAlign: 'center' },
  divider:   { width: 1, backgroundColor: C.border, marginHorizontal: 4 },

  sectionCard:  { backgroundColor: C.white, borderRadius: 14, padding: 14, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  sectionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: C.textLight, marginBottom: 6 },
  goalHeader:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  goalPct:      { fontSize: 12, fontWeight: '600', color: C.textGray },
  goalReached:  { fontSize: 12, color: C.green, fontWeight: '700', marginTop: 6 },
  progressTrack:{ height: 8, backgroundColor: C.bg, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 99 },

  carbonCard:  { backgroundColor: C.white, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  cardTitle:   { fontSize: 14, fontWeight: '700', color: C.textDark, marginBottom: 12 },
  carbonRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  carbonBig:   { fontSize: 22, fontWeight: '700', color: C.green },
  carbonSub:   { fontSize: 11, color: C.textLight, marginTop: 2 },
  savingBadge: { backgroundColor: '#E8F5E9', borderRadius: 20, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, marginBottom: 12 },
  savingText:  { fontSize: 13, fontWeight: '700', color: C.green },
  table:       { borderTopWidth: 1, borderColor: C.border, paddingTop: 8 },
  tableRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  tableMode:   { flex: 1, fontSize: 13, color: C.textGray },
  tableEm:     { fontSize: 13, fontWeight: '700', width: 60, textAlign: 'right' },
  tablePct:    { fontSize: 12, color: C.textLight, width: 90, textAlign: 'right' },

  modeGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  modeBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.white },
  modeEmoji:    { fontSize: 16 },
  modeBtnLabel: { fontSize: 13, fontWeight: '600', color: C.textGray },

  speedRow: { backgroundColor: '#E3F2FD', borderRadius: 10, padding: 10, marginBottom: 8 },
  speedText: { fontSize: 12, color: '#1565C0', fontWeight: '600' },

  badgeGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 20 },
  badgePill:     { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  badgePillText: { fontSize: 12, fontWeight: '600', color: C.textGray },

  startBtn:     { backgroundColor: C.primary, borderRadius: 28, paddingVertical: 16, alignItems: 'center', marginBottom: 10, shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  startBtnText: { color: '#fff', fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  resetBtn:     { alignItems: 'center', paddingVertical: 8 },
  resetBtnText: { color: C.textLight, fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 32 },
  modalCard:    { backgroundColor: C.white, borderRadius: 20, padding: 28, alignItems: 'center', width: '100%' },
  modalEmoji:   { fontSize: 48, marginBottom: 8 },
  modalTitle:   { fontSize: 20, fontWeight: '800', color: C.textDark, marginBottom: 8 },
  modalMessage: { fontSize: 14, color: C.textGray, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  modalBtn:     { borderRadius: 24, paddingHorizontal: 32, paddingVertical: 12 },
  modalBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});