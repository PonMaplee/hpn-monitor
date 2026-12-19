import type { SupabaseClient } from '@supabase/supabase-js'
import * as mock from '../mocks/harga'
import type { HargaHarian, Komoditas, Pasar, Provinsi } from '../types'
import { GagalSimpan, payloadHarga } from './simpan-harga'
import { supabase } from './supabase'
import type { HargaTervalidasi } from './validasi-harga'

export interface HargaFilter {
  komoditasId?: number
  provinsiId?: number
  // undefined = semua; null = hanya harga rata-rata tingkat provinsi
  pasarId?: number | null
  tanggalMulai?: string // YYYY-MM-DD, inklusif
  tanggalAkhir?: string // YYYY-MM-DD, inklusif
}

// PostgREST memotong hasil di 1000 baris tanpa error, jadi harga diambil per halaman.
export const UKURAN_HALAMAN = 1000

const KOLOM_HARGA = 'id, komoditas_id, provinsi_id, pasar_id, tanggal, harga'
const KOLOM_PASAR = 'id, nama, provinsi_id, kota'

interface HasilQuery<T> {
  data: T[] | null
  error: { message: string } | null
}

function periksa<T>({ data, error }: HasilQuery<T>): T[] {
  if (error) throw new Error(`Gagal memuat data dari Supabase: ${error.message}`)
  return data ?? []
}

const urutNama = <T extends { nama: string }>(a: T, b: T) => a.nama.localeCompare(b.nama, 'id')

export function saringHarga(data: HargaHarian[], filter: HargaFilter): HargaHarian[] {
  return data
    .filter(
      (h) =>
        (filter.komoditasId === undefined || h.komoditas_id === filter.komoditasId) &&
        (filter.provinsiId === undefined || h.provinsi_id === filter.provinsiId) &&
        (filter.pasarId === undefined || h.pasar_id === filter.pasarId) &&
        (filter.tanggalMulai === undefined || h.tanggal >= filter.tanggalMulai) &&
        (filter.tanggalAkhir === undefined || h.tanggal <= filter.tanggalAkhir),
    )
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.id - b.id)
}

export function buatApi(client: SupabaseClient | null) {
  async function getKomoditas(): Promise<Komoditas[]> {
    if (!client) return [...mock.komoditas].sort(urutNama)
    return periksa<Komoditas>(await client.from('komoditas').select('id, nama, satuan').order('nama'))
  }

  async function getProvinsi(): Promise<Provinsi[]> {
    if (!client) return [...mock.provinsi].sort((a, b) => a.kode.localeCompare(b.kode))
    return periksa<Provinsi>(await client.from('provinsi').select('id, kode, nama').order('kode'))
  }

  async function getHarga(filter: HargaFilter = {}): Promise<HargaHarian[]> {
    if (!client) return saringHarga(mock.hargaHarian, filter)

    const hasil: HargaHarian[] = []
    for (let dari = 0; ; dari += UKURAN_HALAMAN) {
      let query = client.from('harga_harian').select(KOLOM_HARGA)
      if (filter.komoditasId !== undefined) query = query.eq('komoditas_id', filter.komoditasId)
      if (filter.provinsiId !== undefined) query = query.eq('provinsi_id', filter.provinsiId)
      if (filter.pasarId === null) query = query.is('pasar_id', null)
      else if (filter.pasarId !== undefined) query = query.eq('pasar_id', filter.pasarId)
      if (filter.tanggalMulai !== undefined) query = query.gte('tanggal', filter.tanggalMulai)
      if (filter.tanggalAkhir !== undefined) query = query.lte('tanggal', filter.tanggalAkhir)

      const halaman = periksa<HargaHarian>(
        await query.order('tanggal').order('id').range(dari, dari + UKURAN_HALAMAN - 1),
      )
      hasil.push(...halaman)
      if (halaman.length < UKURAN_HALAMAN) return hasil
    }
  }

  async function getPasar(provinsiId: number): Promise<Pasar[]> {
    if (!Number.isInteger(provinsiId) || provinsiId <= 0) return []
    // Mock belum memuat pasar. Nama pasar tidak dikarang di sini.
    if (!client) return []
    return periksa<Pasar>(
      await client.from('pasar').select(KOLOM_PASAR).eq('provinsi_id', provinsiId).order('nama'),
    )
  }

  async function simpanHargaHarian(nilai: HargaTervalidasi): Promise<void> {
    if (!client) {
      throw new GagalSimpan('KONEKSI_KOSONG', 'Database belum terhubung')
    }
    const { error } = await client.from('harga_harian').insert(payloadHarga(nilai))
    if (error) throw error
  }

  return { getKomoditas, getProvinsi, getHarga, getPasar, simpanHargaHarian }
}

export const { getKomoditas, getProvinsi, getHarga, getPasar, simpanHargaHarian } = buatApi(supabase)
