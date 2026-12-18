import { formatPersen, formatRupiah, formatTanggal } from './format'

describe('formatRupiah', () => {
  it('memformat angka ke Rupiah tanpa desimal', () => {
    expect(formatRupiah(13500).replace(/\s/g, ' ')).toBe('Rp 13.500')
  })
})

describe('formatPersen', () => {
  it('menulis satu angka di belakang koma tanpa tanda minus', () => {
    expect(formatPersen(2.14)).toBe('2,1%')
    expect(formatPersen(-0.84)).toBe('0,8%')
  })
})

describe('formatTanggal', () => {
  it('menulis tanggal tanpa geser hari', () => {
    expect(formatTanggal('2026-12-13')).toBe('13 Des 2026')
  })
})
