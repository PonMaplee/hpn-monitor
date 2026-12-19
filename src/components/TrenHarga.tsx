import { useMemo, useState } from 'react'
import { susunSeriGrafik } from '../lib/grafik'
import { formatRupiah, formatTanggal } from '../lib/format'
import type { HargaHarian, Komoditas } from '../types'

type Status = 'memuat' | 'siap' | 'kosong' | 'galat'
const warnaGaris = ['#1f3a5f', '#8e3a12', '#1e7a46', '#6a4c93', '#5b605c']
const lebar = 720
const tinggi = 300
const tepi = { atas: 20, kanan: 18, bawah: 46, kiri: 78 }

function posisiY(harga: number, minimum: number, maksimum: number) {
  const ruang = tinggi - tepi.atas - tepi.bawah
  return tinggi - tepi.bawah - ((harga - minimum) / (maksimum - minimum || 1)) * ruang
}

export default function TrenHarga({ status, komoditas, harga }: { status: Status; komoditas: Komoditas[]; harga: HargaHarian[] }) {
  const [dipilih, setDipilih] = useState<number[] | null>(null)
  const seri = useMemo(() => susunSeriGrafik(komoditas, harga), [komoditas, harga])
  const idDipilih = dipilih ?? seri.slice(0, 1).map((item) => item.id)
  const aktif = useMemo(() => seri.filter((item) => idDipilih.includes(item.id)).slice(0, 5), [seri, idDipilih])
  const semuaTitik = aktif.flatMap((item) => item.titik)
  const minimum = semuaTitik.length ? Math.min(...semuaTitik.map((item) => item.harga)) : 0
  const maksimum = Math.max(...semuaTitik.map((item) => item.harga), minimum + 1)
  const tanggal = [...new Set(semuaTitik.map((item) => item.tanggal))].sort()
  const kiri = tepi.kiri
  const kanan = lebar - tepi.kanan
  const xUntuk = (tgl: string) => kiri + (tanggal.length < 2 ? (kanan - kiri) / 2 : (tanggal.indexOf(tgl) / (tanggal.length - 1)) * (kanan - kiri))
  const nilaiSumbu = Array.from({ length: 4 }, (_, index) => minimum + ((maksimum - minimum) * index) / 3)

  return (
    <section className="mt-10" aria-labelledby="judul-tren">
      <h2 id="judul-tren" className="text-xl font-semibold">Bagaimana perubahan harga dari hari ke hari?</h2>
      <p className="mt-1 text-sm text-tinta-redup">Rata-rata harga tingkat provinsi, dalam Rupiah.</p>
      {status === 'memuat' && <p className="mt-3 text-tinta-redup" role="status">Memuat riwayat harga.</p>}
      {status === 'galat' && <p className="mt-3 text-tinta-redup">Grafik belum dapat ditampilkan sampai data berhasil dimuat.</p>}
      {status === 'kosong' && <p className="mt-3 text-tinta-redup">Belum ada riwayat harga untuk digambarkan.</p>}
      {status === 'siap' && (
        <>
          <fieldset className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <legend className="sr-only">Pilih komoditas yang ditampilkan</legend>
            {seri.map((item) => (
              <label key={item.id} className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input
                  className="size-4 accent-nila"
                  type="checkbox"
                  checked={idDipilih.includes(item.id)}
                  onChange={(event) => setDipilih((sebelumnya) => event.target.checked
                    ? (sebelumnya ?? seri.slice(0, 1).map((seriAktif) => seriAktif.id)).length < 5 ? [...(sebelumnya ?? seri.slice(0, 1).map((seriAktif) => seriAktif.id)), item.id] : sebelumnya
                    : (sebelumnya ?? seri.slice(0, 1).map((seriAktif) => seriAktif.id)).filter((id) => id !== item.id))}
                />
                {item.nama}
              </label>
            ))}
          </fieldset>
          {aktif.length === 0 ? (
            <p className="mt-3 text-tinta-redup">Pilih setidaknya satu komoditas untuk melihat grafik.</p>
          ) : (
            <div className="mt-3 overflow-x-auto" role="region" aria-label="Grafik tren harga, geser untuk melihat seluruh grafik" tabIndex={0}>
              <svg className="h-auto min-w-[600px]" viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-label={`Tren harga ${aktif.map((item) => item.nama).join(', ')}`}>
                {nilaiSumbu.map((nilai, index) => {
                  const y = posisiY(nilai, minimum, maksimum)
                  return <g key={index}>
                    <line x1={kiri} x2={kanan} y1={y} y2={y} stroke="#e4dfd3" />
                    <text x={kiri - 10} y={y + 5} textAnchor="end" fill="#5b605c" fontSize="12">{formatRupiah(Math.round(nilai))}</text>
                  </g>
                })}
                {tanggal.map((tgl, index) => <text key={tgl} x={xUntuk(tgl)} y={tinggi - 12} textAnchor={index === 0 ? 'start' : index === tanggal.length - 1 ? 'end' : 'middle'} fill="#5b605c" fontSize="12">{formatTanggal(tgl)}</text>)}
                {aktif.map((item, index) => {
                  const warna = warnaGaris[seri.findIndex((s) => s.id === item.id) % warnaGaris.length]
                  const koordinat = item.titik.map((titik) => `${xUntuk(titik.tanggal)},${posisiY(titik.harga, minimum, maksimum)}`).join(' ')
                  return <g key={item.id}>
                    {item.titik.length > 1 && <polyline points={koordinat} fill="none" stroke={warna} strokeWidth={index === 0 ? 3 : 2} />}
                    {item.titik.map((titik) => <circle key={titik.tanggal} cx={xUntuk(titik.tanggal)} cy={posisiY(titik.harga, minimum, maksimum)} r="4" fill="#faf8f3" stroke={warna} strokeWidth="2" tabIndex={0}>
                      <title>{`${item.nama}, ${formatTanggal(titik.tanggal)}: ${formatRupiah(titik.harga)}/${item.satuan}`}</title>
                    </circle>)}
                  </g>
                })}
              </svg>
            </div>
          )}
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {aktif.map((item) => <li key={item.id} className="flex items-center gap-2"><span aria-hidden="true" className="inline-block h-0.5 w-5" style={{ backgroundColor: warnaGaris[seri.findIndex((s) => s.id === item.id) % warnaGaris.length] }} />{item.nama}</li>)}
          </ul>
        </>
      )}
    </section>
  )
}
