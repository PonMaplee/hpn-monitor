# DECISIONS: HPN Monitor

Alasan keputusan teknis. Perubahan keputusan dicatat di sini lewat pull request.

## Stack

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Framework | Vite SPA (bukan Next.js) | Cukup untuk dashboard; deploy Vercel sederhana; tidak butuh server rendering |
| Bahasa | TypeScript | Tipe membantu tim 4 orang dan mencegah bentrok antarmuka |
| Styling | Tailwind CSS v4 | Cepat, konsisten, tanpa file CSS besar |
| Routing | react-router-dom v7 | Routing SPA standar, `MemoryRouter` mudah diuji |
| Database | Supabase (Postgres), bukan MongoDB | Data harga relasional + time-series; RLS dan Auth bawaan |
| Demo Big Data | MongoDB lokal di `database/mongodb/`, di luar aplikasi | UAS butuh 1 juta dokumen dan demo indeks. Layar tetap lewat Supabase. Harga di MongoDB simulasi (`sumber: "data simulasi"`). Driver `mongodb` hanya di `package.json` folder itu |
| Lint | oxlint (bukan ESLint) | Lebih cepat, konfigurasi minimal |
| Test | Vitest (bukan Jest) | Native Vite, konfigurasi sama dengan `vite.config.ts` |
| Auth | Supabase Auth | Satu sumber untuk auth dan RLS |

## Data

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Sumber data awal | Mock `src/mocks/harga.ts` | Supabase belum siap; layar bisa jalan lebih dulu |
| Fallback | `api.ts` memakai mock bila env kosong | Tidak gagal saat belum dikonfigurasi |
| Harga | `number` rupiah | Integer, tidak ada masalah float |
| Tanggal | string `YYYY-MM-DD` | Sederhana, sesuai tipe `date` di Postgres |
| Hak tulis | Tabel `profil` dengan peran `admin`/`petugas`, bukan sekadar "user login" | Akun yang terdaftar tanpa profil tidak bisa menulis; PRD membedakan petugas (input harga) dan admin (kelola master) |
| `pasar_id` | Opsional di `harga_harian` | Banyak sumber data hanya memberi rata-rata provinsi; kalau diisi, pasar dikunci ke provinsi yang sama |
| Batas "masa depan" | Tanggal zona WIT | Zona paling timur, supaya input dari Papua tidak ditolak |
| Uji schema | PGlite (Postgres WASM) di Vitest | Menguji RLS di CI tanpa Docker dan tanpa menyentuh database produksi |

## Visualisasi

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Grafik | Recharts (diusulkan, tiket #7) | Umum dipakai dengan React, cukup untuk grafik garis |
| Peta | Leaflet + GeoJSON provinsi (diusulkan, tiket #10) | Ringan, tidak butuh API key |

Kedua keputusan visualisasi final ditetapkan saat tiket #7 dan #10 dikerjakan; alternatifnya dicatat di tiket.

## Alur kerja

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Review | Bot reviewer + konfirmasi admin | `main` terproteksi, kualitas dijaga mesin dan manusia |
| Tiket | Issue berlabel `ticket`, `Depends-on` lintas anggota, dibuka otomatis workflow Buka Tiket | Anggota saling menunggu sehingga saling mendorong; satu PR aktif per orang |
| Guard | Workflow GitHub Actions | Menegakkan kepemilikan tiket dan label secara otomatis |
