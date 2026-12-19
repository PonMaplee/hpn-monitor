import type { HargaHarian, Provinsi } from '../types'

export const JUMLAH_HARI_HARGA_PROVINSI = 90

export function batasTanggalHargaProvinsi(tanggalAkhir: string) {
  const mulai = new Date(`${tanggalAkhir}T00:00:00Z`)
  mulai.setUTCDate(mulai.getUTCDate() - JUMLAH_HARI_HARGA_PROVINSI + 1)
  return { tanggalMulai: mulai.toISOString().slice(0, 10), tanggalAkhir }
}

export interface BarisHargaProvinsi {
  provinsi: Provinsi
  harga: ReadonlyMap<number, HargaHarian>
}

export interface UrutanHargaProvinsi {
  kolom: 'provinsi' | number
  arah: 'ascending' | 'descending'
}

export function buatBarisHargaProvinsi(
  daftarProvinsi: readonly Provinsi[],
  hargaHarian: readonly HargaHarian[],
): BarisHargaProvinsi[] {
  const hargaPerProvinsi = new Map(daftarProvinsi.map(({ id }) => [id, new Map<number, HargaHarian>()]))

  for (const catatan of hargaHarian) {
    const hargaProvinsi = hargaPerProvinsi.get(catatan.provinsi_id)
    if (catatan.pasar_id !== null || !hargaProvinsi) continue

    const sebelumnya = hargaProvinsi.get(catatan.komoditas_id)
    if (!sebelumnya || catatan.tanggal > sebelumnya.tanggal) {
      hargaProvinsi.set(catatan.komoditas_id, catatan)
    }
  }

  return daftarProvinsi.map((provinsi) => ({
    provinsi,
    harga: hargaPerProvinsi.get(provinsi.id) ?? new Map(),
  }))
}

export function cariHargaProvinsi(baris: readonly BarisHargaProvinsi[], kataKunci: string) {
  const kata = kataKunci.trim().toLocaleLowerCase('id-ID')
  return baris.filter(({ provinsi }) => provinsi.nama.toLocaleLowerCase('id-ID').includes(kata))
}

export function urutkanHargaProvinsi(
  baris: readonly BarisHargaProvinsi[],
  { kolom, arah }: UrutanHargaProvinsi,
) {
  const pengali = arah === 'ascending' ? 1 : -1
  return [...baris].sort((a, b) => {
    const urutanNama = a.provinsi.nama.localeCompare(b.provinsi.nama, 'id-ID')
    if (kolom === 'provinsi') return pengali * urutanNama

    const hargaA = a.harga.get(kolom)?.harga
    const hargaB = b.harga.get(kolom)?.harga
    if (hargaA === undefined) return hargaB === undefined ? urutanNama : 1
    if (hargaB === undefined) return -1
    return pengali * (hargaA - hargaB) || urutanNama
  })
}

export function rentangHargaProvinsi(baris: readonly BarisHargaProvinsi[]) {
  const rentang = new Map<number, { terendah: number; tertinggi: number }>()

  for (const { harga } of baris) {
    for (const [id, catatan] of harga) {
      const sebelumnya = rentang.get(id)
      rentang.set(id, {
        terendah: Math.min(sebelumnya?.terendah ?? catatan.harga, catatan.harga),
        tertinggi: Math.max(sebelumnya?.tertinggi ?? catatan.harga, catatan.harga),
      })
    }
  }
  return rentang
}
