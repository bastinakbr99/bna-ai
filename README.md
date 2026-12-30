# BNA AI — All-in-One Cloud AI Hub

Proyek Akhir Cloud Computing 2026 oleh **Bastin Ni'am Akbar**.  
Dibangun menggunakan **Next.js (App Router + TypeScript + Tailwind CSS)** dengan arsitektur serverless API Routes dan integrasi multi-provider AI gratis (tanpa login, riwayat chat tersimpan lokal).

- **Live Demo**: https://bna-ai.vercel.app
- **Health Check API**: https://bna-ai.vercel.app/api/health

## 8 Skill AI yang Tersedia

1. **Chatbot LLM (Wajib)** — Mendukung model Groq (GPT-OSS 120B / GPT-OSS 20B / Qwen 3.8 27B) dan Google Gemini (Gemini 3.8 Flash / 3.5 Flash Lite), lengkap dengan **riwayat percakapan otomatis (`localStorage`)** dan format Markdown.
2. **Audio to Text** — Transkripsi file audio (MP3, WAV, M4A, OGG, WEBM) maupun **rekam langsung dari mikrofon** via Groq Whisper (`whisper-large-v3-turbo`) dengan fallback Gemini Audio.
3. **Text to Audio** — Konversi teks menjadi suara **Neural TTS (MP3)** multi-bahasa (Indonesia, Inggris, Jepang, Korea, Arab, Mandarin) gratis tanpa API key menggunakan Microsoft Edge Neural TTS + fallback Web Speech API.
4. **Translate Multi Language** — Terjemahan 19+ bahasa (termasuk Bahasa Jawa & Sunda) dengan auto-detect bahasa sumber, tombol tukar bahasa, pilihan gaya bahasa (Natural, Formal, Santai, Akademis), dan fitur dengar hasil.
5. **Image to Text** — Ekstraksi teks dari gambar (**OCR**), deskripsi visual detail, dan tanya-jawab gambar menggunakan Gemini Vision / Groq Llama 4 Vision.
6. **Text to Image** — Membuat gambar dari teks Bahasa Indonesia/Inggris (dengan *Auto Prompt Enhancer ID → EN*), pilihan 6 gaya visual & rasio aspek, gratis via Pollinations.ai (Flux) + opsional Hugging Face FLUX.
7. **Auto Caption (2 Mode Lengkap)**:
   - **Caption Gambar**: Membuat 3 variasi caption siap posting untuk Instagram, TikTok, LinkedIn, X/Twitter + hashtag & Alt-Text.
   - **Subtitle Audio/Video**: Membuat subtitle ber-timestamp otomatis dan bisa diunduh dalam format **`.SRT`** dan **`.VTT`**.
8. **Chat with PDF / Dokumen** — Unggah file PDF, TXT, Markdown, atau CSV (jurnal, modul kuliah, laporan) untuk diringkas dan ditanya-jawab langsung berdasarkan isi dokumennya.

---

## Cara Mendapatkan API Key Gratis (2 Menit)

Kamu cukup menyiapkan **1 atau 2 API key gratis** (tanpa kartu kredit):

### 1. Groq API Key *(Sangat disarankan — gratis & super cepat)*
1. Buka [https://console.groq.com/keys](https://console.groq.com/keys) dan login dengan akun Google/GitHub.
2. Klik **Create API Key**, beri nama `bna-ai`, lalu salin key-nya.
3. Tempel ke `GROQ_API_KEY=` di file `.env.local`.

### 2. Google Gemini API Key *(Gratis — sangat bagus untuk Vision/OCR & Chatbot)*
1. Buka [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey) dan login dengan akun Google.
2. Klik **Create API key**, lalu salin key-nya.
3. Tempel ke `GEMINI_API_KEY=` di file `.env.local`.

### 3. Hugging Face Token *(Opsional)*
- Hanya jika ingin memakai engine tambahan FLUX.1-schnell untuk Text to Image. Default-nya **Pollinations.ai** sudah langsung berjalan gratis tanpa API key.

---

## Cara Menjalankan di Lokal

```bash
# 1. Masuk ke folder proyek
cd bna-ai

# 2. Instal dependensi (jika belum)
npm install

# 3. Isi GROQ_API_KEY dan/atau GEMINI_API_KEY di file .env.local

# 4. Jalankan server development
npm run dev
```

Buka browser di [http://localhost:3000](http://localhost:3000).

---

## Cara Menjalankan dengan Docker Compose

Pastikan file `.env.local` sudah diisi `GROQ_API_KEY` dan/atau `GEMINI_API_KEY`, lalu jalankan:

```bash
# Bangun image & jalankan container BNA AI (port 3000)
docker compose up -d --build

# Cek status & healthcheck container
docker compose ps
```

Akses aplikasi di [http://localhost:3000](http://localhost:3000) dan cek health endpoint di [http://localhost:3000/api/health](http://localhost:3000/api/health).

---

## Cara Deploy Gratis ke Cloud (Vercel)

1. Push folder proyek `bna-ai` ke repository **GitHub** kamu (file `.env.local` otomatis diabaikan oleh `.gitignore` sehingga API key aman).
2. Buka [https://vercel.com](https://vercel.com) → **Add New Project** → pilih repo `bna-ai`.
3. Pada bagian **Environment Variables**, tambahkan:
   - `GROQ_API_KEY` = *(API key Groq kamu)*
   - `GEMINI_API_KEY` = *(API key Gemini kamu)*
4. Klik **Deploy**. Dalam ~1 menit aplikasi **BNA AI** langsung online dengan URL HTTPS gratis!
