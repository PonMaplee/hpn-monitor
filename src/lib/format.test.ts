import { formatRupiah } from './format'

describe('formatRupiah', () => {
  it('memformat angka ke Rupiah tanpa desimal', () => {
    expect(formatRupiah(13500).replace(/\s/g, ' ')).toBe('Rp 13.500')
  })
})
