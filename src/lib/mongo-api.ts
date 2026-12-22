import type { HargaHarian, Komoditas, Provinsi } from '../types'
import type { HargaFilter } from './api'

export const sumberMongo = import.meta.env.VITE_SUMBER_DATA === 'mongodb'

async function ambil<T>(url: string): Promise<T> {
  const respon = await fetch(url)
  if (!respon.ok) {
    let pesan = 'Gagal memuat data dari MongoDB'
    try {
      const isi = await respon.json() as { pesan?: string }
      if (isi.pesan) pesan = isi.pesan
    } catch {
      // Biarkan pesan bawaan.
    }
    throw new Error(pesan)
  }
  return respon.json() as Promise<T>
}

export function getKomoditasMongo(): Promise<Komoditas[]> {
  return ambil('/api/mongo/komoditas')
}

export function getProvinsiMongo(): Promise<Provinsi[]> {
  return ambil('/api/mongo/provinsi')
}

export function getHargaMongo(filter: HargaFilter = {}): Promise<HargaHarian[]> {
  const query = new URLSearchParams()
  if (filter.komoditasId !== undefined) query.set('komoditasId', String(filter.komoditasId))
  if (filter.provinsiId !== undefined) query.set('provinsiId', String(filter.provinsiId))
  if (filter.pasarId === null) query.set('pasarId', 'null')
  else if (filter.pasarId !== undefined) query.set('pasarId', String(filter.pasarId))
  if (filter.tanggalMulai) query.set('tanggalMulai', filter.tanggalMulai)
  if (filter.tanggalAkhir) query.set('tanggalAkhir', filter.tanggalAkhir)
  return ambil(`/api/mongo/harga?${query}`)
}
