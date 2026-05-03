// ─────────────────────────────────────────────────────────────
//  src/config/firebase.js
//  Firebase başlatma ve servis export'ları
// ─────────────────────────────────────────────────────────────

import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase Console'dan aldığın gerçek bilgilerle güncellendi:
const firebaseConfig = {
  apiKey:            "AIzaSyBzGn_dzpnqKTNSUUhYeq3Uqo90kIb8Xuc",
  authDomain:        "veritabani-2e238.firebaseapp.com",
  projectId:         "veritabani-2e238",
  storageBucket:     "veritabani-2e238.firebasestorage.app",
  messagingSenderId: "420265078884",
  appId:             "1:420265078884:web:e4793a442c610923e9af71",
};

// Çift başlatmayı önle (Expo'da hot-reload sırasında hata almamak için)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Uygulama genelinde kullanılacak servisleri export ediyoruz
export const auth = getAuth(app);
export const db   = getFirestore(app);

export default app;