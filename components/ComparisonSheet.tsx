import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export default function ComparisonSheet({
  selectedMode,
}: {
  selectedMode: string;
}) {
  const [aiAdvice, setAiAdvice] = useState("Analiz ediliyor...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Python sunucumuza (beyne) bağlanıyoruz
    const fetchAIAdvice = async () => {
      try {
        const response = await fetch("http://172.20.10.2:8000/get-ai-advice", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            origin: "Kütahya",
            destination: "Kampüs",
            transport_mode: selectedMode, // Sabit yerine seçili modu gönderiyoruz
            carbon_amount: 0,
          }),
        });

        const data = await response.json();
        setAiAdvice(data.advice);
      } catch (error) {
        console.error("AI Hatası:", error);
        setAiAdvice(
          "Şu an öneri alınamıyor, lütfen bağlantınızı kontrol edin.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAIAdvice();
  }, [selectedMode]); // Mod her değiştiğinde AI yeniden analiz etsin

  return (
    <View style={styles.sheetContainer}>
      {/* 1. AI KARTI - Sayfa içindeki bir kart gibi duracak */}
      <View style={styles.aiCard}>
        <View style={styles.aiHeader}>
          <Text style={styles.aiIcon}>🤖</Text>
          <Text style={styles.aiTitle}>Yeşil Adım AI Önerisi</Text>
        </View>

        {loading ? (
          <ActivityIndicator color="#137333" style={{ marginTop: 10 }} />
        ) : (
          <Text style={styles.aiMessage}>{aiAdvice}</Text>
        )}
      </View>

      {/* 2. İSTATİSTİKLER - Alt alta veya yan yana uyumlu görünüm */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Karbon Tasarrufu</Text>
          <Text style={styles.statValue}>%100</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Sağlık Puanı</Text>
          <Text style={styles.statValue}>+50</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    backgroundColor: "transparent", // Ana sayfanın rengini kullansın
    paddingTop: 10,
    width: "100%",
  },
  aiCard: {
    backgroundColor: "#e6f4ea",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#c3e6cb", // Hafif bir çerçeve bütünlüğü artırır
  },
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  aiIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#137333",
  },
  aiMessage: {
    fontSize: 14,
    color: "#2d4331",
    lineHeight: 20, // Daha rahat okunması için
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    padding: 15,
    backgroundColor: "#fff", // Kartlarla aynı beyaz tonu
    borderRadius: 12,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#78909c",
    marginBottom: 4,
    textTransform: "uppercase", // Daha profesyonel durur
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#37474f",
  },
});
