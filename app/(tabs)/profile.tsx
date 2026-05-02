import React from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* 1. KULLANICI PROFİL KARTI */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>MB</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>Mukaddes Bahar Erol</Text>
            <Text style={styles.userLevel}>
              Seviye 5: Orta Seviye Çevreci 🌿
            </Text>
          </View>
        </View>

        {/* 2. AI DAVRANIŞ ANALİZİ (Yorum) */}
        <View style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiIcon}>🧠</Text>
            <Text style={styles.aiTitle}>AI Davranış Analizi</Text>
          </View>
          <Text style={styles.aiText}>
            Bu hafta kısa mesafelerde araba kullanımını azalttığını fark ettim.
            Harika bir gelişim! Eğer önümüzdeki hafta da bu rutini korursan
            fidan hedefine %20 daha hızlı ulaşacaksın.
          </Text>
        </View>

        {/* 3. ULAŞIM ALIŞKANLIKLARI (Mock Pasta Grafik Alanı) */}
        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>
            Ulaşım Alışkanlıkların (Bu Ay)
          </Text>

          {/* Gerçek bir grafik kütüphanesi eklenene kadar Placeholder */}
          <View style={styles.mockChartContainer}>
            <View style={styles.mockChartCircle}>
              <Text style={styles.mockChartText}>%70</Text>
              <Text style={{ fontSize: 12, color: "#666" }}>Araç</Text>
            </View>
            <View style={styles.chartLegend}>
              <Text style={styles.legendItem}>🔴 Araç: %70</Text>
              <Text style={styles.legendItem}>🟡 Toplu Taşıma: %20</Text>
              <Text style={styles.legendItem}>🟢 Yürüyüş/Bisiklet: %10</Text>
            </View>
          </View>
        </View>

        {/* 4. TOPLAM ETKİ ÖZETİ */}
        <View style={styles.impactCard}>
          <Text style={styles.impactTitle}>Toplam Çevresel Etkin</Text>
          <View style={styles.impactRow}>
            <View style={styles.impactBox}>
              <Text style={styles.impactValue}>15.2</Text>
              <Text style={styles.impactUnit}>kg CO₂</Text>
              <Text style={styles.impactLabel}>Engellendi</Text>
            </View>
            <View style={styles.impactBox}>
              <Text style={styles.impactValue}>3</Text>
              <Text style={styles.impactUnit}>Adet</Text>
              <Text style={styles.impactLabel}>Ağaç Kurtarıldı</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// STİL DOSYALARI
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f6f8",
  },
  container: {
    flex: 1,
    padding: 16,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#007bff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  userLevel: {
    fontSize: 14,
    color: "#28a745",
    fontWeight: "600",
  },
  aiCard: {
    backgroundColor: "#e6f4ea",
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#c3e6cb",
  },
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  aiIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#137333",
  },
  aiText: {
    fontSize: 14,
    color: "#2d4331",
    lineHeight: 22,
  },
  statsCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
  },
  mockChartContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  mockChartCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 10,
    borderColor: "#ff4d4d", // Araç rengini temsilen
    justifyContent: "center",
    alignItems: "center",
  },
  mockChartText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  chartLegend: {
    flex: 1,
    marginLeft: 20,
  },
  legendItem: {
    fontSize: 13,
    color: "#555",
    marginBottom: 8,
    fontWeight: "500",
  },
  impactCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    marginBottom: 40, // ScrollView en altında rahat durması için
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  impactTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
    textAlign: "center",
  },
  impactRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  impactBox: {
    flex: 1,
    backgroundColor: "#f8f9fa",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginHorizontal: 5,
  },
  impactValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#007bff",
  },
  impactUnit: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
    marginTop: 4,
  },
  impactLabel: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
});
