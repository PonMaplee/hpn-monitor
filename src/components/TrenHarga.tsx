import { useMemo, useState } from 'react'
import { pilihTick, susunSeriGrafik } from '../lib/grafik'
import { formatRupiah, formatTanggal } from '../lib/format'
import type { HargaHarian, Komoditas } from '../types'

type Status = 'memuat' | 'siap' | 'kosong' | 'galat'
const warnaGaris = ['#1f3a5f', '#8e3a12', '#1e7a46', '#6a4c93', '#5b605c']
const lebar = 720
const tinggi = 300
const tepi = { atas: 20, kanan: 18, bawah: 46, kiri: 78 }

interface TitikAktif {
  komoditasId: number
  tanggal: string
}

function posisiY(harga: number, minimum: number, maksimum: number) {
  const ruang = tinggi - tepi.atas - tepi.bawah
  return tinggi - tepi.bawah - ((harga - minimum) / (maksimum - minimum || 1)) * ruang
}

export default function TrenHarga({ status, komoditas, harga }: { status: Status; komoditas: Komoditas[]; harga: HargaHarian[] }) {
  const [dipilih, setDipilih] = useState<number[] | null>(null)
  const [titikAktif, setTitikAktif] = useState<TitikAktif | null>(null)
  const seri = useMemo(() => susunSeriGrafik(komoditas, harga), [komoditas, harga])
  const idDipilih = dipilih ?? seri.slice(0, 1).map((item) => item.id)
  const aktif = useMemo(() => seri.filter((item) => idDipilih.includes(item.id)).slice(0, 5), [seri, idDipilih])
  const semuaTitik = aktif.flatMap((item) => item.titik)
  const minimum = semuaTitik.length ? Math.min(...semuaTitik.map((item) => item.harga)) : 0
  const maksimum = Math.max(...semuaTitik.map((item) => item.harga), minimum + 1)
  const tanggal = [...new Set(semuaTitik.map((item) => item.tanggal))].sort()
  const labelTanggal = pilihTick(tanggal)
  const titikNavigasi = aktif.flatMap((item) => item.titik.map((titik) => ({ ...titik, komoditasId: item.id, nama: item.nama, satuan: item.satuan })))
  const indeksTitikAktif = titikAktif ? titikNavigasi.findIndex((item) => item.komoditasId === titikAktif.komoditasId && item.tanggal === titikAktif.tanggal) : -1
  const dataTitikAktif = indeksTitikAktif >= 0 ? titikNavigasi[indeksTitikAktif] : null
  const kiri = tepi.kiri
  const kanan = lebar - tepi.kanan
  const xUntuk = (tgl: string) => kiri + (tanggal.length < 2 ? (kanan - kiri) / 2 : (tanggal.indexOf(tgl) / (tanggal.length - 1)) * (kanan - kiri))
  const nilaiSumbu = Array.from({ length: 4 }, (_, index) => minimum + ((maksimum - minimum) * index) / 3)

  return (
    <section className="mt-10 min-w-0 max-w-full" aria-labelledby="judul-tren">
      <h2 id="judul-tren" className="text-xl font-semibold">Bagaimana perubahan harga dari hari ke hari?</h2>
      <p className="mt-1 text-sm text-tinta-redup">Rata-rata harga tingkat provinsi, dalam Rupiah. Sentuh titik atau gunakan panah kiri dan kanan untuk melihat nilainya.</p>
      {status === 'memuat' && <p className="mt-3 text-tinta-redup" role="status">Memuat riwayat harga.</p>}
      {status === 'galat' && <p className="mt-3 text-tinta-redup">Grafik belum dapat ditampilkan sampai data berhasil dimuat.</p>}
      {status === 'kosong' && <p className="mt-3 text-tinta-redup">Belum ada riwayat harga untuk digambarkan.</p>}
      {status === 'siap' && (
        <>
          <fieldset className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <legend className="sr-only">Pilih komoditas yang ditampilkan</legend>
            {idDipilih.length === 5 && <p className="basis-full text-sm text-tinta-redup">Maksimal 5 komoditas sekaligus.</p>}
            {seri.map((item) => (
              <label key={item.id} className={`inline-flex min-h-11 items-center gap-2 text-sm ${!idDipilih.includes(item.id) && idDipilih.length >= 5 ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                <input
                  className="size-4 accent-nila disabled:cursor-not-allowed disabled:opacity-50"
                  type="checkbox"
                  checked={idDipilih.includes(item.id)}
                  disabled={!idDipilih.includes(item.id) && idDipilih.length >= 5}
                  onChange={(event) => {
                    const terbaru = event.target.checked
                      ? [...idDipilih, item.id]
                      : idDipilih.filter((id) => id !== item.id)
                    setDipilih(terbaru)
                    setTitikAktif(null)
                  }}
                />
                {item.nama}
              </label>
            ))}
          </fieldset>
          {aktif.length === 0 ? (
            <p className="mt-3 text-tinta-redup">Pilih setidaknya satu komoditas untuk melihat grafik.</p>
          ) : (
            <div
              className="mt-3 min-w-0 max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nila"
              role="group"
              aria-label="Grafik tren harga. Gunakan panah kiri dan kanan untuk membaca titik data."
              tabIndex={0}
              onFocus={() => {
                if (!titikAktif && titikNavigasi[0]) setTitikAktif({ komoditasId: titikNavigasi[0].komoditasId, tanggal: titikNavigasi[0].tanggal })
              }}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !titikNavigasi.length) return
                event.preventDefault()
                const langkah = event.key === 'ArrowRight' ? 1 : -1
                const berikutnya = (indeksTitikAktif + langkah + titikNavigasi.length) % titikNavigasi.length
                const titik = titikNavigasi[berikutnya]
                setTitikAktif({ komoditasId: titik.komoditasId, tanggal: titik.tanggal })
              }}
            >
              <svg
                className="h-auto min-w-[600px] cursor-pointer"
                viewBox={`0 0 ${lebar} ${tinggi}`}
                role="img"
                aria-label={`Tren harga ${aktif.map((item) => item.nama).join(', ')}`}
                onClick={(event) => {
                  const batas = event.currentTarget.getBoundingClientRect()
                  const x = ((event.clientX - batas.left) / (batas.width || lebar)) * lebar
                  const y = ((event.clientY - batas.top) / (batas.height || tinggi)) * tinggi
                  const pertama = titikNavigasi[0]
                  if (!pertama) return
                  const titik = titikNavigasi.slice(1).reduce((terdekat, calon) => {
                    const jarak = (xUntuk(calon.tanggal) - x) ** 2 + (posisiY(calon.harga, minimum, maksimum) - y) ** 2
                    const jarakTerdekat = (xUntuk(terdekat.tanggal) - x) ** 2 + (posisiY(terdekat.harga, minimum, maksimum) - y) ** 2
                    return jarak < jarakTerdekat ? calon : terdekat
                  }, pertama)
                  setTitikAktif({ komoditasId: titik.komoditasId, tanggal: titik.tanggal })
                }}
              >
                {nilaiSumbu.map((nilai, index) => {
                  const y = posisiY(nilai, minimum, maksimum)
                  return <g key={index}>
                    <line x1={kiri} x2={kanan} y1={y} y2={y} stroke="var(--color-garis)" />
                    <text x={kiri - 10} y={y + 5} textAnchor="end" fill="var(--color-tinta-redup)" fontSize="12">{formatRupiah(Math.round(nilai))}</text>
                  </g>
                })}
                {labelTanggal.map((tgl, index) => <text key={tgl} x={xUntuk(tgl)} y={tinggi - 12} textAnchor={index === 0 ? 'start' : index === labelTanggal.length - 1 ? 'end' : 'middle'} fill="var(--color-tinta-redup)" fontSize="12">{formatTanggal(tgl)}</text>)}
                {aktif.map((item, index) => {
                  const warna = seri.findIndex((s) => s.id === item.id) === 0 ? 'var(--color-nila)' : warnaGaris[seri.findIndex((s) => s.id === item.id) % warnaGaris.length]
                  const koordinat = item.titik.map((titik) => `${xUntuk(titik.tanggal)},${posisiY(titik.harga, minimum, maksimum)}`).join(' ')
                  return <g key={item.id}>
                    {item.titik.length > 1 && <polyline points={koordinat} fill="none" stroke={warna} strokeWidth={index === 0 ? 3 : 1.5} opacity={index === 0 ? 1 : 0.7} />}
                    {item.titik.map((titik) => (
                      <g key={titik.tanggal} aria-hidden="true" onPointerEnter={() => setTitikAktif({ komoditasId: item.id, tanggal: titik.tanggal })}>
                        <circle className="cursor-pointer" cx={xUntuk(titik.tanggal)} cy={posisiY(titik.harga, minimum, maksimum)} r="27" fill="transparent" />
                        <circle cx={xUntuk(titik.tanggal)} cy={posisiY(titik.harga, minimum, maksimum)} r="4" fill="var(--color-kertas)" stroke={warna} strokeWidth="2" pointerEvents="none" />
                      </g>
                    ))}
                  </g>
                })}
              </svg>
            </div>
          )}
          {dataTitikAktif && <p className="mt-2 text-sm text-tinta" role="status" aria-live="polite">{dataTitikAktif.nama}, {formatTanggal(dataTitikAktif.tanggal)}: {formatRupiah(dataTitikAktif.harga)}/{dataTitikAktif.satuan}</p>}
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {aktif.map((item) => {
              const warna = seri.findIndex((s) => s.id === item.id) === 0 ? 'var(--color-nila)' : warnaGaris[seri.findIndex((s) => s.id === item.id) % warnaGaris.length]
              return <li key={item.id} className="flex items-center gap-2"><span aria-hidden="true" className="inline-block h-0.5 w-5" style={{ backgroundColor: warna }} />{item.nama}</li>
            })}
          </ul>
        </>
      )}
    </section>
  )
}
