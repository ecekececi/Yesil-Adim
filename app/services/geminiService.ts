const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? "";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

export interface RouteInfo {
  startAddress: string;
  endAddress: string;
  distanceKm: number;
  selectedMode: "car" | "transit" | "bike" | "walk";
  carbonKg: number;
  durationMinutes: number;
  departureTime: string;
}

// ── Sabit sistem promptu — istediğin gibi düzenle ─────────────────────────
const SYSTEM_PROMPT = `
Sen Yeşil Adım uygulamasının yapay zeka asistanısın.
Görevin: Kullanıcının seçtiği ulaşım moduna göre kısa, samimi ve motive edici 
bir çevre dostu öneri üretmek.

Kurallar:
- Maksimum 3 cümle yaz
- Her seferinde farklı bir öneri üret
- Türkçe yaz
- Pozitif ve enerjik bir dil kullan
- Somut bir çevre veya sağlık faydası belirt
- Başlık, liste veya emoji kullanma
- Sadece öneri metnini yaz, başka hiçbir şey yazma
`;

export async function getGreenSuggestion(info: RouteInfo): Promise<string> {
  const modeLabels: Record<string, string> = {
    car: "Araç",
    transit: "Toplu Taşıma",
    bike: "Bisiklet",
    walk: "Yürüyüş",
  };

  // Her seferinde farklı öneri için rastgele tohum
  const randomSeed = Math.floor(Math.random() * 1000);

  const userPrompt = `
Kullanıcı bilgileri:
- Güzergah: ${info.startAddress} → ${info.endAddress}
- Mesafe: ${info.distanceKm.toFixed(1)} km
- Seçilen ulaşım: ${modeLabels[info.selectedMode]}
- Karbon salınımı: ${info.carbonKg} kg CO₂
- Süre: ${info.durationMinutes} dakika
- Çıkış saati: ${info.departureTime}
- Tohum: ${randomSeed}

Yukarıdaki bilgilere göre kişiselleştirilmiş bir yeşil öneri yaz.
  `.trim();

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.95, // Yüksek = her seferinde farklı sonuç
        maxOutputTokens: 200,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("Gemini hata:", err);
    throw new Error(`Gemini API hatası: ${response.status}`);
  }

  const data = await response.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return text.trim();
}
