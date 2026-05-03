# 🌱 Yeşil Adım
Sunum linki
https://docs.google.com/presentation/d/1_-Hb2y5wz74Qk83Nz6SBwBi72yMwi_7F/edit?usp=sharing&ouid=112199588649649525364&rtpof=true&sd=true

demo linki
https://drive.google.com/file/d/1Mpz5w0xWDtTWS352FRRvQmEumvyCi8Ax/view?usp=sharing

> Her adım dünyayı değiştirir.

Kullanıcıların günlük ulaşım tercihlerini takip etmelerine, karbon tasarruflarını hesaplamalarına ve sosyal rekabet ile motive olmalarına olanak tanıyan sürdürülebilirlik platformu.

---

## ✨ Özellikler

- 🔐 Firebase Authentication ile güvenli giriş/kayıt
- 🗺️ Harita üzerinde akıllı rota planlama
- 🌿 4 ulaşım modu için CO₂ karşılaştırması
- 🤖 Google Gemini AI ile kişisel yeşil öneri
- 🏆 leaderboard (Firestore)
- 📱 Web + iOS + Android (Expo)

---

## 🛠️ Teknolojiler

Expo React Native TypeScript Firebase Auth Cloud Firestore Gemini AI Leaflet.js OpenStreetMap OSRM

---

## 🚀 Kurulum

bash
git clone https://github.com/kullanici-adi/yesil-adim.git
cd yesil-adim
npm install


.env dosyası oluştur:
env
EXPO_PUBLIC_GEMINI_API_KEY=gemini_api_key


config/firebase.js dosyasına Firebase bilgilerini gir, ardından:

bash
npx expo start --web


---

## 🌿 CO₂ Hesaplama

EEA (Avrupa Çevre Ajansı) emisyon faktörleri kullanılmıştır:

| Mod | CO₂ |
|-----|-----|
| 🚗 Araç | 170 g/km |
| 🚌 Toplu Taşıma | 68 g/km |
| 🚴 Bisiklet | 0 g/km |
| 🚶 Yürüyüş | 0 g/km |

---

## 👥 Ekip
Bahar Erol,Ece Keçeci,Sena Altıntop

---

<div align="center">
  <strong>🌍 Türkiye'deki her adım fark yaratır</strong>
</div>
