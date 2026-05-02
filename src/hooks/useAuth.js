// ─────────────────────────────────────────────────────────────
//  src/hooks/useAuth.js
//  Firebase Auth context + register/login/logout
// ─────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { createUserProfile, getUserProfile } from '../utils/database';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,        setUser]        = useState(null);
  const [profile,     setProfile]     = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [authError,   setAuthError]   = useState(null);

  // Firebase auth durumunu dinle
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const p = await getUserProfile(firebaseUser.uid);
        setProfile(p);
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  // Kayıt ol
  async function register(email, password, displayName) {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      await createUserProfile(cred.user.uid, displayName, email);
      const p = await getUserProfile(cred.user.uid);
      setProfile(p);
      return { success: true };
    } catch (e) {
      const msg = firebaseErrorMessage(e.code);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }

  // Giriş yap
  async function login(email, password) {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (e) {
      const msg = firebaseErrorMessage(e.code);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }

  // Çıkış yap
  async function logout() {
    await signOut(auth);
  }

  // Profili yenile (oturum sonrası)
  async function refreshProfile() {
    if (user) {
      const p = await getUserProfile(user.uid);
      setProfile(p);
    }
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading, authError,
      register, login, logout, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// Firebase hata kodlarını Türkçeye çevir
function firebaseErrorMessage(code) {
  const map = {
    'auth/email-already-in-use':   'Bu e-posta zaten kayıtlı.',
    'auth/invalid-email':          'Geçersiz e-posta adresi.',
    'auth/weak-password':          'Şifre en az 6 karakter olmalı.',
    'auth/user-not-found':         'Kullanıcı bulunamadı.',
    'auth/wrong-password':         'Şifre hatalı.',
    'auth/too-many-requests':      'Çok fazla deneme. Lütfen bekleyin.',
    'auth/network-request-failed': 'İnternet bağlantısı yok.',
  };
  return map[code] || 'Bir hata oluştu. Tekrar deneyin.';
}
