// ─────────────────────────────────────────────────────────────
//  src/hooks/useAuth.js
// ─────────────────────────────────────────────────────────────

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState } from 'react';
import { createUserProfile, getUserProfile } from '../../utils/database';
import { auth } from '../config/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,      setUser]      = useState(null);
  const [profile,   setProfile]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [authError, setAuthError] = useState(null);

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

  async function logout() {
    await signOut(auth);
  }

  async function refreshProfile() {
    if (user) {
      const p = await getUserProfile(user.uid);
      setProfile(p);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, authError, register, login, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ▸ DÜZELTİLDİ: context null ise anlamlı hata fırlat
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error(
      'useAuth(), AuthProvider dışında çağrıldı.\n' +
      'App.js içinde <AuthProvider> ile sarmala.'
    );
  }
  return context;
}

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