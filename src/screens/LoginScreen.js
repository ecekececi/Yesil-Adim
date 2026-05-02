// ─────────────────────────────────────────────────────────────
//  src/screens/LoginScreen.js
//  Giriş & Kayıt ekranı
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView, StatusBar,
} from 'react-native';
import { useAuth } from '../hooks/useAuth';

const C = {
  bg:       '#F0F4F8',
  white:    '#FFFFFF',
  green:    '#00C853',
  greenDim: '#00A844',
  primary:  '#2979FF',
  red:      '#F44336',
  textDark: '#1A237E',
  textGray: '#546E7A',
  textLight:'#90A4AE',
  border:   '#CBD5E1',
};

export default function LoginScreen() {
  const { login, register, authError } = useAuth();

  const [isRegister,   setIsRegister]   = useState(false);
  const [displayName,  setDisplayName]  = useState('');
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [loading,      setLoading]      = useState(false);
  const [localError,   setLocalError]   = useState('');

  async function handleSubmit() {
    setLocalError('');
    if (!email || !password) { setLocalError('E-posta ve şifre zorunludur.'); return; }
    if (isRegister && !displayName) { setLocalError('İsim zorunludur.'); return; }

    setLoading(true);
    const result = isRegister
      ? await register(email.trim(), password, displayName.trim())
      : await login(email.trim(), password);
    setLoading(false);

    if (!result.success) setLocalError(result.error || authError || 'Hata oluştu.');
  }

  const error = localError || authError;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo / Başlık */}
        <View style={styles.logoWrap}>
          <Text style={styles.logoEmoji}>🌱</Text>
          <Text style={styles.appName}>Karbon Puanı</Text>
          <Text style={styles.tagline}>Her adım dünyayı değiştirir</Text>
        </View>

        {/* Kart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}
          </Text>

          {isRegister && (
            <View style={styles.inputWrap}>
              <Text style={styles.label}>İsim Soyisim</Text>
              <TextInput
                style={styles.input}
                placeholder="Adınız Soyadınız"
                placeholderTextColor={C.textLight}
                value={displayName}
                onChangeText={setDisplayName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.inputWrap}>
            <Text style={styles.label}>E-posta</Text>
            <TextInput
              style={styles.input}
              placeholder="ornek@email.com"
              placeholderTextColor={C.textLight}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>Şifre</Text>
            <TextInput
              style={styles.input}
              placeholder="En az 6 karakter"
              placeholderTextColor={C.textLight}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          {/* Hata */}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          )}

          {/* Submit */}
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitBtnText}>
                  {isRegister ? 'Kayıt Ol' : 'Giriş Yap'}
                </Text>
            }
          </TouchableOpacity>

          {/* Geçiş */}
          <TouchableOpacity
            style={styles.switchBtn}
            onPress={() => { setIsRegister(!isRegister); setLocalError(''); }}
          >
            <Text style={styles.switchText}>
              {isRegister
                ? 'Zaten hesabın var mı? '
                : 'Hesabın yok mu? '}
              <Text style={styles.switchLink}>
                {isRegister ? 'Giriş yap' : 'Kayıt ol'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Alt bilgi */}
        <Text style={styles.footer}>
          🌍 Türkiye'deki her adım fark yaratır
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:        { flex: 1, backgroundColor: C.bg },
  container:   { flexGrow: 1, justifyContent: 'center', padding: 24 },

  logoWrap:    { alignItems: 'center', marginBottom: 32 },
  logoEmoji:   { fontSize: 64 },
  appName:     { fontSize: 28, fontWeight: '800', color: C.textDark, marginTop: 8 },
  tagline:     { fontSize: 14, color: C.textGray, marginTop: 4 },

  card: {
    backgroundColor: C.white, borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, elevation: 6,
  },
  cardTitle:   { fontSize: 20, fontWeight: '700', color: C.textDark, marginBottom: 20 },

  inputWrap:   { marginBottom: 14 },
  label:       { fontSize: 12, fontWeight: '600', color: C.textGray, marginBottom: 6, letterSpacing: 0.5 },
  input: {
    borderWidth: 1.5, borderColor: C.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: C.textDark, backgroundColor: '#FAFBFC',
  },

  errorBox:    { backgroundColor: '#FFF3F3', borderRadius: 10, padding: 10, marginBottom: 12, borderWidth: 1, borderColor: '#FFCDD2' },
  errorText:   { fontSize: 13, color: C.red },

  submitBtn: {
    backgroundColor: C.green, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginTop: 4,
    shadowColor: C.green, shadowOpacity: 0.35, shadowRadius: 8, elevation: 4,
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  switchBtn:   { alignItems: 'center', paddingTop: 16 },
  switchText:  { fontSize: 14, color: C.textGray },
  switchLink:  { color: C.primary, fontWeight: '700' },

  footer:      { textAlign: 'center', color: C.textLight, fontSize: 12, marginTop: 24 },
});
