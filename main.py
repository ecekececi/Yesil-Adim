import os
import google.generativeai as genai
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# 1. API YAPILANDIRMASI
# Gemini 2.0 Flash modelini kullanıyoruz
API_KEY = "AIzaSyAGeBr5ct1Vvy78DWequQqDQr1qUEidtu4" 
genai.configure(api_key=API_KEY)

# Model adını dökümana göre en güncel haliyle güncelledik
model = genai.GenerativeModel('gemini-2.0-flash')

app = FastAPI()

# 2. CORS AYARLARI (Web testi için kritik)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RouteData(BaseModel):
    origin: str
    destination: str
    transport_mode: str
    carbon_amount: float

@app.post("/get-ai-advice")
async def get_advice(data: RouteData):
    try:
        # Terminale bilgi basalım
        print(f"İstek İşleniyor: {data.transport_mode} ile {data.origin} -> {data.destination}")
        
        # Yeni dökümana uygun prompt yapısı
        prompt = (
            f"Sen bir sürdürülebilirlik uzmanısın. Kullanıcı {data.origin} noktasından "
            f"{data.destination} noktasına {data.transport_mode} kullanarak gidiyor. "
            f"Bu yolculuk {data.carbon_amount} gram CO2 salınımı demek. "
            f"Kısaca (en fazla 2 cümle) motive edici ve çevreci bir öneri ver."
        )
        
        response = model.generate_content(prompt)
        
        # Eğer Gemini'den boş cevap dönerse kontrol edelim
        if response.text:
            return {"advice": response.text}
        else:
            return {"advice": "Harika bir tercih! Doğayı koruduğun için teşekkürler."}

    except Exception as e:
        print(f"Gemini API Hatası: {str(e)}")
        return {"advice": "Yapay zeka şu an öneri oluşturamıyor, ancak tercihin çok çevreci!"}

if __name__ == "__main__":
    import uvicorn
    # Web tarayıcı testi için 127.0.0.1 üzerinde 8000 portunda çalıştırıyoruz
    uvicorn.run(app, host="127.0.0.1", port=8000)