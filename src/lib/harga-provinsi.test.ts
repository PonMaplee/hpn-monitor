import { describe, expect, it } from 'vitest'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import {
  batasTanggalHargaProvinsi,
  buatBarisHargaProvinsi,
  cariHargaProvinsi,
  rentangHargaProvinsi,
  urutkanHargaProvinsi,
} from './harga-provinsi'

describe('batas tanggal harga provinsi', () => {
  it.each([
    ['2026-12-13', '2026-09-15'],
    ['2024-03-01', '2023-12-03'],
    ['2026-01-01', '2025-10-04'],
  ])('menghitung 90 hari inklusif hingga %s', (tanggalAkhir, tanggalMulai) => {
    expect(batasTanggalHargaProvinsi(tanggalAkhir)).toEqual({ tanggalMulai, tanggalAkhir })
  })
})

const baris = buatBarisHargaProvinsi(provinsi, hargaHarian)
const komoditasId = komoditas[0].id

describe('harga per provinsi', () => {
  it('mengambil catatan terbaru untuk setiap pasangan provinsi dan komoditas', () => {
    const barisTerbalik = buatBarisHargaProvinsi(provinsi, [...hargaHarian].reverse())
    const catatan = hargaHarian.filter((item) =>
      item.provinsi_id === provinsi[0].id && item.komoditas_id === komoditasId,
    )

    expect(barisTerbalik[0].harga.get(komoditasId)).toEqual(catatan.at(-1))
  })

  it('mengabaikan harga pasar untuk tabel tingkat provinsi', () => {
    const catatan = hargaHarian[0]
    const hasil = buatBarisHargaProvinsi(provinsi, [{ ...catatan, pasar_id: 1 }])

    expect(hasil.every(({ harga }) => harga.size === 0)).toBe(true)
  })

  it('mencari potongan nama tanpa membedakan huruf besar dan kecil', () => {
    expect(cariHargaProvinsi(baris, '  jAwA  ').map(({ provinsi }) => provinsi.nama)).toEqual([
      'Jawa Barat',
      'Jawa Timur',
    ])
    expect(cariHargaProvinsi(baris, ' ').length).toBe(provinsi.length)
    expect(cariHargaProvinsi(baris, 'tidak ada')).toEqual([])
  })

  it('mengurutkan nama provinsi tanpa mengubah baris asal', () => {
    const pertama = baris[0].provinsi
    expect(urutkanHargaProvinsi(baris, { kolom: 'provinsi', arah: 'ascending' })[0].provinsi.nama).toBe('Bali')
    expect(urutkanHargaProvinsi(baris, { kolom: 'provinsi', arah: 'descending' })[0].provinsi.nama).toBe('Sumatera Utara')
    expect(baris[0].provinsi).toBe(pertama)
  })

  it('mengurutkan harga secara numerik dan meletakkan harga yang kosong di akhir', () => {
    const sebagian = buatBarisHargaProvinsi(provinsi, hargaHarian.filter((item) => item.provinsi_id !== provinsi[0].id))

    for (const arah of ['ascending', 'descending'] as const) {
      const hasil = urutkanHargaProvinsi(sebagian, { kolom: komoditasId, arah })
      const harga = hasil.flatMap((item) => {
        const catatan = item.harga.get(komoditasId)
        return catatan ? [catatan.harga] : []
      })
      const pengali = arah === 'ascending' ? 1 : -1

      expect(harga).toHaveLength(provinsi.length - 1)
      expect(harga).toEqual([...harga].sort((a, b) => pengali * (a - b)))
      expect(hasil.at(-1)?.provinsi).toEqual(provinsi[0])
    }
  })

  it('menghitung nilai terendah dan tertinggi dari harga terbaru', () => {
    const harga = baris.flatMap((item) => {
      const catatan = item.harga.get(komoditasId)
      return catatan ? [catatan.harga] : []
    })

    expect(rentangHargaProvinsi(baris).get(komoditasId)).toEqual({
      terendah: Math.min(...harga),
      tertinggi: Math.max(...harga),
    })
    expect(rentangHargaProvinsi([]).size).toBe(0)
  })
})
