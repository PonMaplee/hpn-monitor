import { lazy, Suspense, useEffect, useState } from 'react'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatRupiah, formatTanggal } from '../lib/format'
import {
  buatBarisHargaProvinsi,
  cariHargaProvinsi,
  rentangHargaProvinsi,
  urutkanHargaProvinsi,
  type UrutanHargaProvinsi,
} from '../lib/harga-provinsi'
import type { Komoditas } from '../types'
import './provinsi.css'

const PetaHargaProvinsi = lazy(() =>
  import('./PetaHargaProvinsi').catch(() => ({
    default: function PetaGagalDimuat() {
      return (
        <p className="harga-provinsi__tinggi mt-4" role="alert">
          Peta gagal dimuat. Gunakan tabel harga di bawah, atau muat ulang halaman untuk mencoba lagi.
        </p>
      )
    },
  })),
)

type DataHarga =
  | { status: 'memuat' | 'galat' | 'kosong' }
  | {
      status: 'siap'
      komoditas: Komoditas[]
      baris: ReturnType<typeof buatBarisHargaProvinsi>
      rentang: ReturnType<typeof rentangHargaProvinsi>
    }

export default function Provinsi() {
  const { tersedia } = useAuth()
  const [data, setData] = useState<DataHarga>({ status: 'memuat' })

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi(), getHarga({ pasarId: null })])
      .then(([komoditas, provinsi, harga]) => {
        if (batal) return
        const baris = buatBarisHargaProvinsi(provinsi, harga)
        setData(komoditas.length > 0
          ? { status: 'siap', komoditas, baris, rentang: rentangHargaProvinsi(baris) }
          : { status: 'kosong' })
      })
      .catch(() => {
        if (!batal) setData({ status: 'galat' })
      })
    return () => {
      batal = true
    }
  }, [])

  return (
    <section className="harga-provinsi" aria-labelledby="judul-harga-provinsi">
      <h1 id="judul-harga-provinsi" className="text-[28px] leading-tight font-bold">Harga per Provinsi</h1>
      <p className="harga-provinsi__redup mt-2 text-sm">
        {tersedia ? 'Sumber data: basis data HPN Monitor.' : 'Sumber data: data contoh HPN Monitor.'}
      </p>
      {data.status === 'memuat' && <p className="mt-4" role="status">Memuat harga provinsi.</p>}
      {data.status === 'galat' && (
        <p className="harga-provinsi__tinggi mt-4" role="alert">
          Harga provinsi gagal dimuat. Muat ulang halaman untuk mencoba lagi.
        </p>
      )}
      {data.status === 'kosong' && <p className="mt-4">Belum ada harga rata-rata tingkat provinsi.</p>}
      {data.status === 'siap' && (
        <>
          <Suspense fallback={<p className="mt-4" role="status">Memuat peta provinsi.</p>}>
            <PetaHargaProvinsi baris={data.baris} komoditas={data.komoditas} rentang={data.rentang} />
          </Suspense>
          {data.rentang.size > 0
            ? <TabelHargaProvinsi data={data} />
            : <p className="mt-4">Belum ada harga rata-rata tingkat provinsi.</p>}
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
          <p className="harga-provinsi__redup text-sm" role="status">
            {hasil.length} dari {barisHarga.length} provinsi
          </p>
        </div>

        <div id="tabel-harga-provinsi" className="harga-provinsi__tabel" role="region" aria-label="Tabel harga per provinsi" tabIndex={0}>
          <table className="w-full text-sm">
            <caption className="sr-only">Harga terbaru per komoditas dan provinsi</caption>
            <thead>
              <tr>
                {kolomTabel.map(({ id, nama }) => {
                  const arah = urutan.kolom === id ? urutan.arah : undefined
                  return (
                    <th key={id} scope="col" aria-sort={arah}>
                      <button type="button" onClick={() => ubahUrutan(id)}>
                        <span>{nama}</span>
                        <span aria-hidden="true">{arah === 'ascending' ? '↑' : arah === 'descending' ? '↓' : '↕'}</span>
                      </button>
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
