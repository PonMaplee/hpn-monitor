# Review Gate

Setiap pull request diperiksa dua lapis: **check otomatis GitHub Actions** (mekanis) dan **bot reviewer** (isi kode). Bot yang sama kemudian me-merge setelah admin meng-approve.

## Lapis 1: GitHub Actions

| Workflow | Menjaga |
|---|---|
| `ci.yml` | `npm run lint`, `npm test`, `npm run build` lulus |
| `guard-pr.yml` (Guard PR) | PR menautkan tiket milik pembuat PR, tiket tidak `blocked`, satu PR terbuka per orang, PR member tidak mengubah `.github/`, `tickets/`, `.agents/`; otomatis pasang `in-progress`. Jalan dari versi `main` (`pull_request_target`) |
| `guard-assign.yml` (Guard Tiket) | Hanya admin `PonMaplee` yang boleh assign/unassign/label/close tiket |
| `assign-tickets.yml` (Assign Tiket) | Assign tiket otomatis dari `[login]` di judul |
| `unblock-tickets.yml` (Buka Tiket) | Saat tiket ditutup: tandai `done`, lalu ubah `blocked` → `ready` untuk semua tiket yang prasyaratnya sudah lengkap (lintas anggota) dan mention pemiliknya |

`main` terproteksi: tidak bisa push langsung, semua lewat PR yang check-nya lulus.

## Lapis 2: Bot reviewer (Orca)

Bot memakai aturan permanen di SOUL.md-nya. Ringkasannya:

### Saat ada PR baru

1. Ambil nomor tiket dari `Closes #x` di deskripsi PR. PR berlabel `admin-chore` milik admin cukup direview kodenya, tanpa cek tiket.
2. Baca tiket dan acceptance checklist-nya.
3. Clone/checkout branch PR, jalankan `npm ci`, `npm run lint`, `npm test`, `npm run build`.
4. Baca `gh pr diff` dan cocokkan tiap poin acceptance checklist satu per satu, cek apakah ada test untuk logika baru.
5. Tulis komentar PR: tabel per poin checklist (lulus/gagal + alasan), hasil lint/test/build, dan saran perbaikan.
6. **Lulus semua:** pasang label `review-passed` (hapus `review-failed`), lapor ke owner: "Balas `approve <n>` untuk merge."
   **Gagal:** pasang label `review-failed` (hapus `review-passed`), beri tahu owner, dan pasang pemantau supaya push berikutnya direview ulang.

### Saat owner membalas `approve <n>` (hanya owner)

1. Pastikan PR berlabel `review-passed` dan `gh pr checks` semua lulus. Kalau tidak, tolak.
2. Merge dengan `--squash --delete-branch`. Tiket tertutup otomatis oleh `Closes #x`.
3. Label `done` dan pembukaan tiket berikutnya dikerjakan workflow **Buka Tiket**, bukan bot. Tunggu sekitar satu menit, lalu baca tiket mana yang berubah jadi `ready` (`gh issue list --label ready`).
4. Lapor ke owner: PR yang di-merge, tiket yang ditutup, dan tiket yang terbuka (sebutkan pemiliknya, karena bisa milik anggota lain).

### Saat mereview PR yang menyentuh UI

Cek bahwa deskripsi PR memuat hasil Delivery Gate antislop (PASS/FAIL) dan bahwa tampilan mengikuti `.agents/skills/antislop*` serta `DESIGN.md` (token warna, font, motif label harga). Tandai gagal kalau ada pola generik tanpa alasan (gradien ungu, kartu seragam, emoji sebagai ikon, teks placeholder).

### Larangan bot

- Tidak assign tiket ke orang lain.
- Tidak mengubah label `blocked`/`ready` sendiri; itu tugas workflow Buka Tiket.
- Tidak merge tanpa `approve <n>` dari owner.

## Label hasil

| Label | Arti |
|---|---|
| `review-passed` | Bot menyetujui isi PR; tunggu admin approve untuk merge |
| `review-failed` | Ada yang belum lolos; perbaiki dan push lagi |

## Kalau hasilnya `review-failed`

1. Baca tabel di komentar bot.
2. Perbaiki hanya poin yang belum lulus.
3. Commit dan push ke branch yang sama.
4. Bot mereview ulang otomatis.

## Kalau hasilnya `review-passed`

1. Owner membalas `approve <n>`.
2. Bot memastikan check hijau, lalu merge.
3. Tiket ditutup. Tiket yang menunggu tiket ini (milikmu atau milik anggota lain) otomatis jadi `ready`.

## Batasan

- PR draft tidak diperiksa sampai ditandai siap.
- Bot menilai apakah fitur sesuai acceptance checklist; kualitas desain tetap oleh manusia.
- Bot memakai akun bot, bukan akun pribadi.
