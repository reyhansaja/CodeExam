# Backend REST API Code Review & Plagiarism Checker

Dokumentasi ini menjelaskan konfigurasi, instalasi, skema database, dan rincian endpoint API untuk backend platform **Code Review Mahasiswa**. Backend ini dibuat menggunakan **Node.js (Express)**, database **PostgreSQL (Sequelize ORM)**, dan **Gemini AI API**.

---

## Daftar Isi
1. [Fitur Utama](#fitur-utama)
2. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
3. [Instalasi dan Konfigurasi](#instalasi-dan-konfigurasi)
4. [Skema Database](#skema-database)
5. [Spesifikasi API Endpoints](#spesifikasi-api-endpoints)
6. [Mekanisme Deteksi Plagiarisme](#mekanisme-deteksi-plagiarisme)
7. [Integrasi Gemini AI & Ulasan Kode](#integrasi-gemini-ai--ulasan-kode)

---

## Fitur Utama
* **Autentikasi Mahasiswa**: Pendaftaran akun dengan form biodata lengkap mahasiswa dan login berbasis JWT Token.
* **Unggah Kode Fleksibel**: Mendukung unggahan berkas kode satuan (seperti `.js`, `.py`, `.java`, dll.) serta berkas arsip `.zip` yang diekstrak secara otomatis.
* **Analisis Kode Otomatis (Gemini AI)**: Ulasan kualitas kode, Cyclomatic Complexity, identifikasi *Code Smells*, dan peninjauan dokumentasi kode.
* **Deteksi Plagiarisme Objektif**: Membandingkan konten kode mahasiswa baru dengan basis data kode mahasiswa lain menggunakan metode N-gram Jaccard Similarity.
* **Ekspor Laporan PDF**: Pembuatan laporan PDF hasil review kode mahasiswa secara instan dan dinamis langsung di backend menggunakan `pdfkit`.

---

## Teknologi yang Digunakan
* **Runtime & Framework**: Node.js & Express.js
* **Database & ORM**: PostgreSQL & Sequelize
* **AI Engine**: SDK resmi `@google/generative-ai` (`gemini-1.5-flash`)
* **Layanan PDF**: PDFKit
* **Utilitas File**: Multer (untuk upload multipart) dan Adm-Zip (untuk ekstraksi berkas ZIP)

---

## Instalasi dan Konfigurasi

### Prasyarat
* Node.js versi 18 atau lebih baru.
* Database PostgreSQL yang sudah terpasang dan berjalan.

### Langkah Instalasi
1. Clone atau salin folder proyek backend ini ke komputer Anda.
2. Buka terminal di direktori backend dan jalankan perintah untuk menginstal dependencies:
   ```bash
   npm install
   ```
3. Ubah atau lengkapi konfigurasi variabel lingkungan di file `.env`:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=postgres
   DB_NAME=reviewcode
   JWT_SECRET=super_secret_jwt_key_code_review_app_2026
   GEMINI_API_KEY=MASUKKAN_GEMINI_API_KEY_ANDA
   ```
4. Pastikan database PostgreSQL dengan nama yang tertera di `DB_NAME` telah dibuat.
5. Jalankan server dalam mode pengembangan:
   ```bash
   npm run dev
   ```
   *Saat startup pertama kali, Sequelize akan menyinkronkan database secara otomatis dan membuat seluruh tabel yang diperlukan di PostgreSQL.*

---

## Skema Database

Sistem ini memiliki tiga tabel utama di PostgreSQL:

### 1. Tabel `Users`
Menyimpan data profil autentikasi mahasiswa:
* `id` (UUID, Primary Key)
* `nama` (String, Not Null)
* `tanggal_lahir` (Date, Not Null)
* `asal_kampus` (String, Not Null)
* `nim` (String, Not Null, Unique)
* `email` (String, Not Null, Unique)
* `password` (String, Terenkripsi bcrypt)
* `role` (String, Default: `'student'`)

### 2. Tabel `Reviews`
Menyimpan riwayat dan rangkuman hasil analisis review kode:
* `id` (UUID, Primary Key)
* `user_id` (UUID, Foreign Key ke Users)
* `filename` (String, Nama file/zip asli yang diunggah)
* `language` (String, Bahasa pemrograman pilihan)
* `nilai_akhir` (Integer, Skor total 0-100)
* `grade` (String, Nilai huruf seperti A, B+, C)
* `kompleksitas_nilai` (Integer, Cyclomatic Complexity score)
* `kompleksitas_parameter` (String, Kategori: `rendah` / `sedang` / `tinggi`)
* `kompleksitas_analisis` (Text, Ulasan detail dari AI)
* `code_smells_count` (Integer, Jumlah code smells)
* `code_smells_detail` (JSONB, Rincian baris, file, dan saran perbaikan code smells)
* `plagiarisme_persen` (Integer, Persentase plagiarisme tertinggi)
* `plagiarisme_parameter` (String, Kategori: `aman` / `menengah` / `berat`)
* `plagiarisme_detail` (JSONB, Detail kemiripan kode dengan file mahasiswa pembanding)
* `dokumentasi_persen` (Integer, Persentase kelengkapan komentar)
* `dokumentasi_detail` (JSONB, Rincian analisis dokumen dan rekomendasi AI)

### 3. Tabel `ReviewFiles`
Menyimpan salinan isi source code per berkas file kode yang diulas sebagai indeks pembanding deteksi plagiarisme di masa mendatang:
* `id` (UUID, Primary Key)
* `review_id` (UUID, Foreign Key ke Reviews)
* `user_id` (UUID, Foreign Key ke Users)
* `filepath` (String, Path file di dalam ZIP atau nama file satuan)
* `content` (Text, Konten lengkap file kode)

---

## Spesifikasi API Endpoints

### 1. Autentikasi (Tanpa Token)

#### A. Registrasi Pengguna Baru
* **Endpoint**: `POST /api/auth/register`
* **Request Body**:
  ```json
  {
    "nama": "Budi Santoso",
    "tanggal_lahir": "2002-05-15",
    "asal_kampus": "Institut Teknologi Bandung",
    "nim": "13520999",
    "email": "budi.santoso@itb.ac.id",
    "password": "password123",
    "konfirmasi_password": "password123"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "message": "Registrasi berhasil!",
    "token": "JWT_TOKEN_STRING",
    "user": {
      "id": "USER_UUID",
      "nama": "Budi Santoso",
      "email": "budi.santoso@itb.ac.id",
      "role": "student",
      "nim": "13520999"
    }
  }
  ```

#### B. Login Pengguna
* **Endpoint**: `POST /api/auth/login`
* **Request Body**:
  ```json
  {
    "email": "budi.santoso@itb.ac.id",
    "password": "password123"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "message": "Login berhasil!",
    "token": "JWT_TOKEN_STRING",
    "user": {
      "id": "USER_UUID",
      "nama": "Budi Santoso",
      "email": "budi.santoso@itb.ac.id",
      "role": "student",
      "nim": "13520999"
    }
  }
  ```

---

### 2. Review Kode (Membutuhkan Header `Authorization: Bearer <TOKEN>`)

#### A. Upload & Analisis Kode
* **Endpoint**: `POST /api/reviews/upload`
* **Content-Type**: `multipart/form-data`
* **Request Body (Multipart)**:
  * `language` (text): Pilihan bahasa pemrograman (misal: `javascript`, `python`, `cpp`).
  * `code` (file): File tunggal kode sumber atau arsip berkas format `.zip`.
* **Response (201 Created)**:
  ```json
  {
    "message": "Analisis dan review kode selesai dilakukan!",
    "review": {
      "id": "REVIEW_UUID",
      "userId": "USER_UUID",
      "filename": "sample_code.py",
      "language": "python",
      "nilaiAkhir": 91,
      "grade": "A",
      "kompleksitasNilai": 5,
      "kompleksitasParameter": "rendah",
      "kompleksitasAnalisis": "Ulasan text analisis...",
      "codeSmellsCount": 1,
      "codeSmellsDetail": [...],
      "plagiarismePersen": 0,
      "plagiarismeParameter": "aman",
      "plagiarismeDetail": {...},
      "dokumentasiPersen": 75,
      "dokumentasiDetail": {...}
    }
  }
  ```

#### B. Mengambil Riwayat Review Mahasiswa
* **Endpoint**: `GET /api/reviews/history`
* **Response (200 OK)**:
  Mengembalikan array dari objek `Review` milik mahasiswa yang terautentikasi, diurutkan dari yang terbaru.

#### C. Detail Review Kode Tertentu
* **Endpoint**: `GET /api/reviews/:id`
* **Response (200 OK)**:
  Mengembalikan data analisis lengkap dari ID review tersebut beserta profil mahasiswa pemilik kode.

#### D. Unduh Laporan PDF Hasil Review
* **Endpoint**: `GET /api/reviews/:id/download`
* **Response (200 OK)**:
  Mengembalikan file biner laporan dengan Header `Content-Type: application/pdf` yang siap diunduh otomatis oleh peramban (browser) dengan format penamaan berkas `LaporanReview_<ID>.pdf`.

---

## Mekanisme Deteksi Plagiarisme

Sistem mendeteksi tingkat plagiarisme antar-mahasiswa menggunakan tahapan:
1. **Sanitasi Kode**: Menghilangkan seluruh baris komentar (`//`, `/* */`, `#`, `""" """`) dan menghapus spasi/whitespace agar variasi penulisan spasi tidak memengaruhi hasil.
2. **N-gram Tokenization**: Memecah kode yang disanitasi menjadi potongan substring karakter sepanjang 9 karakter (9-gram).
3. **Kalkulasi Jaccard Similarity**: Menghitung rasio irisan set N-gram terhadap gabungan set N-gram milik berkas mahasiswa lain yang tersimpan di basis data `ReviewFiles`:
   $$\text{Jaccard}(A, B) = \frac{|A \cap B|}{|A \cup B|} \times 100\%$$
4. **Klasifikasi Parameter Tingkat Plagiarisme**:
   * **Aman**: Kemiripan < 20%
   * **Menengah**: Kemiripan 20% - 60%
   * **Berat**: Kemiripan > 60%

---

## Integrasi Gemini AI & Ulasan Kode

Integrasi dengan Gemini AI diimplementasikan di berkas `src/services/analyzerService.js` menggunakan model `gemini-1.5-flash`:
* **Structured Output (Schema)**: Panggilan API dikonfigurasi dengan `responseSchema` agar keluaran JSON dari AI terjamin konsisten dan langsung bersesuaian dengan tipe data yang dideklarasikan di model database.
* **Mock Fallback Analyzer**: Bila API Key Gemini tidak terpasang di file `.env`, sistem secara cerdas akan beralih menggunakan algoritma kalkulasi statistik tiruan (mock data) berbasis struktur file dan jumlah baris kode. Hal ini menjamin API server tetap berjalan normal dan dapat diuji sepenuhnya meskipun tanpa kunci API eksternal.
