import { describe, expect, it } from 'vitest'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import { bacaIdKomoditas, ringkasHargaKomoditas } from './detail-komoditas'

const komoditasId = komoditas[0].id
const tanggalTerbaru = hargaHarian.at(-1)!.tanggal
const hargaTerbaru = hargaHarian.filter(({ komoditas_id, tanggal }) =>
  komoditas_id === komoditasId && tanggal === tanggalTerbaru,
)

describe('id komoditas', () => {
  it('membaca id numerik positif', () => {
    expect(bacaIdKomoditas(String(komoditasId))).toBe(komoditasId)
  })

  it.each([undefined, '', '0', '-3', '2.5', '2abc', '9007199254740992'])('menolak id %s', (id) => {
    expect(bacaIdKomoditas(id)).toBeNull()
  })
})

describe('ringkasan detail komoditas', () => {
  it('menghitung rata-rata dan ekstrem dari satu tanggal terbaru tanpa harga pasar', () => {
    const catatanPasarBaru = { ...hargaTerbaru[0], pasar_id: 1, tanggal: '2026-12-14' }
    const hasil = ringkasHargaKomoditas(komoditasId, provinsi, [catatanPasarBaru, ...hargaHarian])
    const nilai = hargaTerbaru.map(({ harga }) => harga)
    const terendah = Math.min(...nilai)
    const tertinggi = Math.max(...nilai)

    expect(hasil).toMatchObject({
      tanggal: tanggalTerbaru,
      rataRataNasional: Math.round(nilai.reduce((jumlah, harga) => jumlah + harga, 0) / nilai.length),
      terendah: { harga: terendah },
      tertinggi: { harga: tertinggi },
      jumlahBerharga: nilai.length,
    })
    expect(hasil?.terendah.provinsi.map(({ id }) => id))
      .toEqual(hargaTerbaru.filter(({ harga }) => harga === terendah).map(({ provinsi_id }) => provinsi_id))
    expect(hasil?.tertinggi.provinsi.map(({ id }) => id))
      .toEqual(hargaTerbaru.filter(({ harga }) => harga === tertinggi).map(({ provinsi_id }) => provinsi_id))
  })

  it('mempertahankan seluruh provinsi yang seri dan tidak mengisi harga memakai tanggal lama', () => {
    const [a, b] = hargaTerbaru
    const hasil = ringkasHargaKomoditas(komoditasId, provinsi, [
      ...hargaHarian.filter(({ tanggal }) => tanggal < tanggalTerbaru),
      a,
      { ...b, harga: a.harga },
      { ...a, tanggal: '2026-12-14', provinsi_id: -1 },
    ])
    const provinsiSeri = provinsi.filter(({ id }) => id === a.provinsi_id || id === b.provinsi_id)
      .sort((kiri, kanan) => kiri.nama.localeCompare(kanan.nama, 'id-ID'))

    expect(hasil?.tanggal).toBe(tanggalTerbaru)
    expect(hasil?.terendah).toEqual({ harga: a.harga, provinsi: provinsiSeri })
    expect(hasil?.tertinggi).toEqual({ harga: a.harga, provinsi: provinsiSeri })
    expect(hasil?.baris.filter(({ harga }) => harga === null)).toHaveLength(provinsi.length - 2)
  })

  it('mengembalikan null jika komoditas belum memiliki harga tingkat provinsi', () => {
    expect(ringkasHargaKomoditas(komoditasId, provinsi, [])).toBeNull()
    expect(ringkasHargaKomoditas(komoditasId, [], hargaHarian)).toBeNull()
  })
})
