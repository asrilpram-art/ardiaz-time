# ARDIAZ Time

**Train Smart. Track Progress. Achieve More.**

Aplikasi Progressive Web App (PWA) untuk pencatatan dan pemantauan latihan menggunakan empat alat olahraga produksi ARDIAZ: **ARKICK**, **ARSPEED**, **ARPUNCH**, dan **ARSHOOT**.

## Fitur Utama
- **Offline-first & Tanpa Login**: Data latihan disimpan lokal di **IndexedDB**, pengaturan (tema & pengingat) disimpan di **LocalStorage**.
- **Bottom Navigation Bar**: `Home`, `ARKICK`, `ARSPEED`, `ARPUNCH`, `ARSHOOT`.
- **Target Harian & Mingguan**:
  - **ARKICK (Harian)**: Passing (220), Shooting (30), Kontrol Lutut (10), Kontrol Kaki Luar (10), Kontrol Neymar (10), Kontrol Kaki Dalam (10), Kontrol Dada (10), Sundulan (5), Half Volley (10).
  - **ARSPEED (Mingguan, Senin–Minggu)**: Sprint Lurus 20 Meter (5), Sprint Zigzag (3) + input waktu sprint (detik).
  - **ARPUNCH (Harian)**: Tinju Lurus (50), Tinju Double (20), Tinju Sambil Duduk (50), Tinju Sambil Berlutut (50), Tinju Sambil Bergerak (50).
  - **ARSHOOT (Harian)**: Passing Kaki Dalam (30), Passing Punggung Kaki (20), Shooting (60), Freekick (20), Bola Chip (20).
- **Kombinasi Counter `+` / `-` & Input Manual**, penyimpanan per sesi (misal pagi & sore terpisah namun total terakumulasi).
- **Home Dashboard**: KPI ringkas, progress setiap alat, grafik Chart.js (7 hari terakhir, perbandingan 4 alat, tren mingguan/bulanan).
- **Kalender Latihan Bulanan Interaktif** (abu-abu, biru, hijau) dengan detail harian.
- **Achievement System** (7 badge otomatis) & **Analitik Performa**.
- **Pengingat Harian & Motivasi**, **Light Mode / Dark Mode**, serta **Ekspor CSV / Ekspor & Impor JSON**.

## Struktur Folder
```text
ardiaz-time-pwa/
├── index.html
├── styles.css
├── app.js
├── manifest.webmanifest
├── sw.js
├── README.md
└── assets/
    ├── arkick.svg
    ├── arspeed.svg
    ├── arpunch.svg
    ├── arshoot.svg
    ├── icon-192.svg
    └── icon-512.svg
```

## Cara Mengganti Foto Produk Asli
Ganti file placeholder di dalam folder `assets/` dengan foto asli produk Anda (disarankan format `.jpg` atau `.webp` dengan nama file yang sama, atau sesuaikan path `image:` di `app.js`).

## Cara Menjalankan Secara Lokal
Service Worker dan PWA membutuhkan **localhost** atau **HTTPS** (jangan dibuka langsung dengan `file://`).
1. **Python (tercepat):**
   ```bash
   cd ardiaz-time-pwa
   python -m http.server 8080
   ```
   Lalu buka `http://localhost:8080` di browser.
2. **VS Code Live Server:** Buka folder di VS Code, klik kanan `index.html` → **Open with Live Server**.

## Cara Deploy & Install di HP / PC
1. Upload seluruh isi folder `ardiaz-time-pwa` ke **Netlify Drop** (`https://app.netlify.com/drop`) atau **GitHub Pages** agar otomatis mendapatkan **HTTPS**.
2. Buka link HTTPS tersebut:
   - **Android (Chrome):** Menu `⋮` → **Install app** / **Tambahkan ke layar utama**.
   - **iPhone / iPad (Safari):** Ketuk **Share** → **Add to Home Screen**.
   - **Windows / PC (Chrome / Edge):** Klik tombol **Install** di header aplikasi atau ikon install di bilah alamat browser.
