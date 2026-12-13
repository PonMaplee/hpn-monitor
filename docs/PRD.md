# PRD: HPN Monitor (Monitoring Harga Pangan Nasional)

Versi 1.0 · Desember 2026 · React + Vite + TypeScript + Tailwind, Supabase

## 1. Ringkasan

Aplikasi web untuk memantau harga pangan pokok di seluruh provinsi Indonesia. Publik bisa melihat harga rata-rata nasional, perbandingan antardaerah, peta sebaran, dan tren dari waktu ke waktu. Petugas yang login bisa memasukkan dan mengimpor data harga, sedangkan admin mengelola komoditas dan pasar.

Masalah yang diselesaikan: data harga pangan tersebar dan sulit dibandingkan antardaerah; masyarakat dan pengambil keputusan tidak punya satu tempat untuk melihat harga terkini dan perubahannya.

## 2. Tujuan dan ukuran

| Tujuan | Ukuran |
|---|---|
| Harga terkini bisa dilihat siapa pun tanpa login | Halaman dashboard menampilkan harga rata-rata nasional per komoditas |
| Perbandingan antardaerah jelas | Tabel dan peta harga per provinsi tersedia |
| Tren bisa dilacak | Grafik harga per komoditas dari waktu ke waktu |
| Petugas bisa memperbarui data | Input manual dan import CSV tersedia untuk user login |
| Lonjakan harga cepat terlihat | Peringatan otomatis saat kenaikan melewati batas |

## 3. Pengguna

| Peran | Siapa | Yang dikerjakan |
|---|---|---|
| Publik | Siapa pun tanpa login | Lihat dashboard, tabel provinsi, peta, detail komoditas, unduh CSV |
| Petugas | User yang login | Input harga harian, import data CSV |
| Admin | User yang login dengan hak kelola | Kelola komoditas dan pasar, melihat peringatan lonjakan |

Data hanya bisa ditulis oleh user yang login. Publik hanya membaca (RLS SELECT). Detail hak akses ada di `docs/DATA-MODEL.md`.

## 4. Lingkup

### 4.1 Halaman publik

| Halaman | Isi | Tiket |
|---|---|---|
| Dashboard (`/`) | Kartu harga rata-rata nasional per komoditas, persentase naik/turun, grafik tren, banner lonjakan | #6, #7, #16 |
| Provinsi (`/provinsi`) | Tabel provinsi × komoditas, peta sebaran, filter | #9, #10 |
| Detail komoditas (`/komoditas/:id`) | Harga rata-rata/tertinggi/terendah, daftar harga per provinsi, tombol export | #11 |

### 4.2 Halaman petugas/admin (login)

| Halaman | Isi | Tiket |
|---|---|---|
| Login (`/login`) | Email + password (Supabase Auth) | #3 |
| Input (`/input`) | Form harga harian: komoditas, provinsi, pasar, tanggal, harga | #13 |
| Kelola (`/kelola`) | Tambah/ubah/hapus komoditas dan pasar | #14 |
| Import (`/kelola` atau halaman sendiri) | Upload CSV dengan preview dan validasi | #15 |

### 4.3 Fondasi

| Bagian | Isi | Tiket |
|---|---|---|
| Database | Schema Supabase: `komoditas`, `provinsi`, `pasar`, `harga_harian` + RLS | #1 |
| Seed & koneksi | 38 provinsi, komoditas pokok, fungsi `src/lib/api.ts` | #2 |
| Layout | Navbar, footer, routing, halaman 404 | #5 |
| Deploy | Vercel + SPA routing + CI | #4 |

### 4.4 Di luar lingkup

Autentikasi selain Supabase Auth, aplikasi mobile, notifikasi push, multi-bahasa. Tidak dikerjakan.

## 5. Alur utama

**Lihat harga.** Buka `/` → lihat kartu rata-rata nasional → pilih komoditas → grafik tren → klik ke detail komoditas.

**Bandingkan daerah.** Buka `/provinsi` → filter provinsi/komoditas/tanggal → lihat tabel dan peta → klik provinsi untuk detail.

**Petugas input.** Login → `/input` → isi form → simpan → harga tampil di dashboard.

**Petugas import.** Login → upload CSV → periksa preview → simpan baris yang valid.

**Admin kelola.** Login → `/kelola` → tambah/ubah/hapus komoditas atau pasar.

## 6. Aturan bisnis

| ID | Aturan |
|---|---|
| BR-01 | Harga wajib lebih dari 0 dan disimpan sebagai `number` rupiah |
| BR-02 | Tanggal tidak boleh di masa depan |
| BR-03 | Nama komoditas dan pasar tidak boleh kosong atau duplikat |
| BR-04 | Publik hanya boleh membaca (SELECT); tulis hanya user login |
| BR-05 | Lonjakan dihitung membandingkan harga hari ini dengan 7 hari sebelumnya; default naik lebih dari 10% |
| BR-06 | Import CSV menandai baris tidak valid beserta alasannya, tidak menggagalkan seluruh file |

## 7. Kebutuhan fungsional

Detail setiap fitur, termasuk acceptance checklist, ada di tiket GitHub (label `ticket`). Ringkasan per halaman ada di bagian 4. Peta tiket lengkap ada di `docs/BACKLOG.md`.

## 8. Data

Skema tabel, relasi, dan RLS ada di `docs/DATA-MODEL.md`. Tipe TypeScript dan fungsi akses data ada di `docs/CONTRACT.md`. Keduanya sumber kebenaran, bukan dokumen ini.

## 9. Kebutuhan non-fungsional

| ID | Kebutuhan |
|---|---|
| NFR-01 | `npm run lint`, `npm test`, `npm run build` lulus di CI |
| NFR-02 | Aplikasi ter-deploy di Vercel dan bisa diakses publik |
| NFR-03 | SPA routing tetap jalan saat refresh (rewrite di Vercel) |
| NFR-04 | Responsif di mobile (layout dan navbar) |
| NFR-05 | Tidak ada kredensial di repo (pakai `.env`) |

## 10. Arsitektur

Alur data: komponen React → `src/lib/api.ts` → Supabase (atau `src/mocks/harga.ts` saat Supabase belum siap). Detail ada di `docs/ARCHITECTURE.md`.

## 11. Pembagian kerja

Empat orang, satu peran. Setiap orang punya 4 tiket. Sebagian tiket menunggu tiket anggota lain (lihat `docs/BACKLOG.md`).

| Member | Peran | Tiket |
|---|---|---|
| PonMaplee | Database & integrasi | #1, #2, #3, #4 |
| PutuSatria-hash | Dashboard | #5, #6, #7, #8 |
| Buxzxyyy | Data per wilayah | #9, #10, #11, #12 |
| ambakesava | Input data & admin | #13, #14, #15, #16 |

Aturan kerja dan alur review ada di `CONTRIBUTING.md` dan `docs/team/REVIEW-GATE.md`.

## 12. Risiko

| Risiko | Penanganan |
|---|---|
| Data Supabase belum siap di awal | Fallback `src/mocks/harga.ts` sampai tiket #1 dan #2 selesai |
| Bentrok mengubah file bersama | Area file per orang di `AGENTS.md` |
| Peta butuh GeoJSON provinsi | Dicatat sebagai keputusan di `docs/DECISIONS.md`, dikerjakan di tiket #10 |

## 13. Kriteria selesai

- Dashboard, provinsi, detail komoditas, input, kelola, dan login berjalan.
- Publik bisa membaca harga tanpa login; tulis hanya user login.
- Input manual dan import CSV memperbarui data.
- Peta dan grafik menampilkan data yang sama dengan tabel.
- `npm run lint`, `npm test`, `npm run build` lulus, dan aplikasi ter-deploy.
