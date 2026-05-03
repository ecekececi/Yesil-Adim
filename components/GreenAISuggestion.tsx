import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { getGreenSuggestion, RouteInfo } from "../app/services/geminiService";

interface Props {
  routeInfo: RouteInfo | null;
}

export default function GreenAISuggestion({ routeInfo }: Props) {
  const [suggestion, setSuggestion] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Sadece butona basınca çağrılır
  const handleGetSuggestion = async () => {
    if (!routeInfo || loading) return;

    setLoading(true);
    setError(null);
    setSuggestion("");
    fadeAnim.setValue(0);

    try {
      const text = await getGreenSuggestion(routeInfo);
      setSuggestion(text);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    } catch {
      setError("Öneri alınamadı, lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Başlık */}
      <View style={styles.header}>
        <Text style={styles.icon}>🌱</Text>
        <Text style={styles.title}>Yeşil Adım Al Önerisi</Text>
      </View>

      {/* Buton */}
      <TouchableOpacity
        style={[
          styles.button,
          (!routeInfo || loading) && styles.buttonDisabled,
        ]}
        onPress={handleGetSuggestion}
        disabled={!routeInfo || loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {suggestion ? "🔄 Yeni Öneri Al" : "✨ Öneri Al"}
          </Text>
        )}
      </TouchableOpacity>

      {/* Hata */}
      {error && !loading && <Text style={styles.errorText}>{error}</Text>}

      {/* Öneri metni */}
      {suggestion !== "" && !loading && (
        <Animated.Text style={[styles.suggestionText, { opacity: fadeAnim }]}>
          {suggestion}
        </Animated.Text>
      )}

      {/* Rota seçilmedi uyarısı */}
      {!routeInfo && (
        <Text style={styles.placeholderText}>Önce rota hesaplayın.</Text>
      )}

      {/* Alt bilgi */}
      {suggestion !== "" && (
        <Text style={styles.poweredBy}>
          ✨ Gemini AI tarafından oluşturuldu
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 12,
    padding: 16,
    backgroundColor: "#f1f8e9",
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#66bb6a",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  icon: { fontSize: 20, marginRight: 8 },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2e7d32",
  },
  button: {
    backgroundColor: "#34a853",
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: "center",
    marginBottom: 12,
  },
  buttonDisabled: {
    backgroundColor: "#a5d6a7",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  errorText: {
    color: "#c62828",
    fontSize: 14,
    marginBottom: 8,
  },
  suggestionText: {
    fontSize: 15,
    color: "#1b5e20",
    lineHeight: 22,
    marginBottom: 8,
  },
  placeholderText: {
    color: "#81c784",
    fontSize: 13,
    fontStyle: "italic",
  },
  poweredBy: {
    fontSize: 11,
    color: "#a5d6a7",
    textAlign: "right",
    marginTop: 4,
  },
});
