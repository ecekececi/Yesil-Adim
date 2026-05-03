import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native'; // Text buraya eklendi

import { AuthProvider, useAuth } from "../../src/hooks/useAuth";
import Dashboard from "../../src/screens/Dashboard";
import LeaderboardScreen from "../../src/screens/LeaderboardScreen";
import LoginScreen from "../../src/screens/LoginScreen";

const Tab = createBottomTabNavigator();

// Tab Icon Bileşeni
function TabIcon({ emoji }) {
  return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

// Tab Navigator Yapısı
function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#E0E7EF', paddingBottom: 6, height: 60 },
        tabBarActiveTintColor: '#00C853',
        tabBarInactiveTintColor: '#90A4AE',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={Dashboard}
        options={{
          tabBarLabel: 'Ana Sayfa',
          tabBarIcon: () => <TabIcon emoji="🌱" />,
        }}
      />
      <Tab.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          tabBarLabel: 'Sıralama',
          tabBarIcon: () => <TabIcon emoji="🏆" />,
        }}
      />
    </Tab.Navigator>
  );
}

// Ana Yönlendirici (Giriş kontrolü burada yapılır)
function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F4F8' }}>
        <ActivityIndicator size="large" color="#00C853" />
      </View>
    );
  }

  return (
    <>
      {user ? <AppTabs /> : <LoginScreen />}
    </>
  );
}

// ANA EXPORT (Dosyada sadece bir tane export default olmalı)
export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}