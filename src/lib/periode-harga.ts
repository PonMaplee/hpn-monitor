import { hargaHarian } from '../mocks/harga'
import { tanggalHariIniWit } from './validasi-harga'

const tanggalAkhirContoh = hargaHarian.reduce((akhir, { tanggal }) => tanggal > akhir ? tanggal : akhir, '')

export function tanggalAcuanHarga(tersedia: boolean, sekarang = new Date()): string {
  return tersedia || !tanggalAkhirContoh ? tanggalHariIniWit(sekarang) : tanggalAkhirContoh
}
