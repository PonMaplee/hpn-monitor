import { useEffect, useState } from 'react'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import { formatPersen, formatRupiah, formatTanggal } from '../lib/format'
import { bacaBatasKenaikan, deteksiLonjakan } from '../lib/lonjakan'
import { susunRingkasan, type RingkasanHari } from '../lib/ringkasan'
import type { HargaHarian, Komoditas, Provinsi } from '../types'

type Status = 'memuat' | 'siap' | 'kosong' | 'galat'

function arahPerubahan(persen: number | null) {
  if (persen === null) return { simbol: '', kata: 'Belum ada pembanding', kelas: 'text-tinta-redup' }
  if (persen > 0) return { simbol: '▲', kata: 'Naik', kelas: 'text-naik' }
  if (persen < 0) return { simbol: '▼', kata: 'Turun', kelas: 'text-turun' }
  return { simbol: '=', kata: 'Stabil', kelas: 'text-stabil' }
}

export default function Dashboard() {
  const [status, setStatus] = useState<Status>('memuat')
  const [pesan, setPesan] = useState('')
  const [ringkasan, setRingkasan] = useState<RingkasanHari | null>(null)
  const [harga, setHarga] = useState<HargaHarian[]>([])
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [batasTeks, setBatasTeks] = useState('10')

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi(), getHarga()])
      .then(([daftar, daftarProvinsi, daftarHarga]) => {
        if (batal) return
        setKomoditas(daftar)
        setProvinsi(daftarProvinsi)
        setHarga(daftarHarga)
        const hasil = susunRingkasan(
          daftar,
          daftarHarga.filter((item) => item.pasar_id === null),
        )
        setRingkasan(hasil)
        setStatus(hasil ? 'siap' : 'kosong')
      })
      .catch((error: unknown) => {
        if (batal) return
        setPesan(error instanceof Error ? error.message : 'Harga gagal dimuat.')
        setStatus('galat')
      })
    return () => {
      batal = true
    }
  }, [])

  const batas = bacaBatasKenaikan(batasTeks)
  const hasilLonjakan = batas.ok ? deteksiLonjakan(harga, { batasPersen: batas.nilai }) : null
  const namaKomoditas = (id: number) => komoditas.find((item) => item.id === id)?.nama ?? 'Komoditas'
  const namaProvinsi = (id: number) => provinsi.find((item) => item.id === id)?.nama ?? 'Provinsi'
  const namaNaik = hasilLonjakan
    ? [...new Set(hasilLonjakan.daftar.map((item) => namaKomoditas(item.komoditasId)))]
    : []

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Monitoring Harga Pangan Nasional</h1>

      <section className="mt-6 max-w-3xl" aria-labelledby="judul-lonjakan">
        <h2 id="judul-lonjakan" className="text-xl font-semibold">
          Lonjakan harga
        </h2>
        <label className="mt-3 block text-sm font-semibold" htmlFor="batas-kenaikan">
          Batas kenaikan
          <input
            id="batas-kenaikan"
            className="mt-1 block min-h-11 w-full max-w-40 rounded-md border border-garis-tegas bg-permukaan px-3 text-base tabular-nums"
            inputMode="decimal"
            value={batasTeks}
            onChange={(event) => setBatasTeks(event.target.value)}
          />
        </label>
        <p className="mt-1 text-sm text-tinta-redup">
          Persen di atas rata-rata 7 hari sebelumnya.
          {hasilLonjakan?.tanggal ? ` Patokan ${formatTanggal(hasilLonjakan.tanggal)}.` : ''}
        </p>
        {!batas.ok ? (
          <p className="mt-2 text-sm text-naik" role="alert">
            {batas.pesan}
          </p>
        ) : null}
        {status === 'siap' && batas.ok && hasilLonjakan && hasilLonjakan.daftar.length === 0 ? (
          <p className="mt-4 text-tinta">Tidak ada lonjakan di atas batas pada data yang ada.</p>
        ) : null}
        {status === 'siap' && batas.ok && hasilLonjakan && hasilLonjakan.daftar.length > 0 ? (
          <div className="mt-4">
            <p className="font-semibold text-naik" role="status">
              Naik di atas batas: {namaNaik.join(', ')}.
            </p>
            <div className="mt-3 overflow-x-auto border border-garis bg-permukaan">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Lonjakan harga per provinsi</caption>
                <thead className="border-b border-garis text-tinta-redup">
                  <tr>
                    <th className="px-3 py-3 font-semibold" scope="col">
                      Provinsi
                    </th>
                    <th className="px-3 py-3 font-semibold" scope="col">
                      Komoditas
                    </th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">
                      Harga
                    </th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">
                      7 hari
                    </th>
                    <th className="px-3 py-3 text-right font-semibold" scope="col">
                      Kenaikan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hasilLonjakan.daftar.map((item) => (
                    <tr
                      key={`${item.provinsiId}-${item.komoditasId}-${item.pasarId ?? ''}`}
                      className="border-b border-garis last:border-b-0"
                    >
                      <td className="px-3 py-3">{namaProvinsi(item.provinsiId)}</td>
                      <td className="px-3 py-3 font-semibold">{namaKomoditas(item.komoditasId)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(item.harga)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(item.pembanding)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-naik tabular-nums">
                        ▲ {formatPersen(item.persen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </section>

      <h2 className="mt-8 text-xl font-semibold">Harga hari ini</h2>

      {status === 'memuat' && (
        <p className="mt-3 text-tinta-redup" role="status">
          Memuat harga.
        </p>
      )}

      {status === 'galat' && (
        <p className="mt-3 text-naik" role="alert">
          {pesan} Muat ulang halaman untuk mencoba lagi.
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
          <ul className="relative mt-4 flex gap-3 overflow-x-auto pb-2">
            {ringkasan.label.map((item) => {
              const arah = arahPerubahan(item.persen)
              return (
                <li key={item.id} className="min-w-52 shrink-0 border-b-2 border-kunyit bg-permukaan px-4 py-3">
                  <p className="text-sm text-tinta-redup">{item.nama}</p>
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
        </>
      )}
    </section>
  )
}
