import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { formatPersen, formatRupiah, formatTanggal } from '../lib/format'
import { bacaFilterHarga, filterUntukApi, rentangTanggalValid, ubahQueryFilter, type FilterHargaURL } from '../lib/filter-harga'
import { susunRingkasan } from '../lib/ringkasan'
import PeringatanLonjakan from '../components/PeringatanLonjakan'
import TrenHarga from '../components/TrenHarga'
import type { HargaHarian, Komoditas, Provinsi } from '../types'

type Status = 'memuat' | 'siap' | 'kosong' | 'galat'
const HARGA_KOSONG: HargaHarian[] = []

function arahPerubahan(persen: number | null) {
  if (persen === null) return { simbol: '', kata: 'Belum ada pembanding', kelas: 'text-tinta-redup' }
  if (persen > 0) return { simbol: '▲', kata: 'Naik', kelas: 'text-naik' }
  if (persen < 0) return { simbol: '▼', kata: 'Turun', kelas: 'text-turun' }
  return { simbol: '=', kata: 'Stabil', kelas: 'text-stabil' }
}

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filter = useMemo(() => bacaFilterHarga(searchParams), [searchParams])
  const [memuatPilihan, setMemuatPilihan] = useState(true)
  const [galatPilihan, setGalatPilihan] = useState('')
  const [hasilHarga, setHasilHarga] = useState<{ kunci: string; status: Status; data: HargaHarian[]; pesan: string }>({
    kunci: '',
    status: 'memuat',
    data: [],
    pesan: '',
  })
  const [daftarKomoditas, setDaftarKomoditas] = useState<Komoditas[]>([])
  const [daftarProvinsi, setDaftarProvinsi] = useState<Provinsi[]>([])
  const tanggalValid = rentangTanggalValid(filter)
  const kunciFilter = JSON.stringify(filter)
  const hasilHargaSaatIni = hasilHarga.kunci === kunciFilter
  const hargaProvinsi = hasilHargaSaatIni ? hasilHarga.data : HARGA_KOSONG
  const statusHarga: Status = !tanggalValid ? 'kosong' : hasilHargaSaatIni ? hasilHarga.status : 'memuat'
  const ringkasan = useMemo(() => susunRingkasan(daftarKomoditas, hargaProvinsi), [daftarKomoditas, hargaProvinsi])
  const status: Status = galatPilihan || statusHarga === 'galat'
    ? 'galat'
    : memuatPilihan || statusHarga === 'memuat'
      ? 'memuat'
      : !tanggalValid || !ringkasan
        ? 'kosong'
        : 'siap'
  const pesanGalat = galatPilihan || (hasilHargaSaatIni ? hasilHarga.pesan : '')

  function perbaruiFilter(kunci: keyof FilterHargaURL, nilai: string) {
    const berikutnya: FilterHargaURL = { ...filter }
    if (kunci === 'komoditasId' || kunci === 'provinsiId') {
      const id = nilai ? Number(nilai) : undefined
      if (id === undefined) delete berikutnya[kunci]
      else berikutnya[kunci] = id
    } else if (nilai) berikutnya[kunci] = nilai
    else delete berikutnya[kunci]
    setSearchParams(ubahQueryFilter(searchParams, berikutnya))
  }

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi()])
      .then(([komoditas, provinsi]) => {
        if (batal) return
        setDaftarKomoditas(komoditas)
        setDaftarProvinsi(provinsi)
        setMemuatPilihan(false)
      })
      .catch((error: unknown) => {
        if (batal) return
        setGalatPilihan(error instanceof Error ? error.message : 'Pilihan filter gagal dimuat.')
        setMemuatPilihan(false)
      })
    return () => {
      batal = true
    }
  }, [])

  useEffect(() => {
    let batal = false
    if (!tanggalValid) {
      return () => { batal = true }
    }
    getHarga(filterUntukApi(filter))
      .then((harga) => {
        if (batal) return
        setHasilHarga({ kunci: kunciFilter, status: 'siap', data: harga, pesan: '' })
      })
      .catch((error: unknown) => {
        if (batal) return
        setHasilHarga({
          kunci: kunciFilter,
          status: 'galat',
          data: [],
          pesan: error instanceof Error ? error.message : 'Harga gagal dimuat.',
        })
      })
    return () => {
      batal = true
    }
  }, [filter, kunciFilter, tanggalValid])

  return (
    <section className="min-w-0 max-w-full">
      <h1 className="text-[28px] font-bold leading-tight">Monitoring Harga Pangan Nasional</h1>
      <fieldset className="mt-6 min-w-0 border-b border-garis pb-5">
        <legend className="text-xl font-semibold">Filter data</legend>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
            Komoditas
            <select className="min-h-11 min-w-0 border border-garis-tegas bg-permukaan px-3 text-base font-normal" value={filter.komoditasId ?? ''} disabled={memuatPilihan || Boolean(galatPilihan)} onChange={(event) => perbaruiFilter('komoditasId', event.target.value)}>
              <option value="">Semua komoditas</option>
              {daftarKomoditas.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
            Provinsi
            <select className="min-h-11 min-w-0 border border-garis-tegas bg-permukaan px-3 text-base font-normal" value={filter.provinsiId ?? ''} disabled={memuatPilihan || Boolean(galatPilihan)} onChange={(event) => perbaruiFilter('provinsiId', event.target.value)}>
              <option value="">Semua provinsi</option>
              {daftarProvinsi.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
            Tanggal mulai
            <input className="min-h-11 min-w-0 border border-garis-tegas bg-permukaan px-3 text-base font-normal" type="date" value={filter.tanggalMulai ?? ''} max={filter.tanggalAkhir} onChange={(event) => perbaruiFilter('tanggalMulai', event.target.value)} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
            Tanggal akhir
            <input className="min-h-11 min-w-0 border border-garis-tegas bg-permukaan px-3 text-base font-normal" type="date" value={filter.tanggalAkhir ?? ''} min={filter.tanggalMulai} onChange={(event) => perbaruiFilter('tanggalAkhir', event.target.value)} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className="min-h-11 cursor-pointer border border-garis-tegas px-3 text-sm hover:bg-permukaan disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled={!Object.values(filter).some(Boolean)} onClick={() => setSearchParams(ubahQueryFilter(searchParams, {}))}>Hapus filter</button>
          <p className="text-sm text-tinta-redup">Pilihan tersimpan di alamat halaman dan bisa dibagikan.</p>
        </div>
        {!tanggalValid && <p className="mt-2 text-sm text-naik" role="alert">Tanggal mulai harus sama atau sebelum tanggal akhir.</p>}
      </fieldset>
      {tanggalValid && !memuatPilihan && !galatPilihan && (
        <PeringatanLonjakan
          komoditasId={filter.komoditasId}
          provinsiId={filter.provinsiId}
          tanggalAkhir={filter.tanggalAkhir}
          daftarKomoditas={daftarKomoditas}
          daftarProvinsi={daftarProvinsi}
        />
      )}
      <h2 className="mt-6 text-xl font-semibold">Harga hari ini</h2>

      {status === 'memuat' && (
        <p className="mt-3 text-tinta-redup" role="status">
          Memuat harga.
        </p>
      )}

      {status === 'galat' && (
        <p className="mt-3 text-naik" role="alert">
          {pesanGalat} Muat ulang halaman untuk mencoba lagi.
        </p>
      )}

      {status === 'kosong' && (
        <p className="mt-3 max-w-xl text-tinta-redup">
          Belum ada harga rata-rata tingkat provinsi. Harga baru muncul setelah petugas mengisi halaman Input.
        </p>
      )}

      {status === 'siap' && ringkasan && (
        <>
          <p className="mt-2 text-sm text-tinta-redup">
            Rata-rata tingkat provinsi, {formatTanggal(ringkasan.tanggal)}
            {ringkasan.sebelumnya ? `. Dibanding ${formatTanggal(ringkasan.sebelumnya)}` : ''}. Naik ditandai merah.
          </p>
          <div className="w-full min-w-0 max-w-full overflow-hidden [contain:paint]">
            <ul className="mt-4 flex min-w-0 max-w-full gap-3 overflow-x-auto pb-2">
              {ringkasan.label.map((item) => {
                const arah = arahPerubahan(item.persen)
                return (
                  <li key={item.id} className="min-w-52 shrink-0 border-b-2 border-kunyit bg-permukaan px-4 py-3">
                    <Link
                      to={`/komoditas/${item.id}`}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
                    >
                      {item.nama}
                    </Link>
                    <p className="mt-1 text-[36px] font-bold leading-none tabular-nums">
                      {formatRupiah(item.harga)}
                      <span className="ml-1 text-sm font-normal text-tinta-redup">/{item.satuan}</span>
                    </p>
                    <p className={`mt-2 text-sm font-semibold tabular-nums ${arah.kelas}`}>
                      {item.persen === null ? (
                        arah.kata
                      ) : (
                        <>
                          <span aria-hidden="true">{arah.simbol} </span>
                          <span className="sr-only">{arah.kata} </span>
                          {formatPersen(item.persen)}
                        </>
                      )}
                    </p>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}
      <TrenHarga status={status} komoditas={daftarKomoditas} harga={hargaProvinsi} />
    </section>
  )
}
