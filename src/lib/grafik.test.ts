import { describe, expect, it } from 'vitest'
import { pilihTick, susunSeriGrafik } from './grafik'

const daftar = [
  { id: 1, nama: 'Beras Medium', satuan: 'kg' },
  { id: 2, nama: 'Cabai', satuan: 'kg' },
]
const baris = [
  { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-01', harga: 10000 },
  { id: 2, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-01', harga: 12000 },
  { id: 3, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-02', harga: 14000 },
  { id: 4, komoditas_id: 1, provinsi_id: 1, pasar_id: 1, tanggal: '2026-12-02', harga: 50000 },
  { id: 5, komoditas_id: 2, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-01', harga: 30000 },
]

describe('susunSeriGrafik', () => {
  it('merata-ratakan harga tingkat provinsi per tanggal dan mengabaikan data pasar', () => {
    expect(susunSeriGrafik(daftar, baris)).toEqual([
      { id: 1, nama: 'Beras Medium', satuan: 'kg', titik: [
        { tanggal: '2026-12-01', harga: 11000 },
        { tanggal: '2026-12-02', harga: 14000 },
      ] },
      { id: 2, nama: 'Cabai', satuan: 'kg', titik: [{ tanggal: '2026-12-01', harga: 30000 }] },
    ])
  })

  it('mengembalikan seri kosong bila tidak ada catatan harga provinsi', () => {
    expect(susunSeriGrafik(daftar, [])).toEqual([])
  })
})

describe('pilihTick', () => {
  it('memilih paling banyak tujuh label dan tetap menyertakan tanggal awal dan akhir', () => {
    const tanggal = Array.from({ length: 30 }, (_, hari) => `2026-12-${String(hari + 1).padStart(2, '0')}`)
    const hasil = pilihTick(tanggal)
    expect(hasil).toHaveLength(7)
    expect(hasil[0]).toBe(tanggal[0])
    expect(hasil.at(-1)).toBe(tanggal.at(-1))
  })

  it('tidak menambah label jika titik tanggal sudah sedikit', () => {
    expect(pilihTick(['2026-12-01', '2026-12-02'])).toEqual(['2026-12-01', '2026-12-02'])
  })
})
