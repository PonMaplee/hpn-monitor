import { describe, expect, it } from 'vitest'
import { bacaFilterHarga, filterUntukApi, rentangTanggalValid, ubahQueryFilter } from './filter-harga'

describe('filter harga dari URL', () => {
  it('membaca id dan tanggal sah, lalu meneruskannya ke API tingkat provinsi', () => {
    const filter = bacaFilterHarga(new URLSearchParams('komoditas=2&provinsi=4&mulai=2026-12-01&sampai=2026-12-13'))
    expect(filter).toEqual({ komoditasId: 2, provinsiId: 4, tanggalMulai: '2026-12-01', tanggalAkhir: '2026-12-13' })
    expect(filterUntukApi(filter)).toEqual({ komoditasId: 2, provinsiId: 4, tanggalMulai: '2026-12-01', tanggalAkhir: '2026-12-13', pasarId: null })
  })

  it('mengabaikan id dan tanggal yang tidak sah', () => {
    expect(bacaFilterHarga(new URLSearchParams('komoditas=0&provinsi=2x&mulai=2026-02-30&sampai=kemarin'))).toEqual({})
  })

  it('menandai rentang tanggal terbalik sebagai tidak valid', () => {
    expect(rentangTanggalValid({ tanggalMulai: '2026-12-14', tanggalAkhir: '2026-12-13' })).toBe(false)
    expect(rentangTanggalValid({ tanggalMulai: '2026-12-13', tanggalAkhir: '2026-12-13' })).toBe(true)
  })

  it('menyimpan filter ke URL, menghapus nilai kosong, dan menjaga parameter lain', () => {
    const hasil = ubahQueryFilter(new URLSearchParams('tab=harga&provinsi=2'), { komoditasId: 3, tanggalMulai: '2026-12-01' })
    expect(hasil.toString()).toBe('tab=harga&komoditas=3&mulai=2026-12-01')
  })
})
