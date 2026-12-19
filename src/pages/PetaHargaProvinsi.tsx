import { useState, type KeyboardEvent } from 'react'
import { formatRupiah, formatTanggal } from '../lib/format'
import type { BarisHargaProvinsi } from '../lib/harga-provinsi'
import { buatSkalaHarga, warnaGarisHarga, warnaHarga, warnaTanpaHarga } from '../lib/skala-harga'
import type { Komoditas } from '../types'
import peta from './peta-indonesia.json'

const SUMBER_PETA = 'https://github.com/ardian28/GeoJson-Indonesia-38-Provinsi/tree/486e89ca57c9f9910991dbf00afca26297b3baa3'
const wilayah = [...peta.provinsi].sort((a, b) => a.nama.localeCompare(b.nama, 'id-ID'))
const kelasPilihan = 'min-h-11 w-full cursor-pointer rounded-md border border-garis-tegas bg-permukaan px-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-nila'
const arsiranTanpaHarga = 'repeating-linear-gradient(135deg, var(--color-garis) 0 3px, var(--color-tinta-redup) 3px 4px)'
const langkahPanah = new Map([['ArrowLeft', -1], ['ArrowUp', -1], ['ArrowRight', 1], ['ArrowDown', 1]])

interface PropsPeta {
  baris: readonly BarisHargaProvinsi[]
  komoditas: readonly Komoditas[]
  rentang: ReadonlyMap<number, { terendah: number; tertinggi: number }>
}

export default function PetaHargaProvinsi({ baris, komoditas, rentang }: PropsPeta) {
  const [komoditasId, setKomoditasId] = useState(komoditas[0].id)
  const [kodeProvinsi, setKodeProvinsi] = useState('')
  const [kodeFokus, setKodeFokus] = useState(wilayah[0].kode)
  const pilihan = komoditas.find(({ id }) => id === komoditasId) ?? komoditas[0]
  const provinsiDipilih = wilayah.find(({ kode }) => kode === kodeProvinsi)
  const hargaPerKode = new Map(baris.map((item) => [item.provinsi.kode, item.harga.get(pilihan.id)]))
  const hargaDipilih = hargaPerKode.get(kodeProvinsi)
  const batas = rentang.get(pilihan.id)
  const skala = batas ? buatSkalaHarga(batas.terendah, batas.tertinggi) : []

  function pilihProvinsi(kode: string) {
    setKodeProvinsi(kode)
    if (kode) setKodeFokus(kode)
  }

  function kendalikanPeta(event: KeyboardEvent<SVGPathElement>, kode: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      pilihProvinsi(kode)
      return
    }

    const langkah = langkahPanah.get(event.key)
    if (!langkah) return
    event.preventDefault()

    const indeks = wilayah.findIndex((item) => item.kode === kode)
    const tujuan = wilayah[(indeks + langkah + wilayah.length) % wilayah.length]
    event.currentTarget.ownerSVGElement?.querySelector<SVGPathElement>(`[data-kode="${tujuan.kode}"]`)?.focus()
  }

  return (
    <section
      className="mt-6 border border-garis bg-permukaan p-4 sm:p-6"
      aria-labelledby="judul-peta-harga"
      aria-describedby="sumber-harga-provinsi periode-harga-provinsi"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="judul-peta-harga" className="text-xl font-semibold">Peta sebaran harga</h2>
        {rentang.size > 0 && (
          <a href="#tabel-harga-provinsi" className="inline-flex min-h-11 items-center text-sm font-semibold text-nila underline underline-offset-2">
            Ke tabel harga
          </a>
        )}
      </div>
      <div className="mt-4 grid max-w-xl gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold" htmlFor="komoditas-peta">Komoditas</label>
          <select
            id="komoditas-peta"
            className={kelasPilihan}
            value={pilihan.id}
            onChange={(event) => setKomoditasId(Number(event.target.value))}
          >
            {komoditas.map(({ id, nama }) => <option key={id} value={id}>{nama}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm font-semibold" htmlFor="provinsi-peta">Provinsi pada peta</label>
          <select
            id="provinsi-peta"
            className={kelasPilihan}
            value={kodeProvinsi}
            onChange={(event) => pilihProvinsi(event.target.value)}
          >
            <option value="">Pilih provinsi</option>
            {wilayah.map(({ kode, nama }) => <option key={kode} value={kode}>{nama}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-5 grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <svg
          className="h-auto w-full border border-garis bg-kertas"
          viewBox={`0 0 ${peta.lebar} ${peta.tinggi}`}
          width={peta.lebar}
          height={peta.tinggi}
          role="group"
          aria-label="Peta Indonesia"
          aria-describedby="cara-memilih-provinsi"
        >
          <desc id="cara-memilih-provinsi">Gunakan tombol panah untuk berpindah, lalu Enter atau Spasi untuk memilih provinsi.</desc>
          <defs>
            <pattern id="tanpa-harga-peta" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" fill={warnaTanpaHarga} />
              <path d="M0 0V7" stroke="var(--color-tinta-redup)" strokeWidth="1" />
            </pattern>
          </defs>
          {peta.provinsi.map(({ kode, nama, jalur }) => {
            const warna = warnaHarga(hargaPerKode.get(kode)?.harga, skala)
            return (
              <path
                key={kode}
                d={jalur}
                data-kode={kode}
                fill={warna === warnaTanpaHarga ? 'url(#tanpa-harga-peta)' : warna}
                fillRule="evenodd"
                stroke={warnaGarisHarga(warna)}
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer hover:stroke-[1.5] active:stroke-[2] focus-visible:stroke-[2] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-nila"
                role="button"
                aria-label={nama}
                aria-pressed={kodeProvinsi === kode}
                tabIndex={kodeFokus === kode ? 0 : -1}
                onClick={() => pilihProvinsi(kode)}
                onFocus={() => setKodeFokus(kode)}
                onKeyDown={(event) => kendalikanPeta(event, kode)}
              >
                <title>{nama}</title>
              </path>
            )
          })}
          {provinsiDipilih && (
            <g fill="none" pointerEvents="none">
              <path d={provinsiDipilih.jalur} stroke="var(--color-permukaan)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              <path d={provinsiDipilih.jalur} stroke="var(--color-nila)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </g>
          )}
        </svg>
        <div className="min-h-28 border-l-2 border-garis pl-3" role="status">
          {provinsiDipilih ? (
            <>
              <h3 className="font-semibold">{provinsiDipilih.nama}</h3>
              <p className="mt-1 text-sm text-tinta-redup">{pilihan.nama}</p>
              {hargaDipilih ? (
                <>
                  <p className="mt-1">
                    <span className="text-xl font-bold tabular-nums">{formatRupiah(hargaDipilih.harga)}</span>
                    <span className="ml-1 text-sm text-tinta-redup">/{pilihan.satuan}</span>
                  </p>
                  <time className="text-sm text-tinta-redup" dateTime={hargaDipilih.tanggal}>
                    {formatTanggal(hargaDipilih.tanggal)}
                  </time>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm">Belum ada harga untuk provinsi ini.</p>
                  <p className="mt-1 text-sm text-tinta-redup">Coba provinsi atau komoditas lain.</p>
                </>
              )}
            </>
          ) : <p className="text-sm text-tinta-redup">Pilih provinsi di peta atau daftar untuk melihat harganya.</p>}
        </div>
      </div>
      <h3 className="mt-4 text-sm font-semibold">Legenda harga per {pilihan.satuan}</h3>
      {skala.length === 0 && (
        <p className="mt-2 text-sm text-tinta-redup">Belum ada harga untuk komoditas ini. Coba pilih komoditas lain.</p>
      )}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {skala.map(({ minimum, maksimum, warna }) => (
          <li key={minimum} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 border border-garis-tegas" style={{ backgroundColor: warna }} />
            <span>{formatRupiah(minimum)}{minimum !== maksimum && ` hingga ${formatRupiah(maksimum)}`}</span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 shrink-0 border border-garis-tegas" style={{ backgroundImage: arsiranTanpaHarga }} />
          <span>Tanpa data</span>
        </li>
      </ul>
      <p className="mt-3 text-sm text-tinta-redup">
        Batas provinsi dari <a className="text-nila underline underline-offset-2" href={SUMBER_PETA}>GeoJSON Indonesia 38 Provinsi</a>.
      </p>
    </section>
  )
}
