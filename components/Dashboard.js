// components/Dashboard.js
// Ana ekran bileşeni — utils/LocationService + utils/Tracker ile çalışır
// route-planner.tsx sayfasına router.push ile yönlendirme yapar

import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useLocationTracking } from "../../utils/LocationService";
import { puanEkle } from "../utils/database"; // YENİ: Firestore yardımcısı
import { auth } from "../utils/firebase"; // YENİ: Firebase auth
import {
  GOALS,
  MODE_CONFIG,
  formatDistance,
  useCarbon,
} from "../utils/Tracker";

// ── Renk Paleti ──────────────────────────────────────────────
const C = {
  bg:        "#F0F4F8",
  white:     "#FFFFFF",
  primary:   "#2979FF",
  green:     "#00C853",
  greenLight:"#E8F5E9",
  red:       "#F44336",
  orange:    "#FF9800",
  blue:      "#2196F3",
  textDark:  "#1A237E",
  textGray:  "#546E7A",
  textLight: "#90A4AE",
  border:    "#E0E7EF",
};

// ── Küçük yardımcı bileşenler ────────────────────────────────

function StatCard({ label, value, unit, color = C.textDark }) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      {unit && <Text style={styles.statUnit}>{unit}</Text>}
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ModeButton({ modeKey, selectedMode, onSelect }) {
  const cfg    = MODE_CONFIG[modeKey];
  const active = selectedMode === modeKey;
  return (
    <TouchableOpacity
      style={[styles.modeBtn, active && { backgroundColor: cfg.color + "20", borderColor: cfg.color }]}
      onPress={() => onSelect(modeKey)}
      activeOpacity={0.75}
    >
      <Text style={styles.modeEmoji}>{cfg.emoji}</Text>
      <Text style={[styles.modeBtnLabel, active && { color: cfg.color }]}>{cfg.label}</Text>
    </TouchableOpacity>
  );
}

function ProgressBar({ progress, color = C.primary }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.min(100, progress * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

function BadgeModal({ visible, title, message, onClose }) {
  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <Pressable style={styles.modalBtn} onPress={onClose}>
            <Text style={styles.modalBtnText}>Harika! 🎉</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ── Ana Bileşen ───────────────────────────────────────────────
export default function Dashboard() {
  const router = useRouter();

  const [selectedMode,  setSelectedMode]  = useState("walking");
  const [heroDismissed, setHeroDismissed] = useState(false);
  const [treeDismissed, setTreeDismissed] = useState(false);

  // ── YENİ: Kullanıcı oturum kontrolü ─────────────────────────
  // Giriş yapılmamışsa LoginScreen'e yönlendir
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/LoginScreen");
      }
    });
    return unsubscribe; // Cleanup: bileşen unmount olduğunda dinleyiciyi kaldır
  }, []);

  // GPS takibi — utils/LocationService.js
  const {
    isTracking,
    totalDistanceKm,
    currentSpeedKmh,
    startTracking,
    stopTracking,
    resetTracking,
  } = useLocationTracking();

  // Karbon hesaplama — utils/Tracker.js
  const {
    blockedEmissionG,
    carEmissionG,
    currentEmissionG,
    savingPercent,
    todayPoints,
    weeklyPoints,
    showHeroBadge,
    showTreeBadge,
    commitSession,
  } = useCarbon(totalDistanceKm, selectedMode);

  const dailyGoalProgress  = Math.min(1, blockedEmissionG / GOALS.dailyCarbonSavedG);
  const weeklyGoalProgress = Math.min(1, weeklyPoints / GOALS.weeklyPointsForTree);

  // ── YENİ: Fidan rozeti gösterildiğinde Firebase'e işaretle ──
  // Her uygulama açılışında tekrar çıkmaması için treeDismissed ile senkronize edilir
  useEffect(() => {
    if (showTreeBadge && !treeDismissed) {
      // Rozet görüldüğünde tetiklenir; puanEkle'nin içinde
      // fidanDikildi bayrağını set edebilir ya da ayrı bir fonksiyon çağırabilirsin.
      // Örnek: setFidanDikildi() — database.js içinde tanımlanmalı
    }
  }, [showTreeBadge, treeDismissed]);

  // ── YENİ: handleToggle — Firebase entegrasyonlu ──────────────
  const handleToggle = async () => {
    if (isTracking) {
      stopTracking();
      await commitSession(); // Yerel hesaplamayı bitir

      // Firebase'e veri gönder: yalnızca anlamlı bir oturum ise kaydet
      if (blockedEmissionG > 0) {
        await puanEkle(todayPoints, blockedEmissionG);
        // puanEkle: database.js içinde tanımlı
        // todayPoints  → Firestore'da "puan" alanına yazılır (LeaderboardScreen uyumlu)
        // blockedEmissionG → Firestore'da "karbon" alanına yazılır
      }
    } else {
      setHeroDismissed(false);
      setTreeDismissed(false);
      await startTracking();
    }
  };

  const modeCfg = MODE_CONFIG[selectedMode];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

        {/* ── Başlık ─────────────────────────────────────── */}
        <Text style={styles.screenTitle}>GÜNLÜK ÖZET</Text>

        {/* ── Üst İstatistik Kartı ───────────────────────── */}
        <View style={styles.topCard}>
          <StatCard
            label="Adım"
            value={Math.round(totalDistanceKm * 1333).toLocaleString("tr-TR")}
            color={C.blue}
          />
          <View style={styles.divider} />
          <StatCard label="Engellenen Karbon" value={blockedEmissionG} unit="g CO₂" color={C.green} />
          <View style={styles.divider} />
          <StatCard label="Mesafe" value={formatDistance(totalDistanceKm)} color={C.green} />
        </View>

        {/* ── Karbon Karşılaştırma Kartı ─────────────────── */}
        <View style={styles.carbonCard}>
          <Text style={styles.cardTitle}>🌿 Karbon Analizi</Text>
          <View style={styles.carbonRow}>
            <View style={styles.carbonItem}>
              <Text style={styles.carbonBig}>{blockedEmissionG}g</Text>
              <Text style={styles.carbonSub}>Engellenen Salınım</Text>
            </View>
            <View style={[styles.carbonItem, { alignItems: "flex-end" }]}>
              <Text style={[styles.carbonBig, { color: C.red }]}>{carEmissionG}g</Text>
              <Text style={styles.carbonSub}>Olası Otomobil Salınımı</Text>
            </View>
          </View>

          {currentEmissionG > 0 && (
            <Text style={styles.currentEmission}>
              Mevcut ({modeCfg.label}) salınımı: {currentEmissionG}g CO₂
            </Text>
          )}

          <View style={styles.savingBadge}>
            <Text style={styles.savingText}>%{savingPercent} Tasarruf</Text>
          </View>

          {/* Karbon kıyaslama tablosu */}
          <View style={styles.table}>
            {[
              { mode: "walking", dist: totalDistanceKm },
              { mode: "bus",     dist: totalDistanceKm },
              { mode: "car",     dist: totalDistanceKm },
            ].map((row) => {
              const em  = Math.round((row.dist || 1) * ({ walking: 0, bus: 40, car: 150 }[row.mode]));
              const pct = row.mode === "car" ? 0 : Math.round(((150 - { walking: 0, bus: 40 }[row.mode]) / 150) * 100);
              const cfg = MODE_CONFIG[row.mode];
              return (
                <View key={row.mode} style={styles.tableRow}>
                  <Text style={styles.tableMode}>{cfg.emoji} {cfg.label}</Text>
                  <Text style={[styles.tableEm, { color: cfg.color }]}>{em}g</Text>
                  <Text style={styles.tablePct}>%{pct} Tasarruf</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* ── Günlük Hedef ───────────────────────────────── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>
            HEDEF İLERLEMESİ (%{Math.round(dailyGoalProgress * 100)})
          </Text>
          <ProgressBar progress={dailyGoalProgress} color={C.green} />
          <Text style={styles.goalHint}>Günlük hedef: {GOALS.dailyCarbonSavedG}g CO₂ tasarrufu</Text>
        </View>

        {/* ── Haftalık İlerleme ───────────────────────────── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>
            HAFTALIK PUAN — {weeklyPoints} / {GOALS.weeklyPointsForTree}
          </Text>
          <ProgressBar progress={weeklyGoalProgress} color={C.orange} />
          <Text style={styles.goalHint}>
            🌳 Fidan hedefine {Math.max(0, GOALS.weeklyPointsForTree - weeklyPoints)} puan kaldı
          </Text>
        </View>

        {/* ── Ulaşım Modu Seçimi ──────────────────────────── */}
        <Text style={[styles.sectionLabel, { marginBottom: 8 }]}>AKTİVİTE MODU SEÇİN</Text>
        <View style={styles.modeGrid}>
          {(["walking", "cycling", "bus", "car"]).map((m) => (
            <ModeButton key={m} modeKey={m} selectedMode={selectedMode} onSelect={setSelectedMode} />
          ))}
        </View>

        {/* GPS hız göstergesi */}
        {isTracking && (
          <View style={styles.speedRow}>
            <Text style={styles.speedText}>
              📍 Anlık hız: {(currentSpeedKmh ?? 0).toFixed(1)} km/s
            </Text>
          </View>
        )}

        {/* ── Aksiyon Butonları ───────────────────────────── */}
        <View style={styles.actionButtonsRow}>
          {/* Başlat / Durdur */}
          <TouchableOpacity
            style={[styles.actionBtn, isTracking ? { backgroundColor: C.red } : { backgroundColor: C.primary }]}
            onPress={handleToggle}
            activeOpacity={0.85}
          >
            <Text style={styles.actionBtnText}>
              {isTracking ? "⏹ DURDUR" : "▶ BAŞLAT"}
            </Text>
          </TouchableOpacity>

          {/* Rota Planlayıcı → app/route-planner.tsx */}
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: C.green }]}
            onPress={() => router.push("/route-planner")}
            activeOpacity={0.85}
          >
            <Text style={styles.actionBtnText}>📍 YENİ ROTA</Text>
          </TouchableOpacity>
        </View>

        {/* Sıfırla */}
        {!isTracking && totalDistanceKm > 0 && (
          <TouchableOpacity style={styles.resetBtn} onPress={resetTracking}>
            <Text style={styles.resetBtnText}>Sıfırla</Text>
          </TouchableOpacity>
        )}

      </ScrollView>

      {/* ── Rozet Modalleri ─────────────────────────────── */}
      <BadgeModal
        visible={showHeroBadge && !heroDismissed}
        title="🌿 Yeşil Kahraman!"
        message={`Bugün ${blockedEmissionG}g CO₂ tasarrufu yaparak günlük hedefini geçtin!`}
        onClose={() => setHeroDismissed(true)}
      />
      {/* YENİ: Fidan rozeti kapatıldığında treeDismissed=true yapılır,
          böylece aynı oturumda tekrar çıkmaz. Kalıcı susturma için
          database.js içinde setFidanDikildi() çağırmanı öneririm. */}
      <BadgeModal
        visible={showTreeBadge && !treeDismissed}
        title="🌳 Tebrikler!"
        message="Bu haftaki performansınızla adınıza bir fidan dikildi!"
        onClose={() => setTreeDismissed(true)}
      />
    </SafeAreaView>
  );
}

// ── Stiller ──────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: "#F0F4F8" },
  container:{ flex: 1 },
  content: { padding: 16, paddingBottom: 40 },

  screenTitle: { fontSize: 12, fontWeight: "700", letterSpacing: 2, color: "#90A4AE", marginBottom: 12 },

  topCard:   { backgroundColor: "#fff", borderRadius: 16, padding: 20, flexDirection: "row", marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  statCard:  { flex: 1, alignItems: "center" },
  statValue: { fontSize: 26, fontWeight: "700" },
  statUnit:  { fontSize: 12, color: "#78909C", marginTop: 1 },
  statLabel: { fontSize: 11, color: "#90A4AE", marginTop: 4, textAlign: "center" },
  divider:   { width: 1, backgroundColor: "#E0E7EF", marginHorizontal: 4 },

  carbonCard:      { backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  cardTitle:       { fontSize: 14, fontWeight: "700", color: "#1A237E", marginBottom: 12 },
  carbonRow:       { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  carbonItem:      { flex: 1 },
  carbonBig:       { fontSize: 22, fontWeight: "700", color: "#00C853" },
  carbonSub:       { fontSize: 11, color: "#90A4AE", marginTop: 2 },
  currentEmission: { fontSize: 12, color: "#78909C", marginBottom: 8 },
  savingBadge:     { backgroundColor: "#E8F5E9", borderRadius: 20, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, marginBottom: 12 },
  savingText:      { fontSize: 13, fontWeight: "700", color: "#00C853" },
  table:           { borderTopWidth: 1, borderColor: "#E0E7EF", paddingTop: 8 },
  tableRow:        { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  tableMode:       { flex: 1, fontSize: 13, color: "#37474F" },
  tableEm:         { fontSize: 13, fontWeight: "700", width: 60, textAlign: "right" },
  tablePct:        { fontSize: 12, color: "#90A4AE", width: 90, textAlign: "right" },

  sectionCard:  { backgroundColor: "#fff", borderRadius: 14, padding: 14, marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  sectionLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1.5, color: "#90A4AE", marginBottom: 8 },
  goalHint:     { fontSize: 11, color: "#90A4AE", marginTop: 6 },
  progressTrack:{ height: 8, backgroundColor: "#E0E7EF", borderRadius: 99, overflow: "hidden" },
  progressFill: { height: 8, borderRadius: 99 },

  modeGrid:     { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  modeBtn:      { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, borderColor: "#CBD5E1", backgroundColor: "#fff" },
  modeEmoji:    { fontSize: 16 },
  modeBtnLabel: { fontSize: 13, fontWeight: "600", color: "#546E7A" },

  speedRow: { backgroundColor: "#E3F2FD", borderRadius: 10, padding: 10, marginBottom: 8 },
  speedText: { fontSize: 13, color: "#1565C0", fontWeight: "600" },

  actionButtonsRow: { flexDirection: "row", justifyContent: "space-between", gap: 12, marginTop: 20, marginBottom: 10 },
  actionBtn:        { flex: 1, borderRadius: 16, paddingVertical: 16, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 6, elevation: 3 },
  actionBtnText:    { color: "#fff", fontSize: 14, fontWeight: "700", letterSpacing: 0.5 },

  resetBtn:     { alignItems: "center", paddingVertical: 8 },
  resetBtnText: { color: "#90A4AE", fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 32 },
  modalCard:    { backgroundColor: "#fff", borderRadius: 20, padding: 28, alignItems: "center", width: "100%" },
  modalTitle:   { fontSize: 22, fontWeight: "700", color: "#1A237E", marginBottom: 12 },
  modalMessage: { fontSize: 15, color: "#546E7A", textAlign: "center", lineHeight: 22, marginBottom: 24 },
  modalBtn:     { backgroundColor: "#00C853", borderRadius: 24, paddingHorizontal: 32, paddingVertical: 12 },
  modalBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});