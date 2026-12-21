import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { sumberMongo } from '../lib/mongo-api'
import { useAuth } from '../lib/auth'
import { bacaIdKomoditas, ringkasHargaKomoditas } from '../lib/detail-komoditas'
import { formatRupiah, formatTanggal } from '../lib/format'
import { batasTanggalHargaProvinsi, JUMLAH_HARI_HARGA_PROVINSI } from '../lib/harga-provinsi'
import { tanggalAcuanHarga } from '../lib/periode-harga'
import type { Komoditas as DataKomoditas } from '../types'
import TombolEksporCsv from './TombolEksporCsv'

type RingkasanKomoditas = NonNullable<ReturnType<typeof ringkasHargaKomoditas>>

type HasilDetail =
  | { status: 'memuat' | 'tidak-ditemukan' }
  | { status: 'galat'; pesan: string }
  | { status: 'siap'; komoditas: DataKomoditas; ringkasan: RingkasanKomoditas | null }

export default function Komoditas() {
  const id = bacaIdKomoditas(useParams().id)
  return <DetailKomoditas key={id ?? 'tidak-ditemukan'} id={id} />
}

function DetailKomoditas({ id }: { id: number | null }) {
  const { tersedia } = useAuth()
  const [sekarang] = useState(() => new Date())
  const tanggalAkhir = tanggalAcuanHarga(tersedia, sekarang)
  const [data, setData] = useState<HasilDetail>({ status: id === null ? 'tidak-ditemukan' : 'memuat' })
  const [percobaan, setPercobaan] = useState(0)
  const judulRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (id === null) return
    let batal = false
    const komoditasId = id

    async function muatDetail() {
      const daftar = await getKomoditas()
      if (batal) return
      const komoditas = daftar.find((item) => item.id === komoditasId)
      if (!komoditas) {
        setData({ status: 'tidak-ditemukan' })
        return
      }

      const [provinsi, harga] = await Promise.all([
        getProvinsi(),
        getHarga({ komoditasId, pasarId: null, ...batasTanggalHargaProvinsi(tanggalAkhir) }),
      ])
      if (!batal) setData({ status: 'siap', komoditas, ringkasan: ringkasHargaKomoditas(komoditasId, provinsi, harga) })
    }

    void muatDetail().catch((error: unknown) => {
      if (!batal) setData({ status: 'galat', pesan: error instanceof Error ? error.message : 'Harga komoditas gagal dimuat.' })
    })
    return () => {
      batal = true
    }
  }, [id, tanggalAkhir, percobaan])

  const judul = data.status === 'siap' ? data.komoditas.nama : data.status === 'tidak-ditemukan'
    ? 'Komoditas tidak ditemukan'
    : 'Detail komoditas'

  useEffect(() => {
    judulRef.current?.focus()
  }, [])

  useEffect(() => {
    const judulSebelumnya = document.title
    document.title = `${judul} | HPN Monitor`
    return () => {
      document.title = judulSebelumnya
    }
  }, [judul])

  return (
    <section className="min-h-96 max-w-4xl" aria-labelledby="judul-detail-komoditas">
      <Link
        to="/provinsi"
        className="-mt-2 mb-3 inline-flex min-h-11 items-center font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
      >
        Kembali ke harga per provinsi
      </Link>
      <h1 ref={judulRef} id="judul-detail-komoditas" tabIndex={-1} className="text-[28px] font-bold leading-tight">{judul}</h1>

      {data.status === 'memuat' && <p className="mt-3 text-tinta-redup" role="status">Memuat harga komoditas.</p>}
      {data.status === 'tidak-ditemukan' && (
        <p className="mt-3 text-tinta-redup">Pilih komoditas yang tersedia di halaman harga per provinsi.</p>
      )}
      {data.status === 'galat' && (
        <div className="mt-3">
          <p className="text-naik" role="alert">{data.pesan}</p>
          <button
            type="button"
            className="mt-2 min-h-11 cursor-pointer font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
            onClick={() => {
              judulRef.current?.focus()
              setData({ status: 'memuat' })
              setPercobaan((jumlah) => jumlah + 1)
            }}
          >
            Muat ulang harga
          </button>
        </div>
      )}
      {data.status === 'siap' && (
        <>
          <p id="sumber-detail-komoditas" className="mt-2 text-sm text-tinta-redup">
            {sumberMongo ? 'Sumber data: MongoDB lokal, data simulasi, bukan harga resmi.' : tersedia ? 'Sumber data: Supabase HPN Monitor.' : 'Sumber data: data contoh HPN Monitor.'}
          </p>
          {data.ringkasan ? (
            <RingkasanHarga
              ringkasan={data.ringkasan}
              komoditas={data.komoditas}
              dataHariIni={tersedia && data.ringkasan.tanggal === tanggalAkhir}
            />
          ) : (
            <div className="mt-4">
              <p>Belum ada harga tingkat provinsi untuk komoditas ini dalam {JUMLAH_HARI_HARGA_PROVINSI} hari terakhir.</p>
              <p className="mt-1 text-sm text-tinta-redup">Harga baru muncul setelah petugas mengisi halaman Input.</p>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function RingkasanHarga({ ringkasan, komoditas, dataHariIni }: {
  ringkasan: RingkasanKomoditas
  komoditas: DataKomoditas
  dataHariIni: boolean
}) {
  const { id, nama, satuan } = komoditas
  const barisEkspor = ringkasan.baris.flatMap(({ provinsi, harga }) => harga === null
    ? []
    : [{ tanggal: ringkasan.tanggal, provinsi: provinsi.nama, komoditas: nama, harga }])

  return (
    <>
      <p id="tanggal-detail-komoditas" className="mt-1 text-sm text-tinta-redup">
        Data per <time dateTime={ringkasan.tanggal}>{formatTanggal(ringkasan.tanggal)}</time> (WIT).
      </p>
      <dl className="mt-5 border border-garis bg-permukaan">
        <div className={`p-4 sm:p-5 ${dataHariIni ? 'border-b-2 border-kunyit' : 'border-b border-garis'}`}>
          <dt className="text-sm font-semibold">Rata-rata nasional</dt>
          <dd className="mt-1">
            <span className="text-4xl font-bold tabular-nums">{formatRupiah(ringkasan.rataRataNasional)}</span>
            <span className="ml-1 text-sm text-tinta-redup">/{satuan}</span>
          </dd>
          <dd className="mt-2 text-sm text-tinta-redup">
            {ringkasan.jumlahBerharga} dari {ringkasan.baris.length} provinsi memiliki harga pada tanggal ini.
          </dd>
        </div>
        <div className="grid divide-y divide-garis md:grid-cols-2 md:divide-x md:divide-y-0">
          {([
            ['Harga tertinggi', ringkasan.tertinggi],
            ['Harga terendah', ringkasan.terendah],
          ] as const).map(([label, { harga, provinsi }]) => (
            <div key={label} className="min-w-0 p-4 sm:p-5">
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="mt-1">
                <span className="text-xl font-bold tabular-nums">{formatRupiah(harga)}</span>
                <span className="ml-1 text-sm text-tinta-redup">/{satuan}</span>
              </dd>
              <dd className="mt-1 break-words text-sm text-tinta-redup">
                {provinsi.map(({ nama }) => nama).join(', ')}
              </dd>
            </div>
          ))}
        </div>
      </dl>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 id="judul-tabel-komoditas" className="text-xl font-semibold">Harga per provinsi</h2>
        <TombolEksporCsv baris={barisEkspor} namaFile={`harga-komoditas-${id}-${ringkasan.tanggal}.csv`} />
      </div>
      <table
        className="mt-3 w-full table-fixed border-collapse border border-garis bg-permukaan text-sm"
        aria-labelledby="judul-tabel-komoditas"
        aria-describedby="sumber-detail-komoditas tanggal-detail-komoditas"
      >
        <thead className="bg-kertas text-tinta">
          <tr>
            <th scope="col" className="w-1/2 px-3 py-3 text-left">Provinsi</th>
            <th scope="col" className="px-3 py-3 text-right">Harga per {satuan}</th>
          </tr>
        </thead>
        <tbody>
          {ringkasan.baris.map(({ provinsi, harga }) => (
            <tr key={provinsi.id} className="border-t border-garis">
              <th scope="row" className="break-words px-3 py-3 text-left font-semibold">{provinsi.nama}</th>
              <td className="px-3 py-3 text-right tabular-nums">
                {harga === null ? <span className="text-tinta-redup">Belum ada harga</span> : formatRupiah(harga)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
