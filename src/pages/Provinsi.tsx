import { useEffect, useState } from 'react'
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

type DataHarga =
  | { status: 'memuat' | 'galat' | 'kosong' }
  | { status: 'siap'; komoditas: Komoditas[]; baris: ReturnType<typeof buatBarisHargaProvinsi> }

export default function Provinsi() {
  const { tersedia } = useAuth()
  const [data, setData] = useState<DataHarga>({ status: 'memuat' })

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi(), getHarga({ pasarId: null })])
      .then(([komoditas, provinsi, harga]) => {
        if (batal) return
        const baris = buatBarisHargaProvinsi(provinsi, harga)
        const adaHarga = komoditas.length > 0 && baris.some((item) => item.harga.size > 0)
        setData(adaHarga ? { status: 'siap', komoditas, baris } : { status: 'kosong' })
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
        {tersedia ? 'Harga rata-rata tingkat provinsi.' : 'Sumber data: data contoh HPN Monitor.'}
      </p>
      {data.status === 'memuat' && <p className="mt-4" role="status">Memuat harga provinsi.</p>}
      {data.status === 'galat' && (
        <p className="harga-provinsi__tinggi mt-4" role="alert">
          Harga provinsi gagal dimuat. Muat ulang halaman untuk mencoba lagi.
        </p>
      )}
      {data.status === 'kosong' && <p className="mt-4">Belum ada harga rata-rata tingkat provinsi.</p>}
      {data.status === 'siap' && <TabelHargaProvinsi data={data} />}
    </section>
  )
}

function TabelHargaProvinsi({ data }: { data: Extract<DataHarga, { status: 'siap' }> }) {
  const { komoditas, baris: barisHarga } = data
  const rentang = rentangHargaProvinsi(barisHarga)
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

        <div className="harga-provinsi__tabel" role="region" aria-label="Tabel harga per provinsi" tabIndex={0}>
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
