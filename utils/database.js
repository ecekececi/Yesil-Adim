// ─────────────────────────────────────────────────────────────
//  src/utils/database.js
//  Firestore okuma / yazma operasyonları
//
//  Koleksiyon yapısı:
//    users/{uid}                → profil + toplam istatistikler
//    users/{uid}/sessions/{id}  → her aktivite oturumu
//    users/{uid}/daily/{YYYY-MM-DD} → günlük özet
//    leaderboard/{uid}          → genel sıralama (public)
//    monthly_winner/{YYYY-MM}   → aylık kazanan
// ─────────────────────────────────────────────────────────────

import {
  addDoc,
  collection,
  doc, getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc, updateDoc
} from 'firebase/firestore';
import { db } from '../src/config/firebase';

// ── Kullanıcı profili ─────────────────────────────────────────
import { auth } from './firebase.js'; // Kendi dosyanı import ediyorsun

// Kullanıcı her puan kazandığında bunu çağıracağız
export const puanEkle = async (eklenecekPuan) => {
  try {
    const user = auth.currentUser;
    if (!user) return console.log("Giriş yapmış kullanıcı yok!");

    const userRef = doc(db, "users", user.uid);
    
    // Doküman var mı kontrol et (İlk kez puan alıyorsa döküman yaratır)
    const docSnap = await getDoc(userRef);
    
    if (docSnap.exists()) {
      await updateDoc(userRef, {
        puan: increment(eklenecekPuan)
      });
    } else {
      // Yeni kullanıcı için ilk kayıt
      await setDoc(userRef, {
        name: user.displayName || "İsimsiz Kullanıcı",
        puan: eklenecekPuan,
        co2_tasarruf: 0
      });
    }
    console.log("Puan güncellendi!");
  } catch (error) {
    console.error("Hata:", error);
  }
};

export async function createUserProfile(uid, displayName, email) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid,
      displayName,
      email,
      totalScore:      0,
      totalCO2Saved:   0,
      totalDistanceKm: 0,
      totalSessions:   0,
      currentStreak:   0,
      lastActiveDate:  null,
      createdAt:       serverTimestamp(),
    });
    // Leaderboard'a da ekle
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      displayName,
      totalScore:    0,
      totalCO2Saved: 0,
      updatedAt:     serverTimestamp(),
    });
  }
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

// ── Oturum kaydetme ───────────────────────────────────────────

export async function saveSession(uid, session) {
  // 1) Oturumu alt koleksiyona ekle
  await addDoc(collection(db, 'users', uid, 'sessions'), {
    ...session,
    createdAt: serverTimestamp(),
  });

  // 2) Kullanıcı toplamlarını güncelle
  await updateDoc(doc(db, 'users', uid), {
    totalScore:      increment(session.score),
    totalCO2Saved:   increment(session.co2Saved),
    totalDistanceKm: increment(session.distanceKm),
    totalSessions:   increment(1),
    lastActiveDate:  new Date().toISOString().slice(0, 10),
  });

  // 3) Leaderboard'u güncelle
  await updateDoc(doc(db, 'leaderboard', uid), {
    totalScore:    increment(session.score),
    totalCO2Saved: increment(session.co2Saved),
    updatedAt:     serverTimestamp(),
  });

  // 4) Günlük özeti güncelle
  await saveDailySummary(uid, session);

  // 5) Aylık kazanan kontrolü
  await checkMonthlyWinner(uid);
}/*
export async function saveSession(uid, session) {
  // 1) Oturumu alt koleksiyona ekle
  await addDoc(collection(db, 'users', uid, 'sessions'), {
    ...session,
    createdAt: serverTimestamp(),
  });

  // 2) Kullanıcı toplamlarını güncelle
  await updateDoc(doc(db, 'users', uid), {
    totalScore:      increment(session.score),
    totalCO2Saved:   increment(session.co2Saved),
    totalDistanceKm: increment(session.distanceKm),
    totalSessions:   increment(1),
    lastActiveDate:  new Date().toISOString().slice(0, 10),
  });

  // 3) Leaderboard — doküman yoksa setDoc, varsa updateDoc
  const lbRef = doc(db, 'leaderboard', uid);
  const lbSnap = await getDoc(lbRef);
  
  if (!lbSnap.exists()) {
    // Doküman hiç oluşturulmamış, sıfırdan yaz
    const userSnap = await getDoc(doc(db, 'users', uid));
    const userData = userSnap.data();
    await setDoc(lbRef, {
      uid,
      displayName:   userData?.displayName || 'Kullanıcı',
      totalScore:    session.score,
      totalCO2Saved: session.co2Saved,
      updatedAt:     serverTimestamp(),
    });
  } else {
    await updateDoc(lbRef, {
      totalScore:    increment(session.score),
      totalCO2Saved: increment(session.co2Saved),
      updatedAt:     serverTimestamp(),
    });
  }

  // 4) Günlük özet ve aylık kazanan
  await saveDailySummary(uid, session);
  await checkMonthlyWinner(uid);
}*/

// ── Günlük özet ───────────────────────────────────────────────

async function saveDailySummary(uid, session) {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const ref   = doc(db, 'users', uid, 'daily', today);
  const snap  = await getDoc(ref);

  if (snap.exists()) {
    await updateDoc(ref, {
      score:      increment(session.score),
      co2Saved:   increment(session.co2Saved),
      distanceKm: increment(session.distanceKm),
      sessions:   increment(1),
    });
  } else {
    await setDoc(ref, {
      date:       today,
      score:      session.score,
      co2Saved:   session.co2Saved,
      distanceKm: session.distanceKm,
      sessions:   1,
      goalReached:       false,
      weeklyGoalReached: false,
    });
  }
}

export async function getDailySummary(uid, date) {
  const today = date || new Date().toISOString().slice(0, 10);
  const snap  = await getDoc(doc(db, 'users', uid, 'daily', today));
  return snap.exists() ? snap.data() : null;
}

// ── Rozet güncelleme ──────────────────────────────────────────

export async function updateBadges(uid, badgeIds) {
  await updateDoc(doc(db, 'users', uid), { badges: badgeIds });
  await updateDoc(doc(db, 'leaderboard', uid), { badges: badgeIds });
}

// ── Leaderboard ───────────────────────────────────────────────

export async function getLeaderboard(topN = 50) {
  const q    = query(
    collection(db, 'leaderboard'),
    orderBy('totalScore', 'desc'),
    limit(topN)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d, i) => ({ rank: i + 1, ...d.data() }));
}

// ── Aylık kazanan ─────────────────────────────────────────────

async function checkMonthlyWinner(uid) {
  const month = new Date().toISOString().slice(0, 7); // YYYY-MM
  const ref   = doc(db, 'monthly_winner', month);
  const snap  = await getDoc(ref);

  const userSnap = await getDoc(doc(db, 'leaderboard', uid));
  if (!userSnap.exists()) return;

  const user = userSnap.data();

  if (!snap.exists()) {
    // İlk kayıt
    await setDoc(ref, {
      month,
      uid,
      displayName: user.displayName,
      score:       user.totalScore,
      treePlanted: false,
      updatedAt:   serverTimestamp(),
    });
  } else {
    const current = snap.data();
    if (user.totalScore > (current.score || 0)) {
      await updateDoc(ref, {
        uid,
        displayName: user.displayName,
        score:       user.totalScore,
        updatedAt:   serverTimestamp(),
      });
    }
  }
}

export async function getMonthlyWinner(month) {
  const m    = month || new Date().toISOString().slice(0, 7);
  const snap = await getDoc(doc(db, 'monthly_winner', m));
  return snap.exists() ? snap.data() : null;
}

// ── Streak güncelleme ─────────────────────────────────────────

export async function updateStreak(uid) {
  const profile = await getUserProfile(uid);
  if (!profile) return 0;

  const today     = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  let newStreak = 1;
  if (profile.lastActiveDate === yesterday) {
    newStreak = (profile.currentStreak || 0) + 1;
  } else if (profile.lastActiveDate === today) {
    newStreak = profile.currentStreak || 1;
  }

  await updateDoc(doc(db, 'users', uid), { currentStreak: newStreak });
  return newStreak;
}
