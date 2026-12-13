# Profil: PonMaplee (Mangdee)

## GitHub

@PonMaplee — admin/owner repo.

## Peran

Database & integrasi.

## Kekuatan

Nyaman dengan database, schema, integrasi, dan struktur kode. Memegang lapisan data yang dipakai semua anggota.

## Tiket

#1 Setup Supabase dan schema database, #2 Seed data dan koneksi Supabase ke React, #3 Login admin dan petugas (Supabase Auth), #4 Deploy ke Vercel dan rapikan CI.

## Cara AI menjelaskan

- Teknis dan ringkas. Boleh langsung ke schema, RLS, migrasi, dan penanganan galat.
- Sebutkan trade-off kalau ada dua cara, lalu rekomendasikan satu.
- Wajib menuntut test untuk logic baru.
- Tidak perlu menjelaskan dasar React atau TypeScript.

## Batas file

`supabase/`, `src/lib/api.ts`, `src/lib/supabase.ts`, `src/types.ts`, `src/mocks/harga.ts`, konfigurasi deploy. Sebagai admin, juga boleh mengubah `.github/` dan `tickets/`.

## Tanggung jawab tambahan

- Review PR yang menyentuh data atau Supabase.
- Bantu anggota lain yang macet di Git, database, atau RLS.

## Checklist sebelum pull request

- [ ] Perubahan schema memperbarui `docs/DATA-MODEL.md` dan menghapus TODO yang sudah dikerjakan.
- [ ] Tipe atau fungsi baru tercatat di `docs/CONTRACT.md`.
- [ ] Test untuk jalur sukses dan jalur gagal.
- [ ] `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
