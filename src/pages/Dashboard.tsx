import { useEffect, useState } from 'react'
import { getHarga, getKomoditas } from '../lib/api'
import { formatPersen, formatRupiah, formatTanggal } from '../lib/format'
import { susunRingkasan, type RingkasanHari } from '../lib/ringkasan'
import TrenHarga from '../components/TrenHarga'
import type { HargaHarian, Komoditas } from '../types'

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
  const [daftarKomoditas, setDaftarKomoditas] = useState<Komoditas[]>([])
  const [hargaProvinsi, setHargaProvinsi] = useState<HargaHarian[]>([])

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getHarga({ pasarId: null })])
      .then(([daftar, harga]) => {
        if (batal) return
        const hasil = susunRingkasan(daftar, harga)
        setDaftarKomoditas(daftar)
        setHargaProvinsi(harga)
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

  return (
    <section className="min-w-0 max-w-full">
      <h1 className="text-[28px] font-bold leading-tight">Monitoring Harga Pangan Nasional</h1>
      <h2 className="mt-6 text-xl font-semibold">Harga hari ini</h2>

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
          <div className="w-full min-w-0 max-w-full overflow-hidden [contain:paint]">
            <ul className="mt-4 flex min-w-0 max-w-full gap-3 overflow-x-auto pb-2">
              {ringkasan.label.map((item) => {
                const arah = arahPerubahan(item.persen)
                return (
                  <li key={item.id} className="min-w-52 shrink-0 border-b-2 border-kunyit bg-permukaan px-4 py-3">
                    <a
                      href={`/komoditas/${item.id}`}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-nila underline underline-offset-4 hover:decoration-2 active:text-tinta"
                    >
                      {item.nama}
                    </a>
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
