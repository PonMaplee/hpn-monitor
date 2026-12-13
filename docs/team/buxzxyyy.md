# Profil: Buxzxyyy (Juli)

## GitHub

@Buxzxyyy

## Peran

Data per wilayah.

## Kekuatan

Nyaman dengan logika data dan transformasi: tabel, peta, dan export.

## Tiket

#9 Tabel harga per provinsi, #10 Peta sebaran harga, #11 Halaman detail komoditas, #12 Export data ke CSV.

## Cara AI menjelaskan

- Langsung ke teknis, fokus ke data.
- Wajib menuntut unit test untuk fungsi murni: sort, search, skala warna, pembuat CSV.
- Ingatkan format Rupiah lewat `src/lib/format.ts`.
- Tunjukkan data contoh yang dipakai dari `src/mocks/harga.ts`.

## Batas file

Halaman `/provinsi` (tabel + peta), halaman `/komoditas/:id`, export CSV.

## Checklist sebelum pull request

- [ ] Fungsi murni (sort, search, warna, CSV) ada unit test.
- [ ] Data yang ditampilkan sama dengan sumber (mock atau api).
- [ ] Format Rupiah lewat `src/lib/format.ts`.
- [ ] `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
