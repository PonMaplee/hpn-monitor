import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { getKomoditas, getProvinsi, getSemuaPasar, simpanHargaHarian } from '../lib/api'
import { simpanBarisValid, validasiCsv, type HasilImpor } from '../lib/impor-csv'
import type { Komoditas, Pasar, Provinsi } from '../types'

const kelasLabel = 'block cursor-pointer text-sm font-semibold'
const kelasUtama =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-nila px-5 font-semibold text-permukaan transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:bg-tinta-redup disabled:hover:opacity-100 motion-reduce:transition-none'
const kelasSekunder =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-garis-tegas bg-permukaan px-4 text-sm font-semibold text-tinta transition-colors duration-150 hover:bg-kertas active:border-tinta active:bg-garis active:underline motion-reduce:transition-none'
const kelasTabel = 'mt-4 overflow-x-auto border border-garis bg-permukaan sm:max-h-[65vh] sm:overflow-auto'
const kelasKepala = 'sticky top-0 bg-kertas px-3 py-3 font-semibold'
const kelasBaris = 'border-b border-garis last:border-b-0 hover:bg-kertas'

function pesanError(error: unknown, cadangan: string): string {
  return error instanceof Error && error.message.trim() !== '' ? error.message : cadangan
}

export default function ImporHarga() {
  const [muat, setMuat] = useState<'memuat' | 'siap' | 'gagal'>('memuat')
  const [pesanMuat, setPesanMuat] = useState('')
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [hasil, setHasil] = useState<HasilImpor | null>(null)
  const [ringkas, setRingkas] = useState<string | null>(null)
  const [jenisRingkas, setJenisRingkas] = useState<'sukses' | 'gagal'>('sukses')
  const [menyimpan, setMenyimpan] = useState(false)
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi(), getSemuaPasar()])
      .then(([daftarKomoditas, daftarProvinsi, daftarPasar]) => {
        if (batal) return
        setKomoditas(daftarKomoditas)
        setProvinsi(daftarProvinsi)
        setPasar(daftarPasar)
        setPesanMuat('')
        setMuat('siap')
      })
      .catch((error: unknown) => {
        if (batal) return
        setPesanMuat(pesanError(error, 'Gagal memuat data dari Supabase.'))
        setMuat('gagal')
      })
    return () => {
      batal = true
    }
  }, [percobaan])

  function bacaFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setRingkas(null)
    if (!file) return
    const pembaca = new FileReader()
    pembaca.onload = () => {
      setHasil(validasiCsv(String(pembaca.result ?? ''), { komoditas, provinsi, pasar }))
    }
    pembaca.onerror = () => setHasil({ galatFile: 'File tidak bisa dibaca.', baris: [] })
    pembaca.readAsText(file)
  }

  async function simpan() {
    if (!hasil || menyimpan) return
    setMenyimpan(true)
    const kirim = await simpanBarisValid(hasil.baris, simpanHargaHarian)
    setMenyimpan(false)
    if (kirim.gagal.length === 0) {
      setJenisRingkas('sukses')
      setRingkas(`${kirim.tersimpan} baris tersimpan.`)
      return
    }
    const detail = kirim.gagal.map((item) => `Baris ${item.nomor}: ${item.pesan}`).join(' ')
    setJenisRingkas('gagal')
    setRingkas(
      kirim.tersimpan > 0
        ? `${kirim.tersimpan} baris tersimpan, tetapi sebagian gagal. ${detail}`
        : `Tidak ada baris yang tersimpan. ${detail}`,
    )
  }

  const jumlahValid = hasil?.baris.filter((item) => item.ok).length ?? 0

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Impor harga dari CSV</h1>
      <p className="mt-2 max-w-xl text-tinta-redup">
        Unggah file, periksa pratinjau, lalu simpan baris yang valid. Baris yang rusak tidak menggagalkan baris lain.
      </p>
      <p className="mt-2 text-sm text-tinta-redup">
        Kolom wajib: tanggal, provinsi, komoditas, harga. Kolom pasar boleh kosong. Pasar kosong berarti harga tingkat
        provinsi.
      </p>
      <a
        className="mt-3 inline-flex min-h-11 items-center font-semibold text-nila underline"
        href="/contoh-import.csv"
        download="contoh-import.csv"
      >
        Unduh contoh CSV
      </a>
      <div className="mt-2">
        <Link className="inline-flex min-h-11 items-center font-semibold text-nila underline" to="/input">
          Kembali ke input
        </Link>
      </div>

      {muat === 'memuat' ? (
        <p className="mt-6 text-tinta-redup" role="status">
          Memuat daftar komoditas, provinsi, dan pasar.
        </p>
      ) : null}
      {muat === 'gagal' ? (
        <div className="mt-6">
          <p className="text-naik" role="alert">
            {pesanMuat}
          </p>
          <p className="mt-2 text-tinta-redup">Muat ulang daftar. Kalau masih gagal, hubungi admin.</p>
          <button
            type="button"
            className={`${kelasSekunder} mt-3`}
            onClick={() => {
              setMuat('memuat')
              setPercobaan((nilai) => nilai + 1)
            }}
          >
            Muat ulang
          </button>
        </div>
      ) : null}

      {muat === 'siap' ? (
        <div className="mt-6">
          <label className={kelasLabel} htmlFor="file-csv">
            File CSV
          </label>
          <input
            id="file-csv"
            className="mt-1 block w-full min-h-11 cursor-pointer text-base file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-md file:border file:border-garis-tegas file:bg-permukaan file:px-4 file:font-semibold file:text-tinta"
            type="file"
            accept=".csv,text/csv"
            onChange={bacaFile}
          />

          {hasil?.galatFile ? (
            <p className="mt-4 text-naik" role="alert">
              {hasil.galatFile}
            </p>
          ) : null}

          {hasil && !hasil.galatFile ? (
            <>
              <p className="mt-4 text-tinta">
                {jumlahValid} baris siap disimpan, {hasil.baris.length - jumlahValid} baris perlu diperbaiki.
              </p>
              <ul className="mt-4 flex flex-col gap-3 sm:hidden">
                {hasil.baris.map((item) => (
                  <li key={item.nomor} className="border border-garis bg-permukaan p-3">
                    <p className={`font-semibold ${item.ok ? 'text-turun' : 'text-naik'}`}>
                      Baris {item.nomor}: {item.ok ? 'Siap disimpan' : item.alasan.join(' ')}
                    </p>
                    <p className="mt-1 text-sm text-tinta">
                      {item.tanggal}, {item.provinsi}, {item.komoditas}
                      {item.pasar === '' ? ', tingkat provinsi' : `, ${item.pasar}`}, harga {item.harga}
                    </p>
                  </li>
                ))}
              </ul>
              <div className={`${kelasTabel} hidden sm:block`}>
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Pratinjau impor CSV</caption>
                  <thead className="text-tinta-redup">
                    <tr>
                      <th className={kelasKepala} scope="col">
                        Baris
                      </th>
                      <th className={kelasKepala} scope="col">
                        Tanggal
                      </th>
                      <th className={kelasKepala} scope="col">
                        Provinsi
                      </th>
                      <th className={kelasKepala} scope="col">
                        Komoditas
                      </th>
                      <th className={kelasKepala} scope="col">
                        Pasar
                      </th>
                      <th className={kelasKepala} scope="col">
                        Harga
                      </th>
                      <th className={kelasKepala} scope="col">
                        Hasil
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {hasil.baris.map((item) => (
                      <tr key={item.nomor} className={kelasBaris}>
                        <td className="px-3 py-3">{item.nomor}</td>
                        <td className="px-3 py-3">{item.tanggal}</td>
                        <td className="px-3 py-3">{item.provinsi}</td>
                        <td className="px-3 py-3">{item.komoditas}</td>
                        <td className="px-3 py-3">{item.pasar === '' ? 'Tingkat provinsi' : item.pasar}</td>
                        <td className="px-3 py-3 tabular-nums">{item.harga}</td>
                        <td className={`px-3 py-3 ${item.ok ? 'text-turun' : 'text-naik'}`}>
                          {item.ok ? 'Siap disimpan' : item.alasan.join(' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ringkas ? (
                <p
                  className={`mt-4 font-semibold ${jenisRingkas === 'sukses' ? 'text-turun' : 'text-naik'}`}
                  role={jenisRingkas === 'sukses' ? 'status' : 'alert'}
                >
                  {ringkas}
                </p>
              ) : null}
              <button
                className={`${kelasUtama} mt-4`}
                type="button"
                disabled={menyimpan || jumlahValid === 0}
                onClick={() => void simpan()}
              >
                {menyimpan ? 'Menyimpan...' : 'Simpan baris valid'}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
