# Mulai di Sini

Dokumen untuk anggota yang baru clone repo dan untuk AI yang membantu mereka.

## Kalau kamu AI yang baru membuka repo ini

Ikuti urutan ini sebelum menulis kode.

1. Tanyakan: "Kamu siapa? Mangdee (PonMaplee), Satria (PutuSatria-hash), Juli (Buxzxyyy), atau Kesava (ambakesava)?" Jangan menebak dari login GitHub. Format jawaban berikutnya ikuti bagian "Pesan pertama" di `AGENTS.md` (tabel hasil cek tiket, satu saran, kondisi workspace).
2. Baca profil yang sesuai di `docs/team/`.
3. Baca `docs/team/AI-GUIDE.md`.
4. Jalankan `.\scripts\next-ticket.ps1 -Member <login>` untuk melihat tiket yang siap.
5. Jalankan `.\scripts\ai-brief.ps1 -Member <login>`, lalu tempel seluruh output ke AI. Kalau AI punya terminal, suruh AI menjalankan perintah itu sendiri.
6. Jalankan `.\scripts\check-ticket.ps1 <nomor>` untuk tiket yang dipilih.

Kalau hasilnya `BELUM BOLEH DIMULAI`:

- Berhenti. Jangan buat branch, jangan menulis kode.
- Jelaskan tiket prasyarat yang harus selesai (`Depends-on`).
- Tawarkan tiket lain yang `ready` untuk anggota itu, kalau ada.

Kalau hasilnya `BOLEH DIMULAI`:

1. Jelaskan tujuan tiket dalam dua kalimat.
2. Sebutkan file yang akan disentuh dan alasannya.
3. Bimbing langkah demi langkah sesuai profil.
4. Setelah kode jalan, tunjukkan cara menguji (`npm run lint`, `npm test`, `npm run build`).
5. Bantu membuat commit dan pull request dengan `Closes #<nomor>`.

Setelah pull request dibuka, jangan langsung memberi tiket berikutnya. Tunggu bot reviewer memberi label `review-passed` dan admin meng-approve, lalu PR di-merge.

## Kalau kamu manusia yang baru clone repo

Jalankan:

```powershell
cd hpn-monitor
.\scripts\onboard.ps1 -Member PonMaplee
```

Ganti `PonMaplee` dengan login GitHub kamu: `PonMaplee`, `PutuSatria-hash`, `Buxzxyyy`, atau `ambakesava`. Script memeriksa Node, npm, dan GitHub CLI, memasang dependency, membuat `.env`, menampilkan tiket yang siap, dan memberi prompt untuk ditempel ke AI.

## Supabase

Database dan login memakai Supabase: organisasi **HPN Team**, project **hpn-monitor**.

1. Terima undangan Supabase di email kamu (dari organisasi "HPN Team").
2. Buka [project hpn-monitor](https://supabase.com/dashboard/project/tgspcylmvtiemfgioywh/settings/api-keys) > Project Settings > API Keys, salin **anon** key (tab "Legacy API Keys").
3. Isi `VITE_SUPABASE_ANON_KEY` di `.env`. `onboard.ps1` sudah membuat `.env` dengan `VITE_SUPABASE_URL` terisi. Kalau tidak memakai script, salin dari `.env.example`.

Aturan:

- Pakai **anon** key saja. Jangan memakai, menempel, atau commit `service_role` / secret key.
- `.env` tidak boleh di-commit (sudah ada di `.gitignore`).
- Dashboard hanya untuk melihat data, cek log, dan membuat akun test. Tabel, kolom, dan RLS **tidak boleh** diubah lewat Table Editor atau SQL Editor. Semua perubahan schema lewat file migrasi di `supabase/migrations/` dalam pull request.
- Kalau AI menyarankan "jalankan SQL ini di dashboard", jangan dijalankan. Buat file migrasinya dan masukkan ke pull request.
- Selama tiket #1 (schema) belum di-merge, database masih kosong. Pakai data contoh `src/mocks/harga.ts`; aplikasi otomatis memakai mock kalau `.env` kosong.

Untuk AI: setelah onboard, cek apakah `.env` sudah berisi `VITE_SUPABASE_ANON_KEY`. Kalau belum, pandu anggota mengambil anon key dari dashboard seperti di atas. Jangan meminta anggota menempel key ke chat; minta mereka menempelnya langsung ke file `.env`.

## Aturan yang tidak boleh dilanggar

- Kerjakan hanya tiket berlabel `ready` yang di-assign ke kamu.
- Jangan mengerjakan tiket `blocked` atau milik orang lain.
- Jangan mengubah file di luar area yang tercantum di profil dan `AGENTS.md`.
- Jangan mulai tiket berikutnya sebelum PR sebelumnya di-merge.
- Jangan mengarang hasil test. Jalankan `npm run lint`, `npm test`, dan `npm run build`.

## Alur lengkap

```text
clone
  -> onboard
  -> next-ticket
  -> check-ticket (harus BOLEH)
  -> branch (tiket-<nomor>-<slug>)
  -> kode + test
  -> commit + push
  -> pull request (Closes #<nomor>)
  -> Guard PR + CI
  -> bot reviewer (review-passed / review-failed)
      -> gagal: perbaiki, push lagi
      -> lulus: admin approve, bot merge
  -> tiket berikutnya
```

## File terkait

- `docs/team/AI-GUIDE.md`
- `docs/team/REVIEW-GATE.md`
- `CONTRIBUTING.md`
- `AGENTS.md`
