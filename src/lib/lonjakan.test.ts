import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import type { HargaHarian } from '../types'
import {
  bacaBatasKenaikan,
  deteksiLonjakan,
  geserHari,
  selisihHari,
  tanggalPembandingLonjakan,
} from './lonjakan'

function hargaMock(tanggal: string, komoditasId: number, provinsiId: number): number {
  const baris = hargaHarian.find(
    (item) => item.tanggal === tanggal && item.komoditas_id === komoditasId && item.provinsi_id === provinsiId,
  )
  if (!baris) throw new Error(`Harga contoh tidak ada untuk ${tanggal}`)
  return baris.harga
}

function salinTanggal(asal: string, tujuan: string): HargaHarian[] {
  return hargaHarian
    .filter((item) => item.tanggal === asal)
    .map((item) => ({ ...item, tanggal: tujuan, id: item.id + 1000 }))
}

describe('geserHari', () => {
  it('mundur tujuh hari dari tanggal acuan mock', () => {
    expect(geserHari('2026-12-13', -7)).toBe('2026-12-06')
  })
})

describe('tanggalPembandingLonjakan', () => {
  it('memakai tanggal tepat 7 hari sebelumnya bila ada', () => {
    const baris = [...salinTanggal('2026-12-07', '2026-12-06'), ...hargaHarian]
    expect(tanggalPembandingLonjakan(baris, '2026-12-13')).toBe('2026-12-06')
  })

  it('memakai tanggal paling awal di jendela bila hari ke-7 tidak ada', () => {
    expect(tanggalPembandingLonjakan(hargaHarian, '2026-12-13')).toBe('2026-12-07')
  })

  it('menolak pembanding yang kurang dari 5 hari', () => {
    const pembanding = hargaMock('2026-12-07', komoditas[0].id, provinsi[0].id)
    const baris: HargaHarian[] = [
      {
        id: 1,
        komoditas_id: komoditas[0].id,
        provinsi_id: provinsi[0].id,
        pasar_id: null,
        tanggal: '2026-12-12',
        harga: pembanding,
      },
      {
        id: 2,
        komoditas_id: komoditas[0].id,
        provinsi_id: provinsi[0].id,
        pasar_id: null,
        tanggal: '2026-12-13',
        harga: Math.round(pembanding * 1.5),
      },
    ]
    expect(selisihHari('2026-12-12', '2026-12-13')).toBe(1)
    expect(tanggalPembandingLonjakan(baris, '2026-12-13')).toBeNull()
    expect(deteksiLonjakan(baris, { batasPersen: 1 }).komoditas).toEqual([])
    expect(deteksiLonjakan(baris, { batasPersen: 1 }).provinsi).toEqual([])
  })
})

describe('deteksiLonjakan', () => {
  it('tidak menandai data contoh pada batas default 10%', () => {
    const hasil = deteksiLonjakan(hargaHarian)
    expect(hasil.tanggal).toBe('2026-12-13')
    expect(hasil.tanggalPembanding).toBe('2026-12-07')
    expect(hasil.komoditas).toEqual([])
    expect(hasil.provinsi).toEqual([])
  })

  it('menandai kenaikan data contoh bila batas diturunkan', () => {
    const hasil = deteksiLonjakan(hargaHarian, { batasPersen: 1 })
    expect(hasil.provinsi.length).toBeGreaterThan(0)
    const jakarta = hasil.provinsi.find(
      (item) => item.komoditasId === komoditas[0].id && item.provinsiId === provinsi[0].id,
    )
    expect(jakarta?.harga).toBe(hargaMock('2026-12-13', komoditas[0].id, provinsi[0].id))
    expect(jakarta?.pembanding).toBe(hargaMock('2026-12-07', komoditas[0].id, provinsi[0].id))
    expect(jakarta?.persen).toBeGreaterThan(1)
  })

  it('membandingkan harga tanggal acuan dengan harga 7 hari sebelumnya', () => {
    const pembanding = hargaMock('2026-12-07', komoditas[0].id, provinsi[0].id)
    const sekarang = Math.round(pembanding * 1.2)
    const baris: HargaHarian[] = [
      {
        id: 1,
        komoditas_id: komoditas[0].id,
        provinsi_id: provinsi[0].id,
        pasar_id: null,
        tanggal: '2026-12-06',
        harga: pembanding,
      },
      {
        id: 2,
        komoditas_id: komoditas[0].id,
        provinsi_id: provinsi[0].id,
        pasar_id: null,
        tanggal: '2026-12-13',
        harga: sekarang,
      },
    ]
    const hasil = deteksiLonjakan(baris)
    expect(hasil.tanggalPembanding).toBe('2026-12-06')
    expect(hasil.provinsi).toHaveLength(1)
    expect(hasil.provinsi[0].persen).toBe(20)
    expect(hasil.komoditas).toHaveLength(1)
  })

  it('tidak menandai lonjakan nasional bila provinsi yang melapor berubah tanpa kenaikan harga', () => {
    const data: HargaHarian[] = [
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-06', harga: 12000 },
      { id: 2, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-06', harga: 12000 },
      { id: 3, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 12000 },
      { id: 4, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-13', harga: 12000 },
      { id: 5, komoditas_id: 1, provinsi_id: 3, pasar_id: null, tanggal: '2026-12-13', harga: 18000 },
    ]
    expect(deteksiLonjakan(data).komoditas).toEqual([])
    expect(deteksiLonjakan(data).provinsi).toEqual([])
  })

  it('rata-rata nasional hanya memakai provinsi yang melapor di kedua tanggal', () => {
    const baris = (id: number, provinsiId: number, tanggal: string, harga: number): HargaHarian => ({
      id,
      komoditas_id: komoditas[0].id,
      provinsi_id: provinsiId,
      pasar_id: null,
      tanggal,
      harga,
    })
    const data = [
      baris(1, provinsi[0].id, '2026-12-06', 12000),
      baris(2, provinsi[1].id, '2026-12-06', 12000),
      baris(3, provinsi[2].id, '2026-12-06', 9000),
      baris(4, provinsi[0].id, '2026-12-13', 12000),
      baris(5, provinsi[1].id, '2026-12-13', 12000),
      baris(6, provinsi[3].id, '2026-12-13', 18000),
    ]
    expect(deteksiLonjakan(data).komoditas).toEqual([])

    const naik = [...data, baris(7, provinsi[2].id, '2026-12-13', 9900)]
    expect(deteksiLonjakan(naik, { batasPersen: 2 }).komoditas).toEqual([
      expect.objectContaining({ harga: 11300, pembanding: 11000 }),
    ])
  })

  it('menghitung rata-rata nasional hanya dari provinsi yang ada di kedua tanggal', () => {
    const data: HargaHarian[] = [
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-06', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-06', harga: 10000 },
      { id: 3, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 12000 },
      { id: 4, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-13', harga: 12000 },
      { id: 5, komoditas_id: 1, provinsi_id: 3, pasar_id: null, tanggal: '2026-12-13', harga: 30000 },
    ]
    const hasil = deteksiLonjakan(data)
    expect(hasil.komoditas).toHaveLength(1)
    expect(hasil.komoditas[0].harga).toBe(12000)
    expect(hasil.komoditas[0].pembanding).toBe(10000)
    expect(hasil.komoditas[0].persen).toBe(20)
  })

  it('tidak menandai kenaikan yang tepat di batas, dan mengabaikan penurunan serta harga pasar', () => {
    const pembanding = hargaMock('2026-12-07', komoditas[0].id, provinsi[0].id)
    const tepatBatas = Math.round(pembanding * 1.1)
    const dasar: HargaHarian = {
      id: 1,
      komoditas_id: komoditas[0].id,
      provinsi_id: provinsi[0].id,
      pasar_id: null,
      tanggal: '2026-12-06',
      harga: pembanding,
    }
    expect(
      deteksiLonjakan([dasar, { ...dasar, id: 2, tanggal: '2026-12-13', harga: tepatBatas }]).provinsi,
    ).toEqual([])
    expect(
      deteksiLonjakan([dasar, { ...dasar, id: 2, tanggal: '2026-12-13', harga: Math.round(pembanding * 0.8) }]).provinsi,
    ).toEqual([])
    expect(
      deteksiLonjakan([
        dasar,
        { ...dasar, id: 2, tanggal: '2026-12-13', harga: pembanding },
        { ...dasar, id: 3, pasar_id: 9, tanggal: '2026-12-13', harga: Math.round(pembanding * 2) },
      ]).provinsi,
    ).toEqual([])
  })
})

describe('bacaBatasKenaikan', () => {
  it('menerima 10 dan 10,5, menolak kosong dan negatif', () => {
    expect(bacaBatasKenaikan('10')).toEqual({ ok: true, nilai: 10 })
    expect(bacaBatasKenaikan('10,5')).toEqual({ ok: true, nilai: 10.5 })
    expect(bacaBatasKenaikan('')).toEqual({ ok: false, pesan: 'Isi batas kenaikan.' })
    expect(bacaBatasKenaikan('-1')).toEqual({ ok: false, pesan: 'Batas kenaikan tidak boleh negatif.' })
    expect(bacaBatasKenaikan('abc').ok).toBe(false)
  })
})
