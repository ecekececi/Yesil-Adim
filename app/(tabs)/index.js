import { StatusBar } from "expo-status-bar";
import React from "react";
import { View } from "react-native";
import Dashboard from "../../components/Dashboard"; // Yolu kendi projene göre kontrol et

export default function App() {
  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />

      {/* Sadece Dashboard bileşenini çağırıyoruz, başka hiçbir buton yok! */}
      <Dashboard />
    </View>
  );
}
