// ─────────────────────────────────────────────────────────────
//  App.js  —  Kök bileşen
//  Mevcut App.js'ini bununla değiştir
// ─────────────────────────────────────────────────────────────

import { StatusBar } from 'expo-status-bar';
import Dashboard from '../../components/Dashboard';

export default function App() {
  return (
    <>
      <StatusBar style="dark" />
      <Dashboard />
    </>
  );
}
