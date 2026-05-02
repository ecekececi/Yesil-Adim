// ─────────────────────────────────────────────────────────────
//  src/config/firebase.js
//  Firebase başlatma ve servis export'ları
//
//  KURULUM:
//    npx expo install firebase
//
//  SONRA: Firebase Console'dan aldığın config'i
//  aşağıdaki firebaseConfig objesine yapıştır.
// ─────────────────────────────────────────────────────────────

import { initializeApp, getApps } from 'firebase/app';
import { getAuth }                from 'firebase/auth';
import { getFirestore }           from 'firebase/firestore';

// ▸ Firebase Console → Project Settings → Your Apps → Config
//   https://console.firebase.google.com
const firebaseConfig = {
  apiKey:            "BURAYA_API_KEY",
  authDomain:        "BURAYA_AUTH_DOMAIN",
  projectId:         "BURAYA_PROJECT_ID",
  storageBucket:     "BURAYA_STORAGE_BUCKET",
  messagingSenderId: "BURAYA_MESSAGING_SENDER_ID",
  appId:             "BURAYA_APP_ID",
};

// Çift başlatmayı önle (hot-reload için)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db   = getFirestore(app);
export default app;
