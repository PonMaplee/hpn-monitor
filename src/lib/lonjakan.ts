import type { HargaHarian } from '../types'
import { persenPerubahan, rataRata } from './ringkasan'

export const BATAS_LONJAKAN_DEFAULT = 10
export const JENDELA_LONJAKAN_HARI = 7
export const JARAK_PEMBANDING_MINIMAL_HARI = 5

export interface LonjakanProvinsi {
  komoditasId: number
  provinsiId: number
  tanggal: string
  tanggalPembanding: string
  harga: number
  pembanding: number
  persen: number
}

export interface LonjakanKomoditas {
  komoditasId: number
  tanggal: string
  tanggalPembanding: string
  harga: number
  pembanding: number
  persen: number
}

export interface HasilLonjakan {
  tanggal: string | null
  tanggalPembanding: string | null
  komoditas: LonjakanKomoditas[]
  provinsi: LonjakanProvinsi[]
}

export function geserHari(tanggal: string, hari: number): string {
  const tahun = Number(tanggal.slice(0, 4))
  const bulan = Number(tanggal.slice(5, 7))
  const tanggalHari = Number(tanggal.slice(8, 10))
  const hasil = new Date(Date.UTC(tahun, bulan - 1, tanggalHari))
  hasil.setUTCDate(hasil.getUTCDate() + hari)
  return hasil.toISOString().slice(0, 10)
}

function hargaProvinsi(baris: HargaHarian[]): HargaHarian[] {
  return baris.filter((item) => item.pasar_id === null)
}

function tanggalAcuan(baris: HargaHarian[]): string | null {
  if (baris.length === 0) return null
  return baris.reduce((terbaru, item) => (item.tanggal > terbaru ? item.tanggal : terbaru), baris[0].tanggal)
}

export function selisihHari(awal: string, akhir: string): number {
  const mulai = Date.UTC(Number(awal.slice(0, 4)), Number(awal.slice(5, 7)) - 1, Number(awal.slice(8, 10)))
  const selesai = Date.UTC(Number(akhir.slice(0, 4)), Number(akhir.slice(5, 7)) - 1, Number(akhir.slice(8, 10)))
  return Math.round((selesai - mulai) / 86_400_000)
}

export function tanggalPembandingLonjakan(
  baris: HargaHarian[],
  tanggal: string,
  jendelaHari = JENDELA_LONJAKAN_HARI,
): string | null {
  const awal = geserHari(tanggal, -jendelaHari)
  const tanggalAda = [...new Set(hargaProvinsi(baris).map((item) => item.tanggal))]
  const kandidat = tanggalAda.includes(awal)
    ? awal
    : tanggalAda.filter((item) => item > awal && item < tanggal).sort()[0]
  if (!kandidat) return null
  if (selisihHari(kandidat, tanggal) < JARAK_PEMBANDING_MINIMAL_HARI) return null
  return kandidat
}

function hargaPada(
  baris: HargaHarian[],
  komoditasId: number,
  provinsiId: number,
  tanggal: string,
): number | null {
  const cocok = baris.find(
    (item) => item.komoditas_id === komoditasId && item.provinsi_id === provinsiId && item.tanggal === tanggal,
  )
  return cocok ? cocok.harga : null
}

function lonjakanJikaNaik(
  harga: number,
  pembanding: number,
  batasPersen: number,
): number | null {
  const persen = persenPerubahan(harga, pembanding)
  if (persen === null || persen <= batasPersen) return null
  return persen
}

export function deteksiLonjakan(
  harga: HargaHarian[],
  opsi: { batasPersen?: number; jendelaHari?: number } = {},
): HasilLonjakan {
  const batas = opsi.batasPersen ?? BATAS_LONJAKAN_DEFAULT
  const jendela = opsi.jendelaHari ?? JENDELA_LONJAKAN_HARI
  const baris = hargaProvinsi(harga)
  const tanggal = tanggalAcuan(baris)
  if (!tanggal) return { tanggal: null, tanggalPembanding: null, komoditas: [], provinsi: [] }

  const pembandingTanggal = tanggalPembandingLonjakan(baris, tanggal, jendela)
  if (!pembandingTanggal) {
    return { tanggal, tanggalPembanding: null, komoditas: [], provinsi: [] }
  }

  const provinsi: LonjakanProvinsi[] = []
  const kunciProvinsi = new Set(
    baris
      .filter((item) => item.tanggal === tanggal)
      .map((item) => `${item.komoditas_id}:${item.provinsi_id}`),
  )

  for (const kunci of kunciProvinsi) {
    const [komoditasId, provinsiId] = kunci.split(':').map(Number)
    const sekarang = hargaPada(baris, komoditasId, provinsiId, tanggal)
    const sebelumnya = hargaPada(baris, komoditasId, provinsiId, pembandingTanggal)
    if (sekarang === null || sebelumnya === null) continue
    const persen = lonjakanJikaNaik(sekarang, sebelumnya, batas)
    if (persen === null) continue
    provinsi.push({
      komoditasId,
      provinsiId,
      tanggal,
      tanggalPembanding: pembandingTanggal,
      harga: sekarang,
      pembanding: sebelumnya,
      persen,
    })
  }

  const komoditasIds = [...new Set(baris.filter((item) => item.tanggal === tanggal).map((item) => item.komoditas_id))]
  const komoditas: LonjakanKomoditas[] = []
  for (const komoditasId of komoditasIds) {
    const pasangan = baris
      .filter((item) => item.komoditas_id === komoditasId && item.tanggal === tanggal)
      .map((item) => [item.harga, hargaPada(baris, komoditasId, item.provinsi_id, pembandingTanggal)] as const)
      .filter((item): item is readonly [number, number] => item[1] !== null)
    const sekarang = rataRata(pasangan.map(([harga]) => harga))
    const sebelumnya = rataRata(pasangan.map(([, harga]) => harga))
    if (sekarang === null || sebelumnya === null) continue
    const persen = lonjakanJikaNaik(sekarang, sebelumnya, batas)
    if (persen === null) continue
    komoditas.push({
      komoditasId,
      tanggal,
      tanggalPembanding: pembandingTanggal,
      harga: sekarang,
      pembanding: sebelumnya,
      persen,
    })
  }

  komoditas.sort((a, b) => b.persen - a.persen || a.komoditasId - b.komoditasId)
  provinsi.sort(
    (a, b) => b.persen - a.persen || a.provinsiId - b.provinsiId || a.komoditasId - b.komoditasId,
  )
  return { tanggal, tanggalPembanding: pembandingTanggal, komoditas, provinsi }
}

export function bacaBatasKenaikan(teks: string): { ok: true; nilai: number } | { ok: false; pesan: string } {
  const bersih = teks.trim().replace(',', '.')
  if (bersih === '') return { ok: false, pesan: 'Isi batas kenaikan.' }
  if (bersih.startsWith('-')) return { ok: false, pesan: 'Batas kenaikan tidak boleh negatif.' }
  if (!/^\d+(\.\d+)?$/.test(bersih)) return { ok: false, pesan: 'Batas kenaikan harus angka, contoh 10.' }
  const nilai = Number(bersih)
  if (!Number.isFinite(nilai)) return { ok: false, pesan: 'Batas kenaikan harus angka, contoh 10.' }
  if (nilai > 1000) return { ok: false, pesan: 'Batas kenaikan terlalu besar.' }
  return { ok: true, nilai }
}
