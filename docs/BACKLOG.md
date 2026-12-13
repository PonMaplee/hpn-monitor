# BACKLOG: HPN Monitor

Daftar 16 tiket, dikelompokkan per anggota. Tiket saling bergantung **lintas anggota**: `Depends-on` bisa menunjuk tiket orang lain. Ketergantungan lintas anggota dicetak **tebal**.

Label tiket: `blocked` → `ready` → `in-progress` → `done`. Satu anggota boleh punya beberapa tiket `ready`, tapi hanya satu PR terbuka. Sumber daftar: `tickets/tickets.json` dan GitHub Issues berlabel `ticket`.

## PonMaplee: Database & integrasi

| # | Tiket | Depends-on |
|---|---|---|
| 1 | Setup Supabase dan schema database | - |
| 2 | Seed data dan koneksi Supabase ke React | #1 |
| 3 | Login admin dan petugas (Supabase Auth) | #1 |
| 4 | Deploy ke Vercel dan rapikan CI | #3, **#8, #12, #16** |

## PutuSatria-hash: Dashboard

| # | Tiket | Depends-on |
|---|---|---|
| 5 | Layout, navbar, dan routing | - |
| 6 | Dashboard ringkasan harga nasional | #5, **#2** |
| 7 | Grafik tren harga | #6 |
| 8 | Filter komoditas, provinsi, dan rentang tanggal | #7 |

## Buxzxyyy: Data per wilayah

| # | Tiket | Depends-on |
|---|---|---|
| 9 | Tabel harga per provinsi | - |
| 10 | Peta sebaran harga | #9 |
| 11 | Halaman detail komoditas | #9, **#6** |
| 12 | Export data ke CSV | #11 |

## ambakesava: Input data & admin

| # | Tiket | Depends-on |
|---|---|---|
| 13 | Form input harga harian | - |
| 14 | Kelola komoditas dan pasar | #13, **#3** |
| 15 | Import data harga dari CSV | #14, **#12** |
| 16 | Peringatan lonjakan harga | #15, **#6** |

## Cara membaca status

- `ready`: semua prasyarat sudah selesai, boleh dikerjakan.
- `in-progress`: sudah ada pull request.
- `blocked`: masih ada tiket `Depends-on` yang belum ditutup.
- `done`: selesai dan di-merge.

Workflow **Buka Tiket** (`.github/workflows/unblock-tickets.yml`) jalan setiap tiket ditutup: semua tiket yang prasyaratnya sudah lengkap otomatis jadi `ready` dan pemiliknya di-mention. Jangan mengubah label sendiri.

## Jalur kritis

Keempat anggota mulai bersamaan di #1, #5, #9, #13. Tiket yang paling banyak ditunggu orang lain: **#2** (membuka #6), **#6** (membuka #11 dan #16), **#3** (membuka #14), dan **#12** (membuka #15). Kalau tiketmu sedang ditunggu orang lain, dahulukan tiket itu.
