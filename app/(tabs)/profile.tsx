// app/(tabs)/profile.tsx
import React from "react";
import { StyleSheet, View } from "react-native";
import ParallaxScrollView from "../../components/parallax-scroll-view";
import { ThemedText } from "../../components/themed-text";
import { ThemedView } from "../../components/themed-view";
import { IconSymbol } from "../../components/ui/icon-symbol";

export default function ProfileScreen() {
  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: "#E8F5E9", dark: "#1B5E20" }}
      headerImage={
        <IconSymbol
          size={200}
          color="#00C853"
          name="person.crop.circle.fill"
          style={styles.headerImage}
        />
      }
    >
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Profil</ThemedText>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">🌱 Karbon İstatistiklerin</ThemedText>
        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <ThemedText type="title" style={styles.statValue}>0</ThemedText>
            <ThemedText style={styles.statLabel}>Toplam Puan</ThemedText>
          </View>
          <View style={styles.statItem}>
            <ThemedText type="title" style={[styles.statValue, { color: "#00C853" }]}>0g</ThemedText>
            <ThemedText style={styles.statLabel}>CO₂ Tasarruf</ThemedText>
          </View>
          <View style={styles.statItem}>
            <ThemedText type="title" style={[styles.statValue, { color: "#2196F3" }]}>0</ThemedText>
            <ThemedText style={styles.statLabel}>Aktivite</ThemedText>
          </View>
        </View>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">🏆 Rozetlerim</ThemedText>
        <ThemedText style={styles.hint}>
          Aktivite tamamlayarak rozet kazan!
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">📊 Haftalık Özet</ThemedText>
        <ThemedText style={styles.hint}>
          Bu hafta henüz aktivite yok. Hadi başla! 🚶
        </ThemedText>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerImage: {
    bottom: -60,
    right: 20,
    position: "absolute",
  },
  titleContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 12,
  },
  statItem: { alignItems: "center" },
  statValue: { fontSize: 24, fontWeight: "800" },
  statLabel: { fontSize: 11, color: "#90A4AE", marginTop: 4 },
  hint: { color: "#90A4AE", marginTop: 8, fontSize: 13 },
});
