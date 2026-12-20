import type { HargaHarian, Provinsi } from '../types'
import { buatBarisHargaProvinsi } from './harga-provinsi'
import { rataRata } from './ringkasan'

export function bacaIdKomoditas(nilai: string | undefined): number | null {
  if (!nilai || !/^[1-9]\d*$/.test(nilai)) return null
  const id = Number(nilai)
  return Number.isSafeInteger(id) ? id : null
}

export function ringkasHargaKomoditas(
  komoditasId: number,
  daftarProvinsi: readonly Provinsi[],
  hargaHarian: readonly HargaHarian[],
) {
  const idProvinsi = new Set(daftarProvinsi.map(({ id }) => id))
  const hargaKomoditas = hargaHarian.filter(({ komoditas_id, pasar_id, provinsi_id }) =>
    komoditas_id === komoditasId && pasar_id === null && idProvinsi.has(provinsi_id),
  )
  const tanggal = hargaKomoditas.reduce((terbaru, catatan) => catatan.tanggal > terbaru ? catatan.tanggal : terbaru, '')
  if (!tanggal) return null

  const hargaPadaTanggal = hargaKomoditas.filter((catatan) => catatan.tanggal === tanggal)
  const baris = buatBarisHargaProvinsi(daftarProvinsi, hargaPadaTanggal)
    .map(({ provinsi, harga }) => ({ provinsi, harga: harga.get(komoditasId)?.harga ?? null }))
    .sort((a, b) => a.provinsi.nama.localeCompare(b.provinsi.nama, 'id-ID'))
  const nilai = baris.flatMap(({ harga }) => harga === null ? [] : [harga])
  const rataRataNasional = rataRata(nilai)
  if (rataRataNasional === null) return null

  const terendah = Math.min(...nilai)
  const tertinggi = Math.max(...nilai)
  return {
    tanggal,
    baris,
    rataRataNasional,
    terendah: { harga: terendah, provinsi: baris.filter(({ harga }) => harga === terendah).map(({ provinsi }) => provinsi) },
    tertinggi: { harga: tertinggi, provinsi: baris.filter(({ harga }) => harga === tertinggi).map(({ provinsi }) => provinsi) },
    jumlahBerharga: nilai.length,
  }
}
