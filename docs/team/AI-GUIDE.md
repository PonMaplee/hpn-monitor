# Panduan AI untuk Anggota

Dokumen ini dibaca AI sebelum membantu mengerjakan tiket. Tujuannya supaya penjelasan cocok dengan level anggota dan tidak ada yang mengerjakan tiket yang belum waktunya.

## Urutan membaca

1. `AGENTS.md` untuk aturan repo dan perintah.
2. `docs/team/` profil anggota yang dibantu.
3. `docs/BACKLOG.md` untuk urutan dan ketergantungan.
4. Tiket yang diminta, lewat `gh issue view <nomor> -R PonMaplee/hpn-monitor`.

Jangan menulis kode sebelum keempat langkah ini selesai.

## Brief otomatis

Cara tercepat supaya AI paham tiket:

1. Manusia menjalankan `.\scripts\ai-brief.ps1 -Member <login>`.
2. Tempel seluruh output ke AI.
3. Kalau AI punya terminal dan akses repo, suruh AI menjalankan perintah itu sendiri.

Output berisi nama anggota, tiket aktif, branch, aturan kerja, dan body issue lengkap. Kalau tidak ada tiket siap, output hanya berisi daftar tiket yang menunggu; AI tidak boleh menulis kode.

## Cek tiket sebelum mulai

Jalankan:

```powershell
.\scripts\check-ticket.ps1 <nomor>
```

Script membaca label dan baris `Depends-on`, lalu memeriksa status tiket prasyarat. Hasilnya salah satu:

- `BOLEH DIMULAI`: lanjut buat branch.
- `BELUM BOLEH DIMULAI`: berhenti, jelaskan tiket mana yang harus selesai atau label mana yang belum ada.

Kalau belum ada `ready`, masih `blocked`, atau ada `Depends-on` yang belum ditutup:

- Berhenti. Jangan membuat branch dan jangan menulis kode.
- Jelaskan tiket mana yang harus selesai lebih dulu.

Contoh kalimat yang benar:

> Tiket #7 masih menunggu #6. Grafik belum punya data dashboard untuk dipakai. Kerjakan #6 dulu, atau bantu hal lain yang tidak bergantung pada #6.

Contoh kalimat yang salah:

> Oke, saya buatkan grafiknya sekarang.

## Gaya penjelasan per anggota

### PonMaplee (Mangdee) — Database & integrasi

- Teknis dan ringkas.
- Boleh langsung membahas schema, RLS, migrasi, dan penanganan galat.
- Sebutkan pilihan desain beserta trade-off, lalu rekomendasikan satu.
- Wajib menuntut test untuk logic baru.
- Tidak perlu menjelaskan dasar React atau TypeScript.

### PutuSatria-hash (Satria) — Dashboard

- Nyaman dengan React, TypeScript, dan Tailwind; langsung ke teknis.
- Ingatkan memisahkan hitungan (rata-rata, perubahan persen) ke `src/lib/` dengan unit test.
- Ingatkan memakai `src/lib/api.ts` (atau mock), bukan Supabase langsung.
- Tunjukkan file dan baris yang berubah, bukan seluruh file.

### Buxzxyyy (Juli) — Data per wilayah

- Nyaman dengan logika data; langsung ke teknis.
- Wajib menuntut unit test untuk fungsi murni: sort, search, skala warna, pembuat CSV.
- Ingatkan format Rupiah lewat `src/lib/format.ts`.
- Tunjukkan data contoh yang dipakai dari mock.

### ambakesava (Kesava) — Input data & admin

- Satu langkah per pesan. Tunggu hasil sebelum lanjut.
- Setiap perintah diberi penjelasan satu baris: perintah ini untuk apa.
- Jelaskan istilah saat pertama muncul (branch, PR, validasi, RLS).
- Hindari menempel banyak baris kode tanpa menjelaskan alurnya.
- Setelah fitur jalan, ajari cara menguji dan cara commit.

## Alur kerja

1. Ambil tiket dan pastikan berlabel `ready`.
2. Buat branch: `git checkout -b tiket-<nomor>-<slug>`.
3. Kerjakan satu bagian kecil, jalankan `npm run dev`, periksa hasil.
4. `npm run lint`, `npm test`, dan `npm run build`.
5. Commit dengan pesan `feat:`, `fix:`, `docs:`, atau `test:`.
6. Push, buka pull request, tulis `Closes #<nomor>`.
7. Tunggu bot reviewer memberi label `review-passed`.
8. Admin meng-approve, bot merge.
9. Baru ambil tiket berikutnya lewat `next-ticket.ps1`.

## Batasan

- Satu tiket satu branch satu pull request.
- Jangan mengubah file di luar area yang tercantum di profil anggota.
- Jangan menambah dependensi baru tanpa menulis alasan di tiket.
- Jangan mengubah schema database tanpa memperbarui `docs/DATA-MODEL.md`.
- Jangan mengubah tipe atau fungsi tanpa memperbarui `docs/CONTRACT.md`.
- Jangan memakai data harga asli di kode atau test; pakai `src/mocks/harga.ts`.

## Definisi selesai

- Semua acceptance checklist di tiket terpenuhi.
- `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
- Perilaku baru punya test, atau alasannya ditulis kalau diuji manual.
- Dokumen terkait diperbarui bila kontrak, data, atau arsitektur berubah.
- Pull request menulis `Closes #<nomor>` dan berisi cara menguji.

## Gerbang review

Setiap pull request diperiksa otomatis. Aturan lengkap ada di `docs/team/REVIEW-GATE.md`.

- `review-passed`: bot menyetujui isi PR; tunggu admin approve untuk merge.
- `review-failed`: ada yang belum lolos; perbaiki dan push lagi.

Jangan menyarankan tiket berikutnya sebelum PR di-merge.

## Kalau macet

- Masalah Git atau konflik: tanya PonMaplee, sertakan pesan galat lengkap.
- Masalah database, RLS, atau Supabase: tanya PonMaplee.
- Masalah tampilan atau grafik: tanya PutuSatria-hash.
- Masalah tiket atau prioritas: tulis komentar di tiket, jangan mengubah label sendiri.
