import { describe, expect, it } from 'vitest'
import { susunSeriGrafik } from './grafik'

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
