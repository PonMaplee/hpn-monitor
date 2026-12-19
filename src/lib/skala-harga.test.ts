import { describe, expect, it } from 'vitest'
import { hargaHarian } from '../mocks/harga'
import { buatSkalaHarga, warnaGarisHarga, warnaHarga, warnaTanpaHarga } from './skala-harga'

const harga = hargaHarian.map((catatan) => catatan.harga)
const terendah = Math.min(...harga)
const tertinggi = Math.max(...harga)

describe('skala warna harga', () => {
  it('membagi rentang Rupiah menjadi lima kelas berurutan tanpa celah atau tumpang tindih', () => {
    const skala = buatSkalaHarga(terendah, tertinggi)

    expect(skala).toHaveLength(5)
    expect(skala[0]).toMatchObject({ minimum: terendah, warna: '#FBF1D9' })
    expect(skala.at(-1)).toMatchObject({ maksimum: tertinggi, warna: '#8E3A12' })
    for (const [indeks, kelas] of skala.entries()) {
      expect(warnaHarga(kelas.minimum, skala)).toBe(kelas.warna)
      expect(warnaHarga(kelas.maksimum, skala)).toBe(kelas.warna)
      if (indeks > 0) expect(kelas.minimum).toBe(skala[indeks - 1].maksimum + 1)
    }
  })

  it('memakai kelas tengah ketika semua harga sama', () => {
    const skala = buatSkalaHarga(terendah, terendah)

    expect(skala).toEqual([{ minimum: terendah, maksimum: terendah, warna: '#E0A43C' }])
    expect(warnaHarga(terendah, skala)).toBe(skala[0].warna)
  })

  it('tidak membuat kelas kosong jika rentang Rupiah sempit', () => {
    const skala = buatSkalaHarga(terendah, terendah + 1)

    expect(skala).toEqual([
      { minimum: terendah, maksimum: terendah, warna: '#FBF1D9' },
      { minimum: terendah + 1, maksimum: terendah + 1, warna: '#8E3A12' },
    ])
  })

  it('menggunakan warna netral untuk harga kosong atau di luar skala', () => {
    const skala = buatSkalaHarga(terendah, tertinggi)

    expect(warnaHarga(undefined, skala)).toBe(warnaTanpaHarga)
    expect(warnaHarga(terendah - 1, skala)).toBe(warnaTanpaHarga)
    expect(warnaHarga(terendah, [])).toBe(warnaTanpaHarga)
  })

  it('memakai garis terang untuk isian tergelap dan garis gelap pada isian lainnya', () => {
    const skala = buatSkalaHarga(terendah, tertinggi)

    expect(warnaGarisHarga(skala[4].warna)).toBe('var(--color-permukaan)')
    for (const kelas of skala.slice(0, 4)) {
      expect(warnaGarisHarga(kelas.warna)).toBe('var(--color-tinta)')
    }
    expect(warnaGarisHarga(warnaTanpaHarga)).toBe('var(--color-tinta)')
  })
})
