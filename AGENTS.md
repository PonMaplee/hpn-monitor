# AGENTS.md

Aplikasi web React (Vite + TypeScript + Tailwind) untuk memantau harga pangan nasional. Data disimpan di Supabase (Postgres). Semua teks antarmuka berbahasa Indonesia.

## Baru membuka repo ini

Baca `docs/team/START-HERE.md` sebelum menyentuh kode. Tanyakan anggota yang dibantu, baca profilnya di `docs/team/`, lalu jalankan `.\scripts\next-ticket.ps1 -Member <login>`, `.\scripts\ai-brief.ps1 -Member <login>`, dan `.\scripts\check-ticket.ps1 <nomor>`.

Pastikan `.env` berisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (lihat bagian Supabase di `docs/team/START-HERE.md`). Jangan pernah memakai `service_role` / secret key, dan jangan mengubah schema lewat dashboard Supabase: perubahan tabel hanya lewat `supabase/migrations/` dalam pull request.

Kerjakan hanya tiket berlabel `ready` yang di-assign ke anggota itu. Tiket `blocked` atau milik orang lain tidak boleh dikerjakan. Setelah pull request dibuka, tunggu bot reviewer memberi label `review-passed` dan admin meng-approve sebelum menyentuh tiket berikutnya.

Tiket saling bergantung **lintas anggota** (`Depends-on` bisa menunjuk tiket orang lain, misalnya #6 Satria menunggu #2 Mangdee). Tiket otomatis jadi `ready` begitu semua prasyaratnya ditutup. Satu anggota bisa punya beberapa tiket `ready` sekaligus, tapi hanya boleh punya **satu PR terbuka**. Kalau tiketnya tertahan oleh tiket orang lain, sebutkan siapa yang ditunggu dan sarankan tiket `ready` lain miliknya.

## UI, teks, dan komentar kode: wajib anti-slop

Setiap tugas yang membuat atau mengubah tampilan (komponen, halaman, CSS/Tailwind, grafik), teks yang dibaca pengguna, atau komentar kode:

1. Baca `.agents/skills/antislop/SKILL.md` (inti, wajib), lalu sesuai tugas:
   - tampilan dan komponen: `.agents/skills/antislop-ui/SKILL.md`
   - tata letak dan mobile: `.agents/skills/antislop-layoutmobile/SKILL.md`
   - teks UI (label, pesan error, judul, empty state): `.agents/skills/antislop-copywriting/SKILL.md`
   - aksesibilitas dan kontras: `.agents/skills/antislop-human/SKILL.md`
   - komentar dan penamaan kode: `.agents/skills/antislop-code/SKILL.md`
2. Pakai `.agents/skills/ui-ux-pro-max/SKILL.md` untuk referensi gaya, palet, tipografi, jenis grafik, dan pedoman UX. Di Windows jalankan scriptnya dengan `python` (bukan `python3`), dari root repo. Kata kunci produk: "public data dashboard food commodity monitoring government", jangan pakai kata "price/pricing" saja (dibaca sebagai halaman harga SaaS).
3. Arah desain (identitas, palet, tipografi, dial) ada di `DESIGN.md` di root repo. Wajib dibaca sebelum membuat UI; pakai token warnanya, jangan hex baru. Antislop adalah filter, bukan sumber arah: jangan mengarang gaya baru per halaman.
4. Sebelum menyebut tugas UI selesai, jalankan Delivery Gate dari antislop dan tulis hasil PASS/FAIL-nya di deskripsi pull request.

Isi `.agents/skills/` hanya boleh diubah admin.

## Pesan pertama dan "cek tiket yang bisa kuambil"

Berlaku untuk pesan pertama di sesi baru, dan setiap kali anggota bertanya soal tiket ("cek tiket", "aku ngerjain apa", "lanjut tiket berikutnya").

1. **Tanya dulu siapa dia.** Jangan menebak dari `gh auth status`, git config, atau nama folder. Pakai pilihan:
   Mangdee (`PonMaplee`), Satria (`PutuSatria-hash`), Juli (`Buxzxyyy`), Kesava (`ambakesava`).
   Kalau tool pertanyaan pilihan ganda tersedia, pakai itu. Setelah dijawab, baca profilnya di `docs/team/`.
2. **Cek tiketnya sungguhan, jangan menebak.** Ambil semua tiket terbuka miliknya
   (`gh issue list -R PonMaplee/hpn-monitor --label ticket --state open --json number,title,labels,assignees`, judul diawali `[<login>]`),
   lalu jalankan `.\scripts\check-ticket.ps1 <nomor>` untuk masing-masing.
3. **Tampilkan sebagai tabel:**

   | Tiket | Judul | Urutan | Hasil cek |
   |---|---|---|---|
   | #5 | Layout, navbar, dan routing | 1/4 | BOLEH DIMULAI |
   | #6 | Dashboard ringkasan harga nasional | 2/4 | blocked, menunggu #5 |

   Sebut juga kalau tiket sedang `in-progress` (sudah ada PR) atau belum di-assign ke dia.
4. **Beri satu saran** tiket yang dikerjakan sekarang, dengan alasan singkat. Biasanya hanya ada satu yang `ready`.
   Kalau ada tiket `in-progress`, sarannya menyelesaikan PR itu dulu, bukan mulai tiket baru.
5. **Cek kondisi workspace** sebelum menyarankan membuat branch:
   - branch aktif (`git branch --show-current`) dan apakah PR-nya sudah di-merge;
   - perubahan yang belum di-commit (`git status --short`);
   - `main` lokal tertinggal dari `origin/main` (`git fetch` lalu `git rev-list --count main..origin/main`);
   - `.env` sudah berisi `VITE_SUPABASE_ANON_KEY` atau belum.
6. **Beri perintah siap jalan**, misalnya:
   ```powershell
   git checkout main
   git pull --ff-only
   git checkout -b tiket-5-layout-navbar-dan-routing
   ```
7. **Tutup dengan tawaran**: "Mau aku siapkan branch-nya dan bacakan rencana kerja (file + langkah + test)?" Jangan mulai menulis kode sebelum anggota setuju.

## Perintah

| Perintah | Kapan dipakai |
|---|---|
| `npm install` | setelah clone atau `package.json` berubah |
| `npm run dev` | menjalankan aplikasi di browser lokal |
| `npm run lint` | wajib bersih sebelum pull request (oxlint) |
| `npm test` | wajib lulus sebelum pull request (vitest) |
| `npm run build` | wajib lulus sebelum pull request (tsc + vite) |
| `.\scripts\next-ticket.ps1 -Member <login>` | melihat tiket yang siap |
| `.\scripts\check-ticket.ps1 <nomor>` | memastikan tiket boleh dimulai |
| `.\scripts\ai-brief.ps1 -Member <login>` | membuat brief tiket siap tempel ke AI |
| `.\scripts\onboard.ps1 -Member <login>` | pemasangan awal setelah clone |

## Aturan kerja

1. Satu tiket satu branch satu pull request. Nama branch `tiket-<nomor>-<slug>`, contoh `tiket-6-dashboard`. Deskripsi PR menulis `Closes #<nomor>`.
2. Kerjakan hanya tiket berlabel `ready` yang di-assign ke kamu. Assign dan label tiket hanya boleh diubah admin. Workflow `Guard Tiket` otomatis membatalkan perubahan selain admin.
3. Baca `docs/CONTRACT.md` sebelum menulis kode. Tipe dan fungsi baru diperbarui di file itu pada pull request yang sama.
4. Harga selalu `number` rupiah. Tanggal di model string `YYYY-MM-DD`. Format tampilan lewat `src/lib/format.ts`.
5. Layar memakai `src/lib/api.ts` (atau `src/mocks/harga.ts` selama Supabase belum siap). Jangan memanggil `src/lib/supabase.ts` langsung dari komponen layar.
6. Logika murni (rata-rata, perubahan persen, sort, pencarian, skala warna, CSV, validasi, deteksi lonjakan) dipisah ke `src/lib/` dan diuji unit.
7. Data harga contoh hanya ada di `src/mocks/harga.ts`. Jangan mengarang angka laporan di kode atau test.
8. `npm run lint`, `npm test`, dan `npm run build` dijalankan sebelum push.

## Di mana membaca

| Kalau pekerjaannya | Baca dulu |
|---|---|
| Menentukan lingkup, prioritas, atau peran pengguna | `docs/PRD.md` |
| Menyentuh tabel, kolom, relasi, atau RLS | `docs/DATA-MODEL.md` |
| Menambah atau memakai tipe dan fungsi data | `docs/CONTRACT.md` |
| Menulis atau menjalankan pengujian | `docs/TESTING.md` |
| Menanyakan alasan keputusan teknis | `docs/DECISIONS.md` |
| Melacak alur layer dan struktur folder | `docs/ARCHITECTURE.md` |
| Melihat daftar tiket dan ketergantungan | `docs/BACKLOG.md` |
| Mulai berkontribusi | `CONTRIBUTING.md` |
| Mengerjakan tiket sebagai anggota tim | profil di `docs/team/` |
| Menjadi AI pendamping anggota | `docs/team/AI-GUIDE.md` |
| Memahami alur review otomatis | `docs/team/REVIEW-GATE.md` |

## Area file per orang

Semua orang boleh mengubah `docs/`, `README.md`, `AGENTS.md`, `scripts/`, dan `public/`. Hanya admin yang boleh mengubah `.github/` dan `tickets/`.

| Member | Fokus | Area |
|---|---|---|
| PonMaplee | Database & integrasi | `supabase/`, `src/lib/api.ts`, `src/lib/supabase.ts`, `src/types.ts`, `src/mocks/harga.ts`, konfigurasi deploy |
| PutuSatria-hash | Dashboard | routing, `src/components/` (Layout, navbar), halaman Dashboard, grafik, filter |
| Buxzxyyy | Data per wilayah | halaman `/provinsi` (tabel + peta), halaman `/komoditas/:id`, export CSV |
| ambakesava | Input & admin | halaman `/input`, `/kelola`, import CSV, peringatan lonjakan, validasi form |

`src/lib/` dibagi per fitur: `api.ts` dan `supabase.ts` milik PonMaplee, logika hitungan milik pemilik fiturnya masing-masing. Kalau perubahan harus menyentuh file di luar area sendiri, tulis komentar di tiket dulu dan tunggu pemiliknya setuju.

## Untuk agen AI

- Mulai dari tiket: `gh issue view <nomor> -R PonMaplee/hpn-monitor`. Body tiket memuat tujuan, acceptance checklist, dan `Depends-on`.
- Sebelum menulis kode, baca `docs/team/AI-GUIDE.md` dan profil anggota yang mengerjakan.
- Tiket berlabel `blocked` atau belum `ready` belum boleh dikerjakan. Kalau `Depends-on` bukan `-`, pastikan tiket itu sudah ditutup.
- Setelah pull request dibuka, ingatkan anggota menunggu label `review-passed` dari bot reviewer dan persetujuan admin. Jangan menyarankan tiket berikutnya sebelum PR di-merge.
- Kerjakan hanya isi tiket. Kalau menemukan kebutuhan di luar tiket, buka issue baru dan lanjutkan tiket sekarang.
- Jangan menambah dependensi baru tanpa menulis alasannya di tiket.
- Kalau kontrak kurang untuk menyelesaikan tiket, perbarui `docs/CONTRACT.md` dan sebutkan di deskripsi pull request.
- Jangan mengarang data harga, nama pasar, atau angka laporan. Data contoh hanya untuk pengembangan.

## Definisi selesai

- Semua acceptance checklist di tiket terpenuhi dan bisa ditunjukkan di aplikasi.
- `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
- Perilaku baru punya test, atau alasan tertulis kenapa diuji manual.
- Dokumen terkait diperbarui bila kontrak, data, atau arsitektur berubah.
- Pull request menulis `Closes #<nomor>` dan berisi cara menguji.
