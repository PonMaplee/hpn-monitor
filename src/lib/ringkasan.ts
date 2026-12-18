import type { HargaHarian, Komoditas } from '../types'

export interface LabelHarga {
  id: number
  nama: string
  satuan: string
  harga: number
  persen: number | null
}

export interface RingkasanHari {
  tanggal: string
  sebelumnya: string | null
  label: LabelHarga[]
}

export function rataRata(nilai: number[]): number | null {
  if (nilai.length === 0) return null
  const jumlah = nilai.reduce((total, angka) => total + angka, 0)
  return Math.round(jumlah / nilai.length)
}

export function persenPerubahan(sekarang: number, sebelumnya: number | null): number | null {
  if (sebelumnya === null || sebelumnya === 0) return null
  return ((sekarang - sebelumnya) / sebelumnya) * 100
}

function hargaProvinsi(baris: HargaHarian[], komoditasId: number, tanggal: string): number[] {
  return baris
    .filter((barisHarga) => barisHarga.pasar_id === null && barisHarga.komoditas_id === komoditasId && barisHarga.tanggal === tanggal)
    .map((barisHarga) => barisHarga.harga)
}

export function susunRingkasan(daftar: Komoditas[], baris: HargaHarian[]): RingkasanHari | null {
  const tanggalUnik = [...new Set(baris.filter((barisHarga) => barisHarga.pasar_id === null).map((barisHarga) => barisHarga.tanggal))].sort()
  const tanggal = tanggalUnik.at(-1)
  if (!tanggal) return null

  const sebelumnya = tanggalUnik.length > 1 ? tanggalUnik[tanggalUnik.length - 2] : null
  const label = [...daftar]
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
    .flatMap((komoditas) => {
      const sekarang = rataRata(hargaProvinsi(baris, komoditas.id, tanggal))
      if (sekarang === null) return []
      const kemarin = sebelumnya === null ? null : rataRata(hargaProvinsi(baris, komoditas.id, sebelumnya))
      return [
        {
          id: komoditas.id,
          nama: komoditas.nama,
          satuan: komoditas.satuan,
          harga: sekarang,
          persen: persenPerubahan(sekarang, kemarin),
        },
      ]
    })

  if (label.length === 0) return null
  return { tanggal, sebelumnya, label }
}
