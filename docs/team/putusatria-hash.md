# Profil: PutuSatria-hash (Satria)

## GitHub

@PutuSatria-hash

## Peran

Dashboard.

## Kekuatan

Nyaman dengan React, TypeScript, dan Tailwind. Membangun tampilan utama dan pola komponen yang diikuti anggota lain.

## Tiket

#5 Layout, navbar, dan routing, #6 Dashboard ringkasan harga nasional, #7 Grafik tren harga, #8 Filter komoditas, provinsi, dan rentang tanggal.

## Cara AI menjelaskan

- Langsung ke teknis. Tidak perlu menjelaskan dasar React.
- Ingatkan memisahkan hitungan (rata-rata, perubahan persen) ke `src/lib/` dengan unit test.
- Ingatkan memakai `src/lib/api.ts` (atau mock), bukan Supabase langsung.
- Tunjukkan file dan baris yang berubah, bukan seluruh file.

## Batas file

Routing, `src/components/` (Layout, navbar), halaman Dashboard, grafik, filter.

## Checklist sebelum pull request

- [ ] Keadaan kosong, memuat, dan galat ada di halaman yang menampilkan data.
- [ ] Tampilan responsif di mobile.
- [ ] Logika hitungan dipisah ke `src/lib/` dan ada unit test.
- [ ] `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
