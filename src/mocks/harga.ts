import type { HargaHarian, Komoditas, Provinsi } from '../types'

// Data contoh sampai tabel Supabase siap (tiket PonMaplee #1 dan #2).
export const komoditas: Komoditas[] = [
  { id: 1, nama: 'Beras Medium', satuan: 'kg' },
  { id: 2, nama: 'Cabai Merah Keriting', satuan: 'kg' },
  { id: 3, nama: 'Bawang Merah', satuan: 'kg' },
  { id: 4, nama: 'Minyak Goreng Curah', satuan: 'liter' },
  { id: 5, nama: 'Gula Pasir', satuan: 'kg' },
]

export const provinsi: Provinsi[] = [
  { id: 1, kode: '31', nama: 'DKI Jakarta' },
  { id: 2, kode: '32', nama: 'Jawa Barat' },
  { id: 3, kode: '35', nama: 'Jawa Timur' },
  { id: 4, kode: '51', nama: 'Bali' },
  { id: 5, kode: '12', nama: 'Sumatera Utara' },
]

const hargaDasar: Record<number, number> = { 1: 13500, 2: 45000, 3: 38000, 4: 16000, 5: 17500 }
const tanggal = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']

export const hargaHarian: HargaHarian[] = tanggal.flatMap((tgl, t) =>
  komoditas.flatMap((k) =>
    provinsi.map((p) => ({
      id: t * 100 + k.id * 10 + p.id,
      komoditas_id: k.id,
      provinsi_id: p.id,
      pasar_id: null,
      tanggal: tgl,
      harga: Math.round(hargaDasar[k.id] * (1 + ((p.id - 3) * 0.03) + t * 0.005)),
    })),
  ),
)
