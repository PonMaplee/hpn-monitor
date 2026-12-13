# Aturan main tim HPN

Tim: **PonMaplee** (admin), **PutuSatria-hash**, **Buxzxyyy**, **ambakesava**.

## Tiket

1. Semua tugas ada di [Issues](https://github.com/PonMaplee/hpn-monitor/issues?q=is%3Aissue+label%3Aticket) berlabel `ticket`.
2. Setiap tiket sudah di-assign admin. **Kerjakan hanya tiket yang di-assign ke kamu.** Assign oleh selain admin otomatis dibatalkan.
3. **Satu PR aktif per orang.** Kerjakan hanya tiket berlabel `ready`. Tiket bisa menunggu tiket anggota lain (`Depends-on` di tiket, daftar lengkap di `docs/BACKLOG.md`). Tiket `blocked` otomatis jadi `ready` begitu semua prasyaratnya di-merge. Kalau tiketmu ditunggu orang lain, dahulukan.
4. Label tiket:
   - `blocked`: belum boleh dikerjakan
   - `ready`: boleh dikerjakan
   - `in-progress`: sudah ada PR
   - `done`: selesai

## Alur kerja

1. Buat branch dari `main`: `git checkout -b tiket-<nomor>-<judul-singkat>`
2. Kerjakan, lalu jalankan `npm run lint`, `npm test`, `npm run build`.
3. Buka PR ke `main` dengan baris `Closes #<nomor tiket>` di deskripsi.
4. Check **Guard PR** memastikan tiketnya milikmu dan tidak `blocked`. Check **CI** menjalankan lint, test, dan build.
5. Bot reviewer (OpenCode di Orca) mereview PR dan memberi komentar `review-passed` atau `review-failed`.
6. Kalau gagal, perbaiki dan push lagi ke branch yang sama.
7. Kalau lulus, admin mengonfirmasi. Bot me-merge PR dan tiket tertutup. Workflow **Buka Tiket** membuka semua tiket yang menunggu tiket itu, termasuk milik anggota lain.

Pekerjaan UI dan teks wajib mengikuti skill anti-slop di `.agents/skills/` (lihat `AGENTS.md`). File di `.github/`, `tickets/`, dan `.agents/` hanya boleh diubah admin.

`main` diproteksi: tidak bisa push langsung, semua lewat PR yang check-nya lulus.
