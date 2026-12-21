import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { sumberMongo } from '../lib/mongo-api'
import { useAuth } from '../lib/auth'
import { formatRupiah, formatTanggal } from '../lib/format'
import {
  batasTanggalHargaProvinsi,
  buatBarisHargaProvinsi,
  cariHargaProvinsi,
  JUMLAH_HARI_HARGA_PROVINSI,
  rentangHargaProvinsi,
  urutkanHargaProvinsi,
  type UrutanHargaProvinsi,
} from '../lib/harga-provinsi'
import { tanggalAcuanHarga } from '../lib/periode-harga'
import type { Komoditas } from '../types'
import TombolEksporCsv from './TombolEksporCsv'
import './provinsi.css'

const PetaHargaProvinsi = lazy(() =>
  import('./PetaHargaProvinsi').catch(() => ({
    default: function PetaGagalDimuat() {
      return (
        <p className="harga-provinsi__tinggi mt-4" role="alert">
          Peta gagal dimuat. Muat ulang halaman untuk mencoba lagi.
        </p>
      )
    },
  })),
)

type DataHarga =
  | { status: 'memuat' | 'kosong' }
  | { status: 'galat'; pesan: string }
  | {
      status: 'siap'
      komoditas: Komoditas[]
      baris: ReturnType<typeof buatBarisHargaProvinsi>
      rentang: ReturnType<typeof rentangHargaProvinsi>
    }

function HargaKosong() {
  return (
    <div className="mt-4">
      <p>Belum ada harga rata-rata tingkat provinsi.</p>
      <p className="mt-1 text-sm text-tinta-redup">Harga baru muncul setelah petugas mengisi halaman Input.</p>
    </div>
  )
}

const jalurIkonUrut = {
  ascending: ['m5 12 7-7 7 7', 'M12 19V5'],
  descending: ['M12 5v14', 'm19 12-7 7-7-7'],
  none: ['m21 16-4 4-4-4', 'M17 20V4', 'm3 8 4-4 4 4', 'M7 4v16'],
}

function IkonUrut({ arah }: { arah?: UrutanHargaProvinsi['arah'] }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {jalurIkonUrut[arah ?? 'none'].map((jalur) => <path key={jalur} d={jalur} />)}
    </svg>
  )
}

export default function Provinsi() {
  const { tersedia } = useAuth()
  const [data, setData] = useState<DataHarga>({ status: 'memuat' })
  const [sekarang] = useState(() => new Date())
  const tanggalAkhir = tanggalAcuanHarga(tersedia, sekarang)

  useEffect(() => {
    let batal = false
    const batas = batasTanggalHargaProvinsi(tanggalAkhir)
    Promise.all([getKomoditas(), getProvinsi(), getHarga({ pasarId: null, ...batas })])
      .then(([komoditas, provinsi, harga]) => {
        if (batal) return
        const baris = buatBarisHargaProvinsi(provinsi, harga)
        setData(komoditas.length > 0
          ? { status: 'siap', komoditas, baris, rentang: rentangHargaProvinsi(baris) }
          : { status: 'kosong' })
      })
      .catch((error: unknown) => {
        if (!batal) setData({
          status: 'galat',
          pesan: error instanceof Error ? error.message : 'Harga provinsi gagal dimuat.',
        })
      })
    return () => {
      batal = true
    }
  }, [tanggalAkhir])

  return (
    <section className="harga-provinsi" aria-labelledby="judul-harga-provinsi">
      <h1 id="judul-harga-provinsi" className="text-[28px] leading-tight font-bold">Harga per Provinsi</h1>
      <p id="sumber-harga-provinsi" className="harga-provinsi__redup mt-2 text-sm">
        {sumberMongo ? 'Sumber data: MongoDB lokal, data simulasi, bukan harga resmi.' : tersedia ? 'Sumber data: Supabase HPN Monitor.' : 'Sumber data: data contoh HPN Monitor.'}
      </p>
      <p id="periode-harga-provinsi" className="harga-provinsi__redup mt-1 text-sm">
        Harga terbaru dalam {JUMLAH_HARI_HARGA_PROVINSI} hari hingga {formatTanggal(tanggalAkhir)}.
      </p>
      {data.status === 'memuat' && <p className="mt-4" role="status">Memuat harga provinsi.</p>}
      {data.status === 'galat' && (
        <div className="harga-provinsi__tinggi mt-4" role="alert">
          <p>{data.pesan}</p>
          <p>Muat ulang halaman untuk mencoba lagi.</p>
        </div>
      )}
      {data.status === 'kosong' && <HargaKosong />}
      {data.status === 'siap' && (
        <>
          <Suspense fallback={
            <div className="mt-6 min-h-[44rem] border border-garis bg-permukaan p-4 sm:min-h-[36rem] sm:p-6 lg:min-h-[39rem]" role="status">
              Memuat peta provinsi.
            </div>
          }>
            <PetaHargaProvinsi baris={data.baris} komoditas={data.komoditas} rentang={data.rentang} />
          </Suspense>
          {data.rentang.size > 0
            ? <TabelHargaProvinsi data={data} />
            : <HargaKosong />}
        </>
      )}
    </section>
  )
}

function TabelHargaProvinsi({ data }: { data: Extract<DataHarga, { status: 'siap' }> }) {
  const { komoditas, baris: barisHarga, rentang } = data
  const kolomTabel = [{ id: 'provinsi' as const, nama: 'Provinsi' }, ...komoditas]
  const [kataKunci, setKataKunci] = useState('')
  const [urutan, setUrutan] = useState<UrutanHargaProvinsi>({ kolom: 'provinsi', arah: 'ascending' })
  const hasil = urutkanHargaProvinsi(cariHargaProvinsi(barisHarga, kataKunci), urutan)
  const barisEkspor = hasil.flatMap(({ provinsi, harga }) => komoditas.flatMap(({ id, nama }) => {
    const catatan = harga.get(id)
    return catatan
      ? [{ tanggal: catatan.tanggal, provinsi: provinsi.nama, komoditas: nama, harga: catatan.harga }]
      : []
  }))

  function ubahUrutan(kolom: UrutanHargaProvinsi['kolom']) {
    setUrutan((sebelumnya) => ({
      kolom,
      arah: sebelumnya.kolom === kolom && sebelumnya.arah === 'ascending' ? 'descending' : 'ascending',
    }))
  }

  return (
    <div>
        <div className="mt-6 mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="cari-provinsi" className="mb-2 block text-sm font-semibold">Cari provinsi</label>
            <input
              className="w-full px-3"
              id="cari-provinsi"
              type="search"
              value={kataKunci}
              onChange={(event) => setKataKunci(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="harga-provinsi__redup text-sm" role="status">
              {hasil.length} dari {barisHarga.length} provinsi
              {hasil.length > 0 && barisEkspor.length === 0 && (
                <span className="block">Tidak ada harga untuk diekspor.</span>
              )}
            </p>
            <TombolEksporCsv baris={barisEkspor} namaFile="harga-provinsi.csv" />
          </div>
        </div>

        <div id="tabel-harga-provinsi" className="harga-provinsi__tabel" role="region" aria-label="Tabel harga per provinsi" tabIndex={0}>
          <table className="w-full text-sm" aria-describedby="sumber-harga-provinsi periode-harga-provinsi">
            <caption className="sr-only">Harga terbaru per komoditas dan provinsi</caption>
            <thead>
              <tr>
                {kolomTabel.map(({ id, nama }) => {
                  const arah = urutan.kolom === id ? urutan.arah : undefined
                  return (
                    <th key={id} scope="col" aria-sort={arah}>
                      {id === 'provinsi' ? (
                        <button type="button" onClick={() => ubahUrutan(id)}>
                          <span>{nama}</span>
                          <IkonUrut arah={arah} />
                        </button>
                      ) : (
                        <div className="harga-provinsi__kepala-komoditas">
                          <Link to={`/komoditas/${id}`}>{nama}</Link>
                          <button type="button" aria-label={`Urutkan harga ${nama}`} onClick={() => ubahUrutan(id)}>
                            <IkonUrut arah={arah} />
                          </button>
                        </div>
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {hasil.map(({ provinsi, harga }) => (
                <tr key={provinsi.id}>
                  <th scope="row">{provinsi.nama}</th>
                  {komoditas.map(({ id, satuan }) => {
                    const catatan = harga.get(id)
                    const batas = rentang.get(id)
                    const tertinggi = catatan && catatan.harga === batas?.tertinggi
                    const terendah = catatan && catatan.harga === batas?.terendah
                    return (
                      <td key={id}>
                        {catatan ? (
                          <>
                            <span className="font-bold tabular-nums">{formatRupiah(catatan.harga)}</span>
                            <span className="harga-provinsi__redup text-xs"> /{satuan}</span>
                            <time className="harga-provinsi__redup block text-xs" dateTime={catatan.tanggal}>
                              {formatTanggal(catatan.tanggal)}
                            </time>
                            {tertinggi && terendah && <span className="harga-provinsi__redup block text-xs">Tertinggi dan terendah</span>}
                            {tertinggi && !terendah && <span className="harga-provinsi__tinggi block text-xs font-semibold">Tertinggi</span>}
                            {terendah && !tertinggi && <span className="harga-provinsi__rendah block text-xs font-semibold">Terendah</span>}
                          </>
                        ) : <span className="harga-provinsi__redup">Belum ada harga</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {hasil.length === 0 && (
                <tr>
                  <td colSpan={kolomTabel.length} className="harga-provinsi__kosong">
                    Provinsi tidak ditemukan. Coba nama lain.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
    </div>
  )
}
