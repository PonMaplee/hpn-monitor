import type { HargaHarian, Komoditas } from '../types'

export interface TitikGrafik {
  tanggal: string
  harga: number
}

export interface SeriGrafik {
  id: number
  nama: string
  satuan: string
  titik: TitikGrafik[]
}

export function pilihTick(tanggal: string[], maksimal = 7): string[] {
  if (maksimal < 2) return tanggal.slice(0, 1)
  if (tanggal.length <= maksimal) return [...tanggal]
  return Array.from({ length: maksimal }, (_, index) => tanggal[Math.round((index * (tanggal.length - 1)) / (maksimal - 1))])
}

export function susunSeriGrafik(daftar: Komoditas[], harga: HargaHarian[]): SeriGrafik[] {
  return daftar.flatMap((komoditas) => {
    const perTanggal = new Map<string, number[]>()
    for (const item of harga) {
      if (item.pasar_id !== null || item.komoditas_id !== komoditas.id) continue
      perTanggal.set(item.tanggal, [...(perTanggal.get(item.tanggal) ?? []), item.harga])
    }
    const titik = [...perTanggal.entries()]
      .sort(([tanggalA], [tanggalB]) => tanggalA.localeCompare(tanggalB))
      .map(([tanggal, nilai]) => ({
        tanggal,
        harga: Math.round(nilai.reduce((jumlah, harga) => jumlah + harga, 0) / nilai.length),
      }))
    return titik.length ? [{ id: komoditas.id, nama: komoditas.nama, satuan: komoditas.satuan, titik }] : []
  })
}
