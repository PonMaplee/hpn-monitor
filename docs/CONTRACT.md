# CONTRACT: HPN Monitor

Kontrak tipe data dan fungsi akses data. Sumber kebenaran untuk `src/types.ts`, `src/lib/api.ts`, `src/lib/format.ts`, dan fallback `src/mocks/harga.ts`.

Aturan: komponen layar memakai `src/lib/api.ts`, bukan `src/lib/supabase.ts` langsung. Perubahan tipe atau tanda tangan fungsi di sini wajib diperbarui di pull request yang sama.

## Tipe (`src/types.ts`)

```ts
export interface Komoditas {
  id: number
  nama: string
  satuan: string
}

export interface Provinsi {
  id: number
  kode: string      // kode wilayah BPS dua digit, mis. '31'
  nama: string
}

export interface Pasar {
  id: number
  nama: string
  provinsi_id: number
  kota: string | null
}

export interface HargaHarian {
  id: number
  komoditas_id: number
  provinsi_id: number
  pasar_id: number | null  // null = harga rata-rata tingkat provinsi
  tanggal: string   // YYYY-MM-DD
  harga: number     // rupiah, integer > 0
}

export type Peran = 'admin' | 'petugas'

export interface Profil {
  user_id: string
  nama: string
  peran: Peran
}
```

Aturan kolom, relasi, dan hak akses per peran ada di `docs/DATA-MODEL.md`.

## Fungsi akses data (`src/lib/api.ts`)

TODO — tiket #2 menyediakan implementasi. Kontrak yang dijanjikan:

```ts
getKomoditas(): Promise<Komoditas[]>
getProvinsi(): Promise<Provinsi[]>
getHarga(filter: HargaFilter): Promise<HargaHarian[]>
```

`HargaFilter` memuat minimal: `komoditasId?`, `provinsiId?`, `tanggalMulai?`, `tanggalAkhir?`. Bentuk pastinya ditetapkan di tiket #2.

## Fallback mock (`src/mocks/harga.ts`)

Saat `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` kosong, `api.ts` mengembalikan data dari mock. Mock memuat 5 komoditas pokok, 5 provinsi contoh, dan 7 hari `hargaHarian`. Mock adalah data contoh; jangan dipakai sebagai angka laporan asli.

## Format (`src/lib/format.ts`)

```ts
export function formatRupiah(nilai: number): string
```

Memformat angka ke Rupiah tanpa desimal, contoh `Rp 13.500`. Format tanggal bila dibutuhkan ditambahkan di sini, bukan di komponen.

## Aturan pemakaian

- Harga selalu `number` rupiah; tanggal string `YYYY-MM-DD`.
- Logika murni (rata-rata, perubahan persen, sort, pencarian, skala warna, CSV, validasi, deteksi lonjakan) hidup di `src/lib/` dengan unit test.
- Komponen layar tidak membaca database langsung; selalu lewat `api.ts`.
