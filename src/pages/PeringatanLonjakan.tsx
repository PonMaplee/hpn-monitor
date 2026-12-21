import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getHarga } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatPersen, formatRupiah, formatTanggal } from '../lib/format'
import {
  BATAS_LONJAKAN_DEFAULT,
  JARAK_PEMBANDING_MINIMAL_HARI,
  JENDELA_LONJAKAN_HARI,
  bacaBatasKenaikan,
  deteksiLonjakan,
  geserHari,
} from '../lib/lonjakan'
import { tanggalAcuanHarga } from '../lib/periode-harga'
import type { HargaHarian, Komoditas, Provinsi } from '../types'

type Status = 'memuat' | 'siap' | 'galat'
const HARGA_KOSONG: HargaHarian[] = []

export default function PeringatanLonjakan({
  komoditasId,
  provinsiId,
  tanggalAkhir,
  daftarKomoditas,
  daftarProvinsi,
}: {
  komoditasId?: number
  provinsiId?: number
  tanggalAkhir?: string
  daftarKomoditas: Komoditas[]
  daftarProvinsi: Provinsi[]
}) {
  const { tersedia } = useAuth()
  const [sekarang] = useState(() => new Date())
  const tanggalAkhirMuat = tanggalAkhir ?? tanggalAcuanHarga(tersedia, sekarang)
  const [teksBatas, setTeksBatas] = useState(String(BATAS_LONJAKAN_DEFAULT))
  const [batasAktif, setBatasAktif] = useState(BATAS_LONJAKAN_DEFAULT)
  const [galatBatas, setGalatBatas] = useState('')
  const [hasilMuat, setHasilMuat] = useState<{ kunci: string; status: Status; data: HargaHarian[]; pesan: string }>({
    kunci: '',
    status: 'memuat',
    data: [],
    pesan: '',
  })
  const kunci = JSON.stringify({ komoditasId, provinsiId, tanggalAkhir: tanggalAkhirMuat })
  const status: Status = hasilMuat.kunci === kunci ? hasilMuat.status : 'memuat'
  const harga = hasilMuat.kunci === kunci ? hasilMuat.data : HARGA_KOSONG
  const pesanGalat = hasilMuat.kunci === kunci ? hasilMuat.pesan : ''

  useEffect(() => {
    let batal = false
    getHarga({
      ...(komoditasId !== undefined && { komoditasId }),
      ...(provinsiId !== undefined && { provinsiId }),
      pasarId: null,
      tanggalMulai: geserHari(tanggalAkhirMuat, -JENDELA_LONJAKAN_HARI),
      tanggalAkhir: tanggalAkhirMuat,
    })
      .then((data) => {
        if (batal) return
        setHasilMuat({ kunci, status: 'siap', data, pesan: '' })
      })
      .catch((error: unknown) => {
        if (batal) return
        setHasilMuat({
          kunci,
          status: 'galat',
          data: [],
          pesan: error instanceof Error ? error.message : 'Harga untuk peringatan lonjakan gagal dimuat.',
        })
      })
    return () => {
      batal = true
    }
  }, [kunci, komoditasId, provinsiId, tanggalAkhirMuat])

  const hasil = useMemo(() => deteksiLonjakan(harga, { batasPersen: batasAktif }), [harga, batasAktif])
  const namaKomoditas = (id: number) => daftarKomoditas.find((item) => item.id === id)?.nama ?? `Komoditas ${id}`
  const namaProvinsi = (id: number) => daftarProvinsi.find((item) => item.id === id)?.nama ?? `Provinsi ${id}`

  function ubahBatas(nilai: string) {
    setTeksBatas(nilai)
    const dibaca = bacaBatasKenaikan(nilai)
    if (!dibaca.ok) {
      setGalatBatas(dibaca.pesan)
      return
    }
    setGalatBatas('')
    setBatasAktif(dibaca.nilai)
  }

  return (
    <section className="mt-6 min-w-0 border-b border-garis pb-5" aria-labelledby="judul-lonjakan">
      <h2 id="judul-lonjakan" className="text-xl font-semibold">
        Peringatan lonjakan harga
      </h2>
      <p className="mt-2 max-w-xl text-sm text-tinta-redup">
        Lonjakan dihitung dari harga tingkat provinsi pada tanggal terbaru, dibanding harga {JENDELA_LONJAKAN_HARI} hari
        sebelumnya. Kenaikan harus lebih besar dari batas.
      </p>
      <label className="mt-3 flex max-w-xs flex-col gap-1 text-sm font-semibold">
        Batas kenaikan (%)
        <input
          className="min-h-11 min-w-0 border border-garis-tegas bg-permukaan px-3 text-base font-normal tabular-nums"
          inputMode="decimal"
          value={teksBatas}
          onChange={(event) => ubahBatas(event.target.value)}
          aria-invalid={Boolean(galatBatas)}
          aria-describedby={galatBatas ? 'galat-batas-lonjakan' : undefined}
        />
      </label>
      {galatBatas && (
        <p id="galat-batas-lonjakan" className="mt-2 text-sm text-naik" role="alert">
          {galatBatas}
        </p>
      )}

      {status === 'memuat' && (
        <p className="mt-3 text-tinta-redup" role="status">
          Memuat data lonjakan.
        </p>
      )}
      {status === 'galat' && (
        <p className="mt-3 text-naik" role="alert">
          {pesanGalat} Muat ulang halaman untuk mencoba lagi.
        </p>
      )}
      {status === 'siap' && !hasil.tanggal && (
        <p className="mt-3 text-tinta-redup">Belum ada harga tingkat provinsi untuk dicek lonjakannya.</p>
      )}
      {status === 'siap' && hasil.tanggal && !hasil.tanggalPembanding && (
        <p className="mt-3 text-tinta-redup">
          Belum ada harga pembanding minimal {JARAK_PEMBANDING_MINIMAL_HARI} hari sebelum {formatTanggal(hasil.tanggal)}.
        </p>
      )}
      {status === 'siap' && hasil.tanggal && hasil.tanggalPembanding && hasil.komoditas.length === 0 && (
        <p className="mt-3 text-tinta-redup" role="status">
          Tidak ada komoditas yang naik lebih dari {batasAktif}% dibanding {formatTanggal(hasil.tanggalPembanding)}.
        </p>
      )}
      {status === 'siap' && hasil.komoditas.length > 0 && hasil.tanggal && hasil.tanggalPembanding && (
        <div className="mt-3 border-l-4 border-naik bg-permukaan px-4 py-3" role="status">
          <p className="font-semibold text-naik">
            {hasil.komoditas.length} komoditas naik lebih dari {batasAktif}% pada {formatTanggal(hasil.tanggal)}.
          </p>
          <ul className="mt-2 list-disc pl-5">
            {hasil.komoditas.map((item) => (
              <li key={item.komoditasId} className="mt-1">
                <Link
                  to={`/komoditas/${item.komoditasId}`}
                  className="inline-flex min-h-11 items-center font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
                >
                  {namaKomoditas(item.komoditasId)}
                </Link>
                <span className="ml-2 tabular-nums text-tinta">
                  {formatRupiah(item.harga)} dibanding {formatRupiah(item.pembanding)}
                </span>
                <span className="ml-2 font-semibold tabular-nums text-naik">
                  <span aria-hidden="true">▲ </span>
                  <span className="sr-only">Naik </span>
                  {formatPersen(item.persen)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-tinta-redup">
            Rata-rata nasional dari provinsi yang melapor di kedua tanggal, dibanding {formatTanggal(hasil.tanggalPembanding)}.
          </p>
        </div>
      )}

      {status === 'siap' && hasil.tanggalPembanding && (
        <div className="mt-4 min-w-0">
          <h3 className="text-base font-semibold">Lonjakan per provinsi</h3>
          {hasil.provinsi.length === 0 ? (
            <p className="mt-2 text-sm text-tinta-redup">Tidak ada lonjakan per provinsi di atas batas ini.</p>
          ) : (
            <div className="relative mt-2 w-full min-w-0 max-w-full overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm" aria-label="Lonjakan harga per provinsi">
                <caption className="sr-only">
                  Provinsi dan komoditas yang naik lebih dari {batasAktif}% dibanding {formatTanggal(hasil.tanggalPembanding)}
                </caption>
                <thead>
                  <tr className="border-b border-garis text-left">
                    <th className="py-2 pr-3 font-semibold" scope="col">
                      Provinsi
                    </th>
                    <th className="py-2 pr-3 font-semibold" scope="col">
                      Komoditas
                    </th>
                    <th className="py-2 pr-3 text-right font-semibold" scope="col">
                      Harga
                    </th>
                    <th className="py-2 pr-3 text-right font-semibold" scope="col">
                      Pembanding
                    </th>
                    <th className="py-2 text-right font-semibold" scope="col">
                      Kenaikan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hasil.provinsi.map((item) => (
                    <tr key={`${item.provinsiId}-${item.komoditasId}`} className="border-b border-garis">
                      <th className="py-2 pr-3 text-left font-normal" scope="row">
                        {namaProvinsi(item.provinsiId)}
                      </th>
                      <td className="py-2 pr-3">
                        <Link
                          to={`/komoditas/${item.komoditasId}`}
                          className="inline-flex min-h-11 items-center font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
                        >
                          {namaKomoditas(item.komoditasId)}
                        </Link>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(item.harga)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(item.pembanding)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums text-naik">
                        <span aria-hidden="true">▲ </span>
                        <span className="sr-only">Naik </span>
                        {formatPersen(item.persen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
