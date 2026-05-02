// ─────────────────────────────────────────────────────────────
//  src/screens/LeaderboardScreen.js
//  Sıralama ekranı — yüksekten düşüğe puan + aylık kazanan
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  ActivityIndicator, TouchableOpacity, RefreshControl, SafeAreaView,
} from 'react-native';
import { getLeaderboard, getMonthlyWinner } from '../utils/database';
import { useAuth } from '../hooks/useAuth';

const C = {
  bg:      '#F0F4F8',
  white:   '#FFFFFF',
  gold:    '#FFD700',
  silver:  '#C0C0C0',
  bronze:  '#CD7F32',
  green:   '#00C853',
  primary: '#2979FF',
  textDark:'#1A237E',
  textGray:'#546E7A',
  textLight:'#90A4AE',
  border:  '#E0E7EF',
};

function RankMedal({ rank }) {
  if (rank === 1) return <Text style={styles.medal}>🥇</Text>;
  if (rank === 2) return <Text style={styles.medal}>🥈</Text>;
  if (rank === 3) return <Text style={styles.medal}>🥉</Text>;
  return <Text style={styles.rankNum}>{rank}</Text>;
}

function LeaderRow({ item, isCurrentUser }) {
  return (
    <View style={[styles.row, isCurrentUser && styles.rowHighlight]}>
      <View style={styles.rankCell}>
        <RankMedal rank={item.rank} />
      </View>
      <View style={styles.nameCell}>
        <Text style={[styles.rowName, isCurrentUser && { color: C.primary }]}
          numberOfLines={1}>
          {item.displayName || 'Kullanıcı'}
          {isCurrentUser ? ' (Sen)' : ''}
        </Text>
        <Text style={styles.rowCO2}>
          {item.totalCO2Saved >= 1000
            ? `${(item.totalCO2Saved / 1000).toFixed(1)} kg CO₂`
            : `${item.totalCO2Saved || 0} g CO₂`} tasarruf
        </Text>
      </View>
      <View style={styles.scoreCell}>
        <Text style={[styles.rowScore, isCurrentUser && { color: C.primary }]}>
          {(item.totalScore || 0).toLocaleString('tr-TR')}
        </Text>
        <Text style={styles.rowScoreLabel}>puan</Text>
      </View>
    </View>
  );
}

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const [data,           setData]           = useState([]);
  const [monthlyWinner,  setMonthlyWinner]  = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [activeTab,      setActiveTab]      = useState('all'); // 'all' | 'monthly'

  const load = useCallback(async () => {
    try {
      const [lb, mw] = await Promise.all([
        getLeaderboard(50),
        getMonthlyWinner(),
      ]);
      setData(lb);
      setMonthlyWinner(mw);
    } catch (e) {
      console.error('Sıralama yüklenemedi:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const onRefresh = () => { setRefreshing(true); load(); };

  // Kullanıcının kendi sıralaması
  const myRank = data.find((d) => d.uid === user?.uid);

  // Ay adı
  const monthName = new Date().toLocaleString('tr-TR', { month: 'long', year: 'numeric' });

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={C.green} />
        <Text style={styles.loadingText}>Sıralama yükleniyor...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>

      {/* ── Aylık Kazanan Kartı ─────────────────────────── */}
      {monthlyWinner && (
        <View style={styles.winnerCard}>
          <View style={styles.winnerLeft}>
            <Text style={styles.winnerEmoji}>🌳</Text>
            <View>
              <Text style={styles.winnerTitle}>{monthName} Şampiyonu</Text>
              <Text style={styles.winnerName}>{monthlyWinner.displayName}</Text>
              <Text style={styles.winnerSub}>
                {(monthlyWinner.score || 0).toLocaleString('tr-TR')} puan
              </Text>
            </View>
          </View>
          <View style={styles.winnerRight}>
            <Text style={styles.treeBadge}>Fidan{'\n'}Dikildi 🌱</Text>
          </View>
        </View>
      )}

      {/* ── Kendi sıraman ──────────────────────────────── */}
      {myRank && (
        <View style={styles.myRankBanner}>
          <Text style={styles.myRankText}>
            📍 Sıralaман: <Text style={{ fontWeight: '800' }}>#{myRank.rank}</Text>
            {'  '}|{'  '}
            Puan: <Text style={{ fontWeight: '800' }}>{(myRank.totalScore || 0).toLocaleString('tr-TR')}</Text>
          </Text>
        </View>
      )}

      {/* ── Liste ──────────────────────────────────────── */}
      <FlatList
        data={data}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => (
          <LeaderRow item={item} isCurrentUser={item.uid === user?.uid} />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.green} />
        }
        ListHeaderComponent={
          <Text style={styles.listHeader}>
            🏆 Genel Sıralama — Top 50
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.emptyText}>Henüz kimse puan kazanmadı.</Text>
            <Text style={styles.emptyText}>İlk sen ol! 🌱</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: C.bg },
  centered:{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { color: C.textGray, marginTop: 12 },

  // Aylık kazanan
  winnerCard: {
    backgroundColor: '#1B5E20', margin: 12, borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 6,
  },
  winnerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  winnerEmoji: { fontSize: 40 },
  winnerTitle: { fontSize: 11, color: '#A5D6A7', fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  winnerName:  { fontSize: 18, color: '#fff', fontWeight: '800', marginTop: 2 },
  winnerSub:   { fontSize: 12, color: '#81C784', marginTop: 2 },
  winnerRight: { alignItems: 'center' },
  treeBadge: {
    backgroundColor: '#2E7D32', borderRadius: 10, padding: 8,
    textAlign: 'center', color: '#A5D6A7', fontSize: 11, fontWeight: '700',
  },

  // Kendi sıralaması
  myRankBanner: {
    backgroundColor: '#E3F2FD', marginHorizontal: 12, marginBottom: 4,
    borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#BBDEFB',
  },
  myRankText: { fontSize: 13, color: C.primary, textAlign: 'center' },

  // Liste
  listContent: { paddingHorizontal: 12, paddingBottom: 24 },
  listHeader:  { fontSize: 13, fontWeight: '700', color: C.textGray, paddingVertical: 10, letterSpacing: 0.5 },

  // Satır
  row: {
    backgroundColor: C.white, borderRadius: 12, padding: 12,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  rowHighlight: { borderWidth: 1.5, borderColor: C.primary + '50', backgroundColor: '#EEF2FF' },

  rankCell:  { width: 40, alignItems: 'center' },
  medal:     { fontSize: 22 },
  rankNum:   { fontSize: 16, fontWeight: '700', color: C.textGray },

  nameCell:  { flex: 1, paddingHorizontal: 10 },
  rowName:   { fontSize: 14, fontWeight: '700', color: C.textDark },
  rowCO2:    { fontSize: 11, color: C.textLight, marginTop: 2 },

  scoreCell: { alignItems: 'flex-end' },
  rowScore:  { fontSize: 18, fontWeight: '800', color: C.textDark },
  rowScoreLabel: { fontSize: 10, color: C.textLight, marginTop: 1 },

  emptyText: { color: C.textGray, fontSize: 15, marginBottom: 4 },
});
