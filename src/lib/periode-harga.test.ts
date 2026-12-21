import { describe, expect, it } from 'vitest'
import { hargaHarian } from '../mocks/harga'
import { tanggalAcuanHarga } from './periode-harga'

describe('tanggal acuan harga', () => {
  it('mengikuti pergantian hari WIT untuk Supabase', () => {
    expect(tanggalAcuanHarga(true, new Date('2026-12-19T22:00:00+07:00'))).toBe('2026-12-20')
    expect(tanggalAcuanHarga(true, new Date('2026-12-19T21:59:59+07:00'))).toBe('2026-12-19')
  })

  it('memakai tanggal terakhir dari dataset contoh terlepas dari waktu kalender', () => {
    expect(tanggalAcuanHarga(false, new Date('2030-01-01T00:00:00Z')))
      .toBe(hargaHarian.reduce((terbaru, { tanggal }) => tanggal > terbaru ? tanggal : terbaru, ''))
  })
})
