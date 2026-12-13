// Cermin tabel di supabase/migrations/. Detail kolom: docs/DATA-MODEL.md

export interface Komoditas {
  id: number
  nama: string
  satuan: string
}

export interface Provinsi {
  id: number
  kode: string // kode wilayah BPS dua digit, mis. '31'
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
  pasar_id: number | null // null = harga rata-rata tingkat provinsi
  tanggal: string // YYYY-MM-DD
  harga: number // rupiah, integer > 0
}

export type Peran = 'admin' | 'petugas'

export interface Profil {
  user_id: string
  nama: string
  peran: Peran
}
