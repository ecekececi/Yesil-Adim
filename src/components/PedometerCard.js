// ─────────────────────────────────────────────────────────────
//  PedometerCard.js
//  Pedometre verisini gösteren UI kartı
//  Projeye ekle: components/PedometerCard.js
//
//  Kullanım (Dashboard.js içinde):
//    import PedometerCard from './PedometerCard';
//    <PedometerCard isWalking={currentMode === 'walking'} />
// ─────────────────────────────────────────────────────────────

import { useEffect } from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { usePedometer } from '../utils/usePedometer';

// ── Renk sabitleri (Dashboard ile uyumlu) ────────────────────
const C = {
  bg:          '#FFFFFF',
  surface:     '#F0F4F8',
  border:      '#E0E7EF',
  primary:     '#2979FF',
  green:       '#00C853',
  orange:      '#FF9800',
  red:         '#F44336',
  textDark:    '#1A237E',
  textGray:    '#546E7A',
  textLight:   '#90A4AE',
};

// ── Küçük dairesel gösterge ──────────────────────────────────
function CircleGauge({ value, max, color, label, sublabel }) {
  const pct = Math.min(1, value / max);
  const radius = 36;
  const circ   = 2 * Math.PI * radius;
  const dash   = circ * pct;
  const gap    = circ - dash;

  return (
    <View style={styles.gaugeWrap}>
      <svg
        width={90}
        height={90}
        viewBox="0 0 90 90"
        style={{ transform: [{ rotate: '-90deg' }] }}
      >
        {/* Arka plan halkası */}
        <circle
          cx="45" cy="45" r={radius}
          fill="none"
          stroke={C.border}
          strokeWidth="6"
        />
        {/* Dolgu halkası */}
        <circle
          cx="45" cy="45" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={`${dash} ${gap}`}
          strokeLinecap="round"
        />
      </svg>
      <View style={StyleSheet.absoluteFillObject} >
        <View style={styles.gaugeCenter}>
          <Text style={[styles.gaugeValue, { color }]}>{label}</Text>
          <Text style={styles.gaugeSub}>{sublabel}</Text>
        </View>
      </View>
    </View>
  );
}

// ── Aktivite seviyesi bant göstergesi ────────────────────────
function ActivityBand({ level }) {
  return (
    <View style={[styles.activityBand, { borderColor: level.color + '40', backgroundColor: level.color + '15' }]}>
      <Text style={styles.activityEmoji}>{level.emoji}</Text>
      <Text style={[styles.activityLabel, { color: level.color }]}>{level.label}</Text>
    </View>
  );
}

// ── Ana Bileşen ──────────────────────────────────────────────
/**
 * @param {boolean} isWalking    - GPS/ivmeölçer yürüyüş tespit etti mi?
 * @param {number}  userWeightKg - Kalori kişiselleştirme
 * @param {number}  dailyGoal    - Günlük adım hedefi (default 8000)
 * @param {function} onStepUpdate - Her adım güncellemesinde çağrılır {steps, distanceKm}
 */
export default function PedometerCard({
  isWalking      = false,
  userWeightKg   = 70,
  dailyGoal      = 8000,
  onStepUpdate   = null,
}) {
  const {
    isAvailable,
    isActive,
    stepCount,
    totalStepsToday,
    distanceMeters,
    distanceKm,
    calories,
    cadence,
    speedKmh,
    activityLevel,
    startCounting,
    stopCounting,
    resetCounting,
  } = usePedometer({ userWeightKg });

  // ── Yürüyüş moduna göre otomatik başlat/durdur ─────────────
  useEffect(() => {
    if (isWalking && !isActive && isAvailable) {
      startCounting();
    } else if (!isWalking && isActive) {
      stopCounting();
    }
  }, [isWalking, isAvailable]);

  // ── Dışarıya adım verisi aktar ──────────────────────────────
  useEffect(() => {
    if (onStepUpdate && stepCount > 0) {
      onStepUpdate({ steps: stepCount, distanceKm });
    }
  }, [stepCount]);

  // ── Cihaz desteklemiyor ─────────────────────────────────────
  if (!isAvailable) {
    return (
      <View style={styles.unavailableCard}>
        <Text style={styles.unavailableIcon}>📵</Text>
        <Text style={styles.unavailableTitle}>Pedometre Desteklenmiyor</Text>
        <Text style={styles.unavailableDesc}>
          Bu cihazda adım sensörü bulunamadı.{'\n'}
          Mesafe GPS üzerinden hesaplanmaya devam eder.
        </Text>
      </View>
    );
  }

  const dailyProgress = Math.min(1, totalStepsToday / dailyGoal);
  const goalReached   = totalStepsToday >= dailyGoal;

  return (
    <View style={styles.card}>

      {/* ── Başlık ─────────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.cardTitle}>👣 Adım Sayacı</Text>
          <Text style={styles.cardSubtitle}>
            {isActive ? '● Sayılıyor' : '○ Bekliyor'}
          </Text>
        </View>
        <ActivityBand level={activityLevel} />
      </View>

      {/* ── Ana metrikler ─────────────────────────────────── */}
      <View style={styles.metricsRow}>

        {/* Adım sayısı — büyük */}
        <View style={styles.bigMetric}>
          <Text style={styles.bigValue}>{stepCount.toLocaleString('tr-TR')}</Text>
          <Text style={styles.bigLabel}>Adım (oturum)</Text>
        </View>

        <View style={styles.divider} />

        {/* Küçük metrikler */}
        <View style={styles.smallMetrics}>
          <View style={styles.smallRow}>
            <Text style={styles.smallValue}>{distanceMeters >= 1000
              ? `${distanceKm.toFixed(2)} km`
              : `${Math.round(distanceMeters)} m`}
            </Text>
            <Text style={styles.smallLabel}>Mesafe</Text>
          </View>
          <View style={styles.smallRow}>
            <Text style={[styles.smallValue, { color: C.orange }]}>{calories}</Text>
            <Text style={styles.smallLabel}>kcal</Text>
          </View>
          <View style={styles.smallRow}>
            <Text style={[styles.smallValue, { color: C.primary }]}>{cadence}</Text>
            <Text style={styles.smallLabel}>adım/dak</Text>
          </View>
          <View style={styles.smallRow}>
            <Text style={[styles.smallValue, { color: C.green }]}>{speedKmh.toFixed(1)}</Text>
            <Text style={styles.smallLabel}>km/s</Text>
          </View>
        </View>
      </View>

      {/* ── Günlük hedef çubuğu ────────────────────────────── */}
      <View style={styles.dailySection}>
        <View style={styles.dailyHeader}>
          <Text style={styles.sectionLabel}>GÜNLÜK HEDEF</Text>
          <Text style={[styles.dailyPct, goalReached && { color: C.green }]}>
            {totalStepsToday.toLocaleString('tr-TR')} / {dailyGoal.toLocaleString('tr-TR')}
            {goalReached ? ' ✓' : ''}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[
            styles.progressFill,
            { width: `${dailyProgress * 100}%`, backgroundColor: goalReached ? C.green : C.primary }
          ]} />
        </View>
        {goalReached && (
          <Text style={styles.goalBadge}>🎉 Günlük hedef tamamlandı!</Text>
        )}
      </View>

      {/* ── Kadans ızgarası ─────────────────────────────────── */}
      {isActive && (
        <View style={styles.cadenceGrid}>
          {[
            { label: 'Yavaş',  min: 0,   max: 80,  active: cadence < 80 },
            { label: 'Normal', min: 80,  max: 100, active: cadence >= 80  && cadence < 100 },
            { label: 'Hızlı',  min: 100, max: 120, active: cadence >= 100 && cadence < 120 },
            { label: 'Koşu',   min: 120, max: 999, active: cadence >= 120 },
          ].map((zone) => (
            <View
              key={zone.label}
              style={[styles.cadenceZone, zone.active && styles.cadenceZoneActive]}
            >
              <Text style={[styles.cadenceZoneLabel, zone.active && { color: C.primary }]}>
                {zone.label}
              </Text>
              <Text style={styles.cadenceZoneRange}>{zone.min}–{zone.max === 999 ? '∞' : zone.max}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── Manuel kontrol butonları ────────────────────────── */}
      {!isWalking && (
        <View style={styles.controlRow}>
          {!isActive ? (
            <TouchableOpacity style={styles.btnStart} onPress={startCounting} activeOpacity={0.8}>
              <Text style={styles.btnText}>▶ Başlat</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.btnStop} onPress={stopCounting} activeOpacity={0.8}>
              <Text style={styles.btnText}>⏸ Durdur</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.btnReset} onPress={resetCounting} activeOpacity={0.8}>
            <Text style={styles.btnResetText}>Sıfırla</Text>
          </TouchableOpacity>
        </View>
      )}

    </View>
  );
}

// ── Stiller ──────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    backgroundColor: C.bg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },

  // Başlık
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardTitle:    { fontSize: 15, fontWeight: '700', color: C.textDark },
  cardSubtitle: { fontSize: 12, color: C.textLight, marginTop: 2 },

  // Aktivite bandı
  activityBand: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1,
  },
  activityEmoji: { fontSize: 14 },
  activityLabel: { fontSize: 12, fontWeight: '600' },

  // Metrikler
  metricsRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  bigMetric:     { flex: 1.2, alignItems: 'center' },
  bigValue:      { fontSize: 42, fontWeight: '800', color: C.textDark, lineHeight: 50 },
  bigLabel:      { fontSize: 11, color: C.textLight, marginTop: 2 },
  divider:       { width: 1, height: 60, backgroundColor: C.border, marginHorizontal: 12 },

  smallMetrics:  { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  smallRow:      { width: '45%', alignItems: 'flex-start' },
  smallValue:    { fontSize: 18, fontWeight: '700', color: C.textDark },
  smallLabel:    { fontSize: 10, color: C.textLight, marginTop: 1 },

  // Günlük hedef
  dailySection:  { marginBottom: 12 },
  dailyHeader:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sectionLabel:  { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: C.textLight },
  dailyPct:      { fontSize: 12, fontWeight: '600', color: C.textGray },
  progressTrack: { height: 8, backgroundColor: C.surface, borderRadius: 99, overflow: 'hidden' },
  progressFill:  { height: 8, borderRadius: 99 },
  goalBadge:     { fontSize: 12, color: C.green, fontWeight: '600', marginTop: 6 },

  // Kadans ızgarası
  cadenceGrid:      { flexDirection: 'row', gap: 6, marginBottom: 12 },
  cadenceZone:      {
    flex: 1, alignItems: 'center', paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface,
  },
  cadenceZoneActive: { borderColor: C.primary + '60', backgroundColor: C.primary + '12' },
  cadenceZoneLabel:  { fontSize: 11, fontWeight: '600', color: C.textGray },
  cadenceZoneRange:  { fontSize: 10, color: C.textLight, marginTop: 2 },

  // Kontrol butonları
  controlRow: { flexDirection: 'row', gap: 8 },
  btnStart:   {
    flex: 1, backgroundColor: C.primary, borderRadius: 24,
    paddingVertical: 10, alignItems: 'center',
  },
  btnStop:    {
    flex: 1, backgroundColor: C.orange, borderRadius: 24,
    paddingVertical: 10, alignItems: 'center',
  },
  btnText:      { color: '#fff', fontSize: 13, fontWeight: '700' },
  btnReset:     { paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  btnResetText: { color: C.textLight, fontSize: 13 },

  // Desteklenmiyor
  unavailableCard: {
    backgroundColor: C.surface, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 16,
    borderWidth: 1, borderColor: C.border,
  },
  unavailableIcon:  { fontSize: 32, marginBottom: 8 },
  unavailableTitle: { fontSize: 14, fontWeight: '700', color: C.textDark, marginBottom: 6 },
  unavailableDesc:  { fontSize: 12, color: C.textGray, textAlign: 'center', lineHeight: 18 },

  // Gauge (SVG wrapper)
  gaugeWrap:   { width: 90, height: 90 },
  gaugeCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gaugeValue:  { fontSize: 16, fontWeight: '800' },
  gaugeSub:    { fontSize: 9, color: C.textLight, marginTop: 1 },
});