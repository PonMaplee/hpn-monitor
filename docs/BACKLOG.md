# BACKLOG: HPN Monitor

Daftar 16 tiket, dikelompokkan per anggota. Setiap anggota punya 4 tiket berantai: tiket berikut menunggu tiket sebelumnya selesai (`Depends-on`).

Label tiket: `blocked` → `ready` → `in-progress` → `done`. Satu tiket aktif per orang. Sumber daftar: `tickets/tickets.json` dan GitHub Issues berlabel `ticket`.

## PonMaplee — Database & integrasi

| # | Tiket | Depends-on |
|---|---|---|
| 1 | Setup Supabase dan schema database | — |
| 2 | Seed data dan koneksi Supabase ke React | #1 |
| 3 | Login admin dan petugas (Supabase Auth) | #2 |
| 4 | Deploy ke Vercel dan rapikan CI | #3 |

## PutuSatria-hash — Dashboard

| # | Tiket | Depends-on |
|---|---|---|
| 5 | Layout, navbar, dan routing | — |
| 6 | Dashboard ringkasan harga nasional | #5 |
| 7 | Grafik tren harga | #6 |
| 8 | Filter komoditas, provinsi, dan rentang tanggal | #7 |

## Buxzxyyy — Data per wilayah

| # | Tiket | Depends-on |
|---|---|---|
| 9 | Tabel harga per provinsi | — |
| 10 | Peta sebaran harga | #9 |
| 11 | Halaman detail komoditas | #10 |
| 12 | Export data ke CSV | #11 |

## ambakesava — Input data & admin

| # | Tiket | Depends-on |
|---|---|---|
| 13 | Form input harga harian | — |
| 14 | Kelola komoditas dan pasar | #13 |
| 15 | Import data harga dari CSV | #14 |
| 16 | Peringatan lonjakan harga | #15 |

## Cara membaca status

- `ready`: boleh dikerjakan sekarang.
- `in-progress`: sudah ada pull request.
- `blocked`: menunggu tiket `Depends-on` selesai.
- `done`: selesai dan di-merge.

Tiket `blocked` baru terbuka setelah tiket sebelumnya di-merge oleh bot (atas persetujuan admin). Jangan mengubah label sendiri; label diatur admin dan bot.

## Urutan yang disarankan

Keempat anggota bisa mulai bersamaan di tiket pertama masing-masing (#1, #5, #9, #13). Tiket selanjutnya menunggu yang sebelumnya selesai. Detail alur ada di `CONTRIBUTING.md`.
