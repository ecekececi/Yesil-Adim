/**
 * app/route-planner.tsx  (veya app/route-planner/index.tsx)
 *
 * Gereksinimler:
 *   npx expo install expo-location react-native-maps
 *   npm install react-leaflet leaflet
 *   npm install --save-dev @types/leaflet
 *
 * Dosya yapısı:
 *   components/
 *     MapComponent.tsx        ← iOS/Android (react-native-maps)
 *     MapComponent.web.tsx    ← Web (Leaflet) — Expo otomatik seçer
 */

import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Expo bu import'u platforma göre otomatik yönlendirir:
//   web   → components/MapComponent.web.tsx  (Leaflet)
//   mobil → components/MapComponent.tsx       (react-native-maps)
import MapComponent from "../components/MapComponent";

import ComparisonSheet from "../components/ComparisonSheet";

// ─── TomTom API anahtarı ─────────────────────────────────────────────────────
const TOMTOM_API_KEY = "BURAYA_TOMTOM_API_ANAHTARINIZI_YAZIN";

// ─── CO₂ emisyon faktörleri (g/km) — EEA ────────────────────────────────────
const EMISSION_FACTORS: Record<string, number> = {
  car: 170,
  bus: 68,
  cycling: 0,
  walking: 0,
};

// ─── Saat bazlı statik trafik çarpanı ────────────────────────────────────────
const STATIC_TRAFFIC: Record<string, number> = {
  Şimdi: 1.0,
  "08:00": 1.45,
  "12:00": 0.9,
  "18:00": 1.55,
};

// ─── Ulaşım modları ──────────────────────────────────────────────────────────
const TRANSPORT_MODES = [
  { id: "car", label: "Araç", icon: "🚗", speedKmh: 0 },
  { id: "bus", label: "Toplu Taşıma", icon: "🚌", speedKmh: 25 },
  { id: "cycling", label: "Bisiklet", icon: "🚴", speedKmh: 15 },
  { id: "walking", label: "Yürüyüş", icon: "🚶", speedKmh: 5 },
];

// ─── Tipler ──────────────────────────────────────────────────────────────────
interface Coordinate {
  latitude: number;
  longitude: number;
}
interface RouteResult {
  distanceKm: number;
  carBaseMinutes: number;
  coords: Coordinate[];
  midpoint: Coordinate;
}
interface TrafficData {
  currentSpeed: number;
  freeFlowSpeed: number;
}
interface ModeResult {
  id: string;
  label: string;
  icon: string;
  isGreen: boolean;
  displayTime: string;
  displayCo2: string;
  co2Grams: number;
  minutes: number;
}

// ─── Yardımcı fonksiyonlar ───────────────────────────────────────────────────
async function geocode(query: string): Promise<Coordinate | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
      {
        headers: { "Accept-Language": "tr", "User-Agent": "GreenRouteApp/1.0" },
      },
    );
    const data = await res.json();
    if (!data.length) return null;
    return {
      latitude: parseFloat(data[0].lat),
      longitude: parseFloat(data[0].lon),
    };
  } catch {
    return null;
  }
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`,
      {
        headers: { "Accept-Language": "tr", "User-Agent": "GreenRouteApp/1.0" },
      },
    );
    const data = await res.json();
    const a = data.address ?? {};
    const road = a.road ?? a.pedestrian ?? a.path ?? "";
    const city = a.city ?? a.town ?? a.village ?? a.county ?? "";
    return road
      ? `${road}, ${city}`.trim()
      : city || data.display_name.split(",").slice(0, 2).join(",");
  } catch {
    return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  }
}

async function fetchRoute(
  start: Coordinate,
  end: Coordinate,
): Promise<RouteResult | null> {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?overview=full&geometries=geojson`,
    );
    const data = await res.json();
    if (!data.routes?.length) return null;
    const route = data.routes[0];
    const coords: Coordinate[] = route.geometry.coordinates.map(
      (c: number[]) => ({
        latitude: c[1],
        longitude: c[0],
      }),
    );
    return {
      distanceKm: route.distance / 1000,
      carBaseMinutes: Math.round(route.duration / 60),
      coords,
      midpoint: coords[Math.floor(coords.length / 2)],
    };
  } catch {
    return null;
  }
}

async function fetchTraffic(coord: Coordinate): Promise<TrafficData | null> {
  if (!TOMTOM_API_KEY || TOMTOM_API_KEY.startsWith("BURAYA")) return null;
  try {
    const res = await fetch(
      `https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json` +
        `?point=${coord.latitude},${coord.longitude}&key=${TOMTOM_API_KEY}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const s = data.flowSegmentData;
    return { currentSpeed: s.currentSpeed, freeFlowSpeed: s.freeFlowSpeed };
  } catch {
    return null;
  }
}

function formatMin(min: number): string {
  if (min < 1) return "< 1 dk";
  if (min < 60) return `${Math.round(min)} dk`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Ana bileşen
// ─────────────────────────────────────────────────────────────────────────────
export default function RoutePlannerScreen() {
  const router = useRouter();

  const [origin, setOrigin] = useState("Kütahya Merkez");
  const [destination, setDestination] = useState("KSBÜ Kampüs");
  const [selectedMode, setSelectedMode] = useState("cycling");
  const [selectedTime, setSelectedTime] = useState("Şimdi");

  const [route, setRoute] = useState<RouteResult | null>(null);
  const [startCoord, setStartCoord] = useState<Coordinate | null>(null);
  const [endCoord, setEndCoord] = useState<Coordinate | null>(null);
  const [traffic, setTraffic] = useState<TrafficData | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ── Rota hesapla ────────────────────────────────────────────────────────────
  const calculateRoute = useCallback(async () => {
    if (!origin.trim() || !destination.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [sc, ec] = await Promise.all([
        geocode(origin),
        geocode(destination),
      ]);
      if (!sc) {
        setErrorMsg(`"${origin}" bulunamadı.`);
        return;
      }
      if (!ec) {
        setErrorMsg(`"${destination}" bulunamadı.`);
        return;
      }

      setStartCoord(sc);
      setEndCoord(ec);

      const r = await fetchRoute(sc, ec);
      if (!r) {
        setErrorMsg("Rota hesaplanamadı.");
        return;
      }
      setRoute(r);

      const t = await fetchTraffic(r.midpoint);
      setTraffic(t);
    } finally {
      setIsLoading(false);
    }
  }, [origin, destination]);

  useEffect(() => {
    calculateRoute();
  }, []); // eslint-disable-line

  // ── Konumumu kullan (yalnızca mobil) ────────────────────────────────────────
  const handleUseMyLocation = async () => {
    if (Platform.OS === "web") {
      // Web: Tarayıcı Geolocation API
      if (!navigator.geolocation) {
        Alert.alert("Hata", "Tarayıcınız konum desteklemiyor.");
        return;
      }
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const addr = await reverseGeocode(
            pos.coords.latitude,
            pos.coords.longitude,
          );
          setOrigin(addr);
          setIsLocating(false);
        },
        () => {
          Alert.alert("Hata", "Konum alınamadı.");
          setIsLocating(false);
        },
      );
      return;
    }

    // Mobil: expo-location
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Konum İzni Gerekli",
          "Lütfen ayarlardan izni etkinleştirin.",
        );
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const addr = await reverseGeocode(
        loc.coords.latitude,
        loc.coords.longitude,
      );
      setOrigin(addr);
    } catch {
      Alert.alert("Hata", "Konum alınamadı.");
    } finally {
      setIsLocating(false);
    }
  };

  // ── Trafik çarpanı ──────────────────────────────────────────────────────────
  const trafficMultiplier = useMemo(() => {
    const staticF = STATIC_TRAFFIC[selectedTime] ?? 1.0;
    if (traffic && traffic.freeFlowSpeed > 0) {
      const realF = Math.max(
        0.8,
        Math.min(2.5, traffic.freeFlowSpeed / traffic.currentSpeed),
      );
      return realF * 0.6 + staticF * 0.4;
    }
    return staticF;
  }, [traffic, selectedTime]);

  const trafficLabel = useMemo(() => {
    if (!route) return null;
    if (trafficMultiplier < 0.95)
      return { text: "Trafik az 🟢", color: "#188038" };
    if (trafficMultiplier < 1.15)
      return { text: "Normal trafik 🟡", color: "#d97706" };
    if (trafficMultiplier < 1.35)
      return { text: "Orta yoğunluk 🟠", color: "#f97316" };
    return { text: "Yoğun trafik 🔴", color: "#d93025" };
  }, [trafficMultiplier, route]);

  const polylineColor = useMemo(() => {
    if (trafficMultiplier < 1.15) return "#34a853";
    if (trafficMultiplier < 1.35) return "#f97316";
    return "#d93025";
  }, [trafficMultiplier]);

  // ── Mod hesaplamaları ───────────────────────────────────────────────────────
  const modeResults = useMemo((): ModeResult[] => {
    const dist = route?.distanceKm ?? 0;
    const carBase = route?.carBaseMinutes ?? 0;

    return TRANSPORT_MODES.map((mode) => {
      const factor = EMISSION_FACTORS[mode.id] ?? 0;
      const isGreen = factor === 0;

      let minutes = 0;
      if (mode.id === "car") {
        minutes = carBase * trafficMultiplier;
      } else if (mode.speedKmh && dist > 0) {
        minutes = (dist / mode.speedKmh) * 60;
        if (mode.id === "bus") minutes *= Math.max(1, trafficMultiplier * 0.7);
      }

      let co2Grams = 0;
      if (!isGreen && dist > 0) {
        const penalty =
          mode.id === "car"
            ? trafficMultiplier * 1.12
            : trafficMultiplier * 0.92;
        co2Grams = Math.round(dist * factor * penalty);
      }

      const displayTime = dist > 0 ? formatMin(minutes) : "—";
      const displayCo2 = isGreen
        ? "0 g CO₂"
        : dist > 0
          ? co2Grams >= 1000
            ? `${(co2Grams / 1000).toFixed(2)} kg CO₂`
            : `${co2Grams} g CO₂`
          : "—";

      return {
        id: mode.id,
        label: mode.label,
        icon: mode.icon,
        isGreen,
        displayTime,
        displayCo2,
        co2Grams,
        minutes,
      };
    });
  }, [route, trafficMultiplier]);

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safeArea}>
      <ScrollView
        style={s.container}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Başlık ── */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Text style={s.backText}>{"< Geri"}</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Rota Planla</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* ── Giriş Alanları ── */}
        <View style={s.inputBox}>
          <View style={s.inputRow}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0 }]}
              value={origin}
              onChangeText={setOrigin}
              placeholder="📍 Nereden?"
              placeholderTextColor="#888"
              returnKeyType="done"
              onSubmitEditing={calculateRoute}
            />
            <TouchableOpacity
              style={s.locBtn}
              onPress={handleUseMyLocation}
              disabled={isLocating}
              activeOpacity={0.8}
            >
              {isLocating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={{ fontSize: 20 }}>📡</Text>
              )}
            </TouchableOpacity>
          </View>

          <TextInput
            style={s.input}
            value={destination}
            onChangeText={setDestination}
            placeholder="🚩 Nereye?"
            placeholderTextColor="#888"
            returnKeyType="done"
            onSubmitEditing={calculateRoute}
          />

          <TouchableOpacity
            style={[s.calcBtn, isLoading && { opacity: 0.7 }]}
            onPress={calculateRoute}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={s.calcBtnText}>🔍 Rotayı Hesapla</Text>
            )}
          </TouchableOpacity>

          {errorMsg && (
            <View style={s.errorBox}>
              <Text style={s.errorText}>⚠️ {errorMsg}</Text>
            </View>
          )}
        </View>

        {/* ── Harita ── */}
        <View style={s.mapWrap}>
          {/* MapComponent.web.tsx (web) veya MapComponent.tsx (mobil) */}
          <MapComponent
            routeCoords={route?.coords ?? []}
            startCoord={startCoord}
            endCoord={endCoord}
            polylineColor={polylineColor}
          />

          {isLoading && (
            <View style={s.mapOverlay}>
              <ActivityIndicator size="large" color="#007bff" />
              <Text style={s.mapOverlayTxt}>Rota hesaplanıyor…</Text>
            </View>
          )}

          {route && !isLoading && (
            <View style={s.routeCard}>
              <Text style={s.routeCardDist}>
                📏 {route.distanceKm.toFixed(1)} km
              </Text>
              <View style={s.routeCardDiv} />
              <Text style={s.routeCardTime}>
                🚗 ~{formatMin(route.carBaseMinutes * trafficMultiplier)}
              </Text>
            </View>
          )}
        </View>

        {/* ── Saat Seçici ── */}
        <View style={s.section}>
          <View style={s.rowBetween}>
            <Text style={s.sectionTitle}>⏳ Çıkış Saati</Text>
            {trafficLabel && (
              <Text style={[s.trafficTag, { color: trafficLabel.color }]}>
                {trafficLabel.text}
              </Text>
            )}
          </View>
          <View style={s.timeRow}>
            {["Şimdi", "08:00", "12:00", "18:00"].map((t) => (
              <TouchableOpacity
                key={t}
                style={[s.timeBtn, selectedTime === t && s.timeBtnActive]}
                onPress={() => setSelectedTime(t)}
                activeOpacity={0.8}
              >
                <Text
                  style={[s.timeTxt, selectedTime === t && s.timeTxtActive]}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {traffic && (
            <View style={s.trafficDetail}>
              <Text style={s.trafficDetailTxt}>
                🚦 Anlık:{" "}
                <Text style={{ fontWeight: "700" }}>
                  {traffic.currentSpeed} km/h
                </Text>
                {"   "}Serbest:{" "}
                <Text style={{ fontWeight: "700" }}>
                  {traffic.freeFlowSpeed} km/h
                </Text>
              </Text>
            </View>
          )}
        </View>

        {/* ── Alternatifler ── */}
        <View style={s.section}>
          <Text style={[s.sectionTitle, { marginBottom: 10 }]}>
            🚦 Alternatifler
          </Text>
          {modeResults.map((mode) => {
            const sel = selectedMode === mode.id;
            return (
              <TouchableOpacity
                key={mode.id}
                style={[s.optCard, sel && s.optCardSel]}
                onPress={() => setSelectedMode(mode.id)}
                activeOpacity={0.8}
              >
                <Text style={s.optIcon}>{mode.icon}</Text>

                <View style={s.optInfo}>
                  <Text style={[s.optName, sel && s.selTxt]}>{mode.label}</Text>
                  <Text style={[s.optTime, sel && s.selTxt]}>
                    {mode.displayTime}
                  </Text>
                </View>

                {/* CO₂ — minWidth ile web + mobilde kesilmez */}
                <View style={s.co2Wrap}>
                  <Text style={s.co2Dot}>{mode.isGreen ? "🟢" : "🔴"}</Text>
                  <Text
                    style={[s.co2Val, mode.isGreen ? s.co2Green : s.co2Red]}
                    numberOfLines={1}
                  >
                    {mode.displayCo2}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── CO₂ Bar Grafiği ── */}
        {route && (
          <View style={s.barCard}>
            <Text style={s.barTitle}>🌱 Karbon Karşılaştırması</Text>
            {modeResults.map((m) => {
              const maxCo2 = Math.max(...modeResults.map((x) => x.co2Grams), 1);
              const pct = m.isGreen ? 2 : (m.co2Grams / maxCo2) * 100;
              const clr = m.isGreen
                ? "#34a853"
                : pct > 60
                  ? "#d93025"
                  : "#f97316";
              return (
                <View key={m.id} style={s.barRow}>
                  <Text style={s.barLabel}>
                    {m.icon} {m.label}
                  </Text>
                  <View style={s.barTrack}>
                    <View
                      style={[
                        s.barFill,
                        { width: `${pct}%` as any, backgroundColor: clr },
                      ]}
                    />
                  </View>
                  <Text style={s.barVal}>{m.displayCo2}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* ── AI Öneri ── */}
        <View style={s.aiSection}>
          <ComparisonSheet selectedMode={selectedMode} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8f9fa" },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 50 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    marginTop: 8,
  },
  backBtn: { padding: 8 },
  backText: { fontSize: 16, color: "#007bff", fontWeight: "600" },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },

  inputBox: { marginBottom: 14 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dde1e7",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1a1a1a",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  locBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: "#007bff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#007bff",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  calcBtn: {
    backgroundColor: "#007bff",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#007bff",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
  },
  calcBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },
  errorText: { color: "#b91c1c", fontSize: 13 },

  mapWrap: {
    height: 230,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#dde1e7",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  mapOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  mapOverlayTxt: { marginTop: 8, fontSize: 13, color: "#555" },
  routeCard: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  routeCardDist: { fontSize: 13, fontWeight: "700", color: "#1a1a1a" },
  routeCardDiv: { width: 1, height: 14, backgroundColor: "#ccc" },
  routeCardTime: { fontSize: 13, fontWeight: "700", color: "#007bff" },

  section: { marginBottom: 20 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1a1a1a" },
  trafficTag: { fontSize: 13, fontWeight: "600" },

  timeRow: { flexDirection: "row", gap: 6 },
  timeBtn: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dde1e7",
    borderRadius: 8,
    alignItems: "center",
  },
  timeBtnActive: { backgroundColor: "#e6f0fa", borderColor: "#007bff" },
  timeTxt: { fontSize: 13, color: "#555", fontWeight: "600" },
  timeTxtActive: { color: "#007bff" },
  trafficDetail: {
    marginTop: 8,
    backgroundColor: "#f0f7ff",
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  trafficDetailTxt: { fontSize: 13, color: "#1e40af" },

  optCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#dde1e7",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  optCardSel: { backgroundColor: "#e6f4ea", borderColor: "#34a853" },
  optIcon: { fontSize: 26, marginRight: 12 },
  optInfo: { flex: 1, marginRight: 8 },
  optName: { fontSize: 15, fontWeight: "600", color: "#1a1a1a" },
  optTime: { fontSize: 12, color: "#666", marginTop: 2 },
  selTxt: { color: "#137333" },
  co2Wrap: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 110,
    justifyContent: "flex-end",
  },
  co2Dot: { fontSize: 13, marginRight: 4 },
  co2Val: { fontSize: 13, fontWeight: "700", flexShrink: 1 },
  co2Green: { color: "#188038" },
  co2Red: { color: "#d93025" },

  barCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#dde1e7",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  barTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 14,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  barLabel: { fontSize: 12, color: "#444", width: 110 },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 4 },
  barVal: {
    fontSize: 11,
    fontWeight: "600",
    color: "#555",
    width: 85,
    textAlign: "right",
  },

  aiSection: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dde1e7",
    overflow: "hidden",
  },
});
