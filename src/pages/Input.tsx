import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getKomoditas, getPasar, getProvinsi, simpanHargaHarian } from '../lib/api'
import { formatRupiah } from '../lib/format'
import { kirimHarga } from '../lib/simpan-harga'
import {
  inputHargaKosong,
  tanggalHariIniWit,
  validasiInputHarga,
  type GalatInputHarga,
  type InputHargaMentah,
} from '../lib/validasi-harga'
import type { Komoditas, Pasar, Provinsi } from '../types'

type Muat = 'memuat' | 'siap' | 'gagal'
type StatusForm = { jenis: 'sukses' | 'gagal'; pesan: string } | null

const kelasLabel = 'mb-1 block cursor-pointer text-sm font-semibold'
const kelasTombolSekunder =
  'mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-md border border-garis-tegas px-5 font-semibold text-tinta transition-colors duration-150 hover:bg-kertas active:bg-garis motion-reduce:transition-none'

function kelasBidang(invalid: boolean): string {
  return [
    'w-full min-h-11 cursor-pointer rounded-md border bg-permukaan px-3 text-base text-tinta disabled:cursor-not-allowed disabled:bg-kertas disabled:text-tinta-redup',
    invalid ? 'border-naik' : 'border-garis-tegas',
  ].join(' ')
}

function pesanError(error: unknown, cadangan: string): string {
  return error instanceof Error && error.message.trim() !== '' ? error.message : cadangan
}

function GalatBidang({ id, pesan }: { id: string; pesan?: string }) {
  if (!pesan) return null
  return (
    <p id={id} className="mt-1 text-sm text-naik" role="alert">
      {pesan}
    </p>
  )
}

export default function InputHarga() {
  const bantuanHargaId = useId()
  const [muat, setMuat] = useState<Muat>('memuat')
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [memuatPasar, setMemuatPasar] = useState(false)
  const [galatPasar, setGalatPasar] = useState<string | null>(null)
  const [form, setForm] = useState<InputHargaMentah>(() => ({
    ...inputHargaKosong,
    tanggal: tanggalHariIniWit(),
  }))
  const [galat, setGalat] = useState<GalatInputHarga>({})
  const [status, setStatus] = useState<StatusForm>(null)
  const [menyimpan, setMenyimpan] = useState(false)
  const [pesanMuat, setPesanMuat] = useState('')
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    let batal = false
    Promise.all([getKomoditas(), getProvinsi()])
      .then(([daftarKomoditas, daftarProvinsi]) => {
        if (batal) return
        setKomoditas(daftarKomoditas)
        setProvinsi(daftarProvinsi)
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

  function muatUlang() {
    setMuat('memuat')
    setPercobaan((nilai) => nilai + 1)
  }

  useEffect(() => {
    if (!form.provinsiId) return

    const provinsiId = Number(form.provinsiId)
    let batal = false
    getPasar(provinsiId)
      .then((daftar) => {
        if (!batal) setPasar(daftar)
      })
      .catch((error: unknown) => {
        if (!batal) {
          setPasar([])
          setGalatPasar(`${pesanError(error, 'Daftar pasar gagal dimuat.')} Pilih ulang provinsi.`)
        }
      })
      .finally(() => {
        if (!batal) setMemuatPasar(false)
      })
    return () => {
      batal = true
    }
  }, [form.provinsiId])

  const pasarNonaktif = !form.provinsiId || memuatPasar || pasar.length === 0
  const satuan = komoditas.find((item) => String(item.id) === form.komoditasId)?.satuan
  const bantuanHarga = satuan
    ? `Rupiah per ${satuan}, bilangan bulat. Titik ribuan boleh, contoh 13.500.`
    : 'Bilangan bulat rupiah, tanpa desimal. Titik ribuan boleh, contoh 13.500.'
  const daftarKosong = komoditas.length === 0 || provinsi.length === 0
  const hariIni = tanggalHariIniWit()

  function bersihkanGalat(bidang: keyof InputHargaMentah) {
    setGalat((sekarang) => {
      if (!sekarang[bidang]) return sekarang
      const berikutnya = { ...sekarang }
      delete berikutnya[bidang]
      return berikutnya
    })
    setStatus(null)
  }

  function ubah(bidang: keyof InputHargaMentah, nilai: string) {
    setForm((sekarang) => ({ ...sekarang, [bidang]: nilai }))
    bersihkanGalat(bidang)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (menyimpan) return

    const hasil = validasiInputHarga(form)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }

    setGalat({})
    setMenyimpan(true)
    setStatus(null)
    const kirim = await kirimHarga(hasil.nilai, simpanHargaHarian)
    setMenyimpan(false)

    if (!kirim.ok) {
      setStatus({ jenis: 'gagal', pesan: kirim.pesan })
      return
    }

    setForm((sekarang) => ({ ...sekarang, harga: '' }))
    setStatus({ jenis: 'sukses', pesan: `Harga ${formatRupiah(hasil.nilai.harga)} tersimpan.` })
  }

  const deskripsiPasar = [
    galat.pasarId ? 'pasar-galat' : '',
    !form.provinsiId ? 'pasar-bantuan' : '',
    form.provinsiId && !memuatPasar && !galatPasar && pasar.length === 0 ? 'pasar-kosong' : '',
    galatPasar ? 'pasar-muat' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section className="max-w-xl">
      <h1 className="text-[28px] font-bold leading-tight">Input harga harian</h1>
      <p className="mt-2 text-tinta-redup">Catat satu harga untuk satu komoditas di satu pasar. Semua isian wajib.</p>
      <p className="mt-2">
        <Link className="inline-flex min-h-11 items-center font-semibold text-nila underline" to="/input/impor">
          Impor dari CSV
        </Link>
      </p>

      {muat === 'memuat' ? (
        <p className="mt-6 text-tinta-redup" role="status">
          Memuat daftar komoditas dan provinsi.
        </p>
      ) : null}

      {muat === 'gagal' ? (
        <div className="mt-6">
          <p className="text-naik" role="alert">
            {pesanMuat}
          </p>
          <p className="mt-2 text-tinta-redup">Muat ulang daftar. Kalau masih gagal, hubungi admin.</p>
          <button type="button" className={kelasTombolSekunder} onClick={muatUlang}>
            Muat ulang
          </button>
        </div>
      ) : null}

      {muat === 'siap' && daftarKosong ? (
        <div className="mt-6">
          <p className="text-tinta">Belum ada komoditas atau provinsi yang bisa dipilih.</p>
          <p className="mt-2 text-tinta-redup">Minta admin menambahkan data, lalu muat ulang halaman ini.</p>
          <button type="button" className={kelasTombolSekunder} onClick={muatUlang}>
            Muat ulang
          </button>
        </div>
      ) : null}

      {muat === 'siap' && !daftarKosong ? (
        <form
          className="mt-6 rounded-md border border-garis bg-permukaan p-4 sm:p-6"
          noValidate
          onSubmit={onSubmit}
          aria-busy={menyimpan}
        >
          <div className="flex flex-col gap-5">
            <div>
              <label className={kelasLabel} htmlFor="komoditas">
                Komoditas
              </label>
              <select
                id="komoditas"
                className={kelasBidang(Boolean(galat.komoditasId))}
                value={form.komoditasId}
                aria-invalid={Boolean(galat.komoditasId)}
                aria-describedby={galat.komoditasId ? 'komoditas-galat' : undefined}
                onChange={(event) => ubah('komoditasId', event.target.value)}
              >
                <option value="">Pilih komoditas</option>
                {komoditas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama}
                  </option>
                ))}
              </select>
              <GalatBidang id="komoditas-galat" pesan={galat.komoditasId} />
            </div>

            <div>
              <label className={kelasLabel} htmlFor="provinsi">
                Provinsi
              </label>
              <select
                id="provinsi"
                className={kelasBidang(Boolean(galat.provinsiId))}
                value={form.provinsiId}
                aria-invalid={Boolean(galat.provinsiId)}
                aria-describedby={galat.provinsiId ? 'provinsi-galat' : undefined}
                onChange={(event) => {
                  const provinsiId = event.target.value
                  setForm((sekarang) => ({ ...sekarang, provinsiId, pasarId: '' }))
                  setPasar([])
                  setGalatPasar(null)
                  setMemuatPasar(Boolean(provinsiId))
                  setGalat((sekarang) => {
                    const berikutnya = { ...sekarang }
                    delete berikutnya.provinsiId
                    delete berikutnya.pasarId
                    return berikutnya
                  })
                  setStatus(null)
                }}
              >
                <option value="">Pilih provinsi</option>
                {provinsi.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama}
                  </option>
                ))}
              </select>
              <GalatBidang id="provinsi-galat" pesan={galat.provinsiId} />
            </div>

            <div>
              <label className={kelasLabel} htmlFor="pasar">
                Pasar
              </label>
              <select
                id="pasar"
                className={kelasBidang(Boolean(galat.pasarId))}
                value={form.pasarId}
                disabled={pasarNonaktif}
                aria-invalid={Boolean(galat.pasarId)}
                aria-busy={memuatPasar}
                aria-describedby={deskripsiPasar || undefined}
                onChange={(event) => ubah('pasarId', event.target.value)}
              >
                <option value="">{memuatPasar ? 'Memuat pasar' : 'Pilih pasar'}</option>
                {(form.provinsiId ? pasar : []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.kota ? `${item.nama}, ${item.kota}` : item.nama}
                  </option>
                ))}
              </select>
              {!form.provinsiId ? (
                <p id="pasar-bantuan" className="mt-1 text-sm text-tinta-redup">
                  Pilih provinsi dulu.
                </p>
              ) : null}
              {form.provinsiId && !memuatPasar && !galatPasar && pasar.length === 0 ? (
                <p id="pasar-kosong" className="mt-1 text-sm text-tinta">
                  Belum ada pasar untuk provinsi ini. Admin menambah pasar di halaman Kelola.
                </p>
              ) : null}
              {galatPasar ? (
                <p id="pasar-muat" className="mt-1 text-sm text-naik" role="alert">
                  {galatPasar}
                </p>
              ) : null}
              <GalatBidang id="pasar-galat" pesan={galat.pasarId} />
            </div>

            <div>
              <label className={kelasLabel} htmlFor="tanggal">
                Tanggal
              </label>
              <input
                id="tanggal"
                className={`${kelasBidang(Boolean(galat.tanggal))} cursor-text`}
                type="date"
                max={hariIni}
                value={form.tanggal}
                aria-invalid={Boolean(galat.tanggal)}
                aria-describedby={galat.tanggal ? 'tanggal-galat' : undefined}
                onChange={(event) => ubah('tanggal', event.target.value)}
              />
              <GalatBidang id="tanggal-galat" pesan={galat.tanggal} />
            </div>

            <div>
              <label className={kelasLabel} htmlFor="harga">
                Harga
              </label>
              <input
                id="harga"
                className={`${kelasBidang(Boolean(galat.harga))} cursor-text tabular-nums`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.harga}
                aria-invalid={Boolean(galat.harga)}
                aria-describedby={galat.harga ? `${bantuanHargaId} harga-galat` : bantuanHargaId}
                onChange={(event) => ubah('harga', event.target.value)}
              />
              <p id={bantuanHargaId} className="mt-1 text-sm text-tinta-redup">
                {bantuanHarga}
              </p>
              <GalatBidang id="harga-galat" pesan={galat.harga} />
            </div>
          </div>

          {status ? (
            <p
              className={`mt-6 font-semibold ${status.jenis === 'sukses' ? 'text-turun' : 'text-naik'}`}
              role={status.jenis === 'sukses' ? 'status' : 'alert'}
            >
              {status.pesan}
            </p>
          ) : null}

          <button
            className="mt-6 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:bg-tinta-redup disabled:hover:opacity-100 motion-reduce:transition-none sm:w-auto"
            type="submit"
            disabled={menyimpan}
          >
            {menyimpan ? 'Menyimpan harga...' : 'Simpan harga'}
          </button>
        </form>
      ) : null}
    </section>
  )
}
