import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  getKomoditas,
  getProvinsi,
  getSemuaPasar,
  hapusKomoditas,
  hapusPasar,
  tambahKomoditas,
  tambahPasar,
  ubahKomoditas,
  ubahPasar,
} from '../lib/api'
import {
  jalankanHapus,
  pesanDariKesalahan,
  validasiKomoditas,
  validasiPasar,
  type GalatKelola,
} from '../lib/kelola'
import type { Komoditas, Pasar, Provinsi } from '../types'

type Status = { jenis: 'sukses' | 'gagal'; pesan: string } | null
type TargetHapus = { jenis: 'komoditas' | 'pasar'; id: number; nama: string } | null
type FormKomoditas = { id: number | null; nama: string; satuan: string }
type FormPasar = { id: number | null; nama: string; provinsiId: string; kota: string }
type DaftarKelola = { komoditas: Komoditas[]; provinsi: Provinsi[]; pasar: Pasar[] }

const kelasLabel = 'mt-4 block cursor-pointer text-sm font-semibold'
const kelasBidangTeks =
  'mt-1 w-full min-h-11 cursor-text rounded-md border border-garis-tegas bg-permukaan px-3 text-base text-tinta'
const kelasBidangPilih =
  'mt-1 w-full min-h-11 cursor-pointer rounded-md border border-garis-tegas bg-permukaan px-3 text-base text-tinta'
const kelasSekunder =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-garis-tegas bg-permukaan px-4 text-sm font-semibold text-tinta transition-colors duration-150 hover:bg-kertas active:border-tinta active:bg-garis active:underline motion-reduce:transition-none disabled:cursor-not-allowed disabled:border-garis disabled:bg-kertas disabled:text-tinta-redup disabled:no-underline'
const kelasUtama =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-nila px-5 font-semibold text-permukaan transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:bg-tinta-redup disabled:hover:opacity-100 motion-reduce:transition-none'
const kelasHapus =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-naik px-5 font-semibold text-permukaan transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:bg-tinta-redup disabled:text-permukaan disabled:hover:opacity-100 motion-reduce:transition-none'
const kelasTabel = 'mt-4 overflow-x-auto border border-garis bg-permukaan sm:max-h-[65vh] sm:overflow-auto'
const kelasKepala = 'sticky top-0 bg-kertas px-3 py-3 font-semibold'
const kelasBaris = 'border-b border-garis last:border-b-0 hover:bg-kertas'

function pesanError(error: unknown, cadangan: string): string {
  return error instanceof Error && error.message.trim() !== '' ? error.message : cadangan
}

async function ambilDaftar(): Promise<DaftarKelola> {
  const [komoditas, provinsi, pasar] = await Promise.all([getKomoditas(), getProvinsi(), getSemuaPasar()])
  return { komoditas, provinsi, pasar }
}

function bukaDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  try {
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  } catch {
    dialog.setAttribute('open', '')
  }
}

export default function Kelola() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [muat, setMuat] = useState<'memuat' | 'siap' | 'gagal'>('memuat')
  const [pesanMuat, setPesanMuat] = useState('')
  const [percobaan, setPercobaan] = useState(0)
  const [komoditas, setKomoditas] = useState<Komoditas[]>([])
  const [provinsi, setProvinsi] = useState<Provinsi[]>([])
  const [pasar, setPasar] = useState<Pasar[]>([])
  const [formKomoditas, setFormKomoditas] = useState<FormKomoditas | null>(null)
  const [formPasar, setFormPasar] = useState<FormPasar | null>(null)
  const [galat, setGalat] = useState<GalatKelola>({})
  const [status, setStatus] = useState<Status>(null)
  const [menyimpan, setMenyimpan] = useState(false)
  const [target, setTarget] = useState<TargetHapus>(null)

  function terapkanDaftar(daftar: DaftarKelola) {
    setKomoditas(daftar.komoditas)
    setProvinsi(daftar.provinsi)
    setPasar(daftar.pasar)
  }

  async function muatUlang() {
    terapkanDaftar(await ambilDaftar())
  }

  useEffect(() => {
    let batal = false
    ambilDaftar()
      .then((daftar) => {
        if (batal) return
        terapkanDaftar(daftar)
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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (target) {
      bukaDialog(dialog)
      return
    }
    if (!dialog.open) return
    if (typeof dialog.close === 'function') dialog.close()
    else dialog.removeAttribute('open')
  }, [target])

  function cobaMuatUlang() {
    setMuat('memuat')
    setPercobaan((nilai) => nilai + 1)
  }

  async function setelahTulis(tulis: () => Promise<void>, sukses: string, tutup: () => void) {
    setMenyimpan(true)
    setGalat({})
    try {
      await tulis()
    } catch (error) {
      setStatus({ jenis: 'gagal', pesan: pesanDariKesalahan(error, 'simpan') })
      setMenyimpan(false)
      return
    }
    tutup()
    try {
      await muatUlang()
      setStatus({ jenis: 'sukses', pesan: sukses })
    } catch (error) {
      setStatus({
        jenis: 'gagal',
        pesan: `${sukses.replace(/\.$/, '')}, tetapi daftar gagal dimuat ulang. ${pesanError(error, 'Gagal memuat data dari Supabase.')}`,
      })
    } finally {
      setMenyimpan(false)
    }
  }

  async function simpanKomoditas(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formKomoditas || menyimpan) return
    const hasil = validasiKomoditas(formKomoditas, komoditas, formKomoditas.id ?? undefined)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }
    const baru = formKomoditas.id == null
    await setelahTulis(
      () => (baru ? tambahKomoditas(hasil.nilai) : ubahKomoditas(formKomoditas.id as number, hasil.nilai)),
      baru ? 'Komoditas tersimpan.' : 'Komoditas diperbarui.',
      () => setFormKomoditas(null),
    )
  }

  async function simpanPasar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!formPasar || menyimpan) return
    const hasil = validasiPasar(formPasar, pasar, formPasar.id ?? undefined)
    if (!hasil.ok) {
      setGalat(hasil.galat)
      setStatus(null)
      return
    }
    const baru = formPasar.id == null
    await setelahTulis(
      () => (baru ? tambahPasar(hasil.nilai) : ubahPasar(formPasar.id as number, hasil.nilai)),
      baru ? 'Pasar tersimpan.' : 'Pasar diperbarui.',
      () => setFormPasar(null),
    )
  }

  async function konfirmasiHapus() {
    if (!target || menyimpan) return
    const hapus = target.jenis === 'komoditas' ? () => hapusKomoditas(target.id) : () => hapusPasar(target.id)
    setMenyimpan(true)
    const hasil = await jalankanHapus(true, hapus)
    setMenyimpan(false)
    setTarget(null)
    if (!hasil.ok) {
      setStatus({ jenis: 'gagal', pesan: hasil.pesan })
      return
    }
    try {
      await muatUlang()
      setStatus({ jenis: 'sukses', pesan: target.jenis === 'komoditas' ? 'Komoditas dihapus.' : 'Pasar dihapus.' })
    } catch (error) {
      setStatus({
        jenis: 'gagal',
        pesan: `Data terhapus, tetapi daftar gagal dimuat ulang. ${pesanError(error, 'Gagal memuat data dari Supabase.')}`,
      })
    }
  }

  const namaProvinsi = (id: number) => provinsi.find((item) => item.id === id)?.nama ?? String(id)

  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">Kelola komoditas dan pasar</h1>
      <p className="mt-2 max-w-xl text-tinta-redup">
        Tambah, ubah, atau hapus data master. Mengubah data butuh akun admin yang sudah masuk.
      </p>
      {status ? (
        <p
          className={`mt-4 font-semibold ${status.jenis === 'sukses' ? 'text-turun' : 'text-naik'}`}
          role={status.jenis === 'sukses' ? 'status' : 'alert'}
        >
          {status.pesan}
        </p>
      ) : null}
      {muat === 'memuat' ? (
        <p className="mt-6 text-tinta-redup" role="status">
          Memuat komoditas dan pasar.
        </p>
      ) : null}
      {muat === 'gagal' ? (
        <div className="mt-6">
          <p className="text-naik" role="alert">
            {pesanMuat}
          </p>
          <p className="mt-2 text-tinta-redup">Muat ulang daftar. Kalau masih gagal, hubungi admin.</p>
          <button type="button" className={`${kelasSekunder} mt-3`} onClick={cobaMuatUlang}>
            Muat ulang
          </button>
        </div>
      ) : null}

      {muat === 'siap' ? (
        <div className="mt-8 flex flex-col gap-10">
          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold">Komoditas</h2>
              <button
                type="button"
                className={kelasSekunder}
                onClick={() => {
                  setFormPasar(null)
                  setGalat({})
                  setFormKomoditas({ id: null, nama: '', satuan: '' })
                }}
              >
                Tambah komoditas
              </button>
            </div>

            {formKomoditas ? (
              <form className="mt-4 max-w-xl border border-garis bg-permukaan p-4" onSubmit={simpanKomoditas} noValidate>
                <h3 className="text-base font-semibold">
                  {formKomoditas.id == null ? 'Komoditas baru' : 'Ubah komoditas'}
                </h3>
                <label className={kelasLabel} htmlFor="nama-komoditas">
                  Nama
                </label>
                <input
                  id="nama-komoditas"
                  className={kelasBidangTeks}
                  value={formKomoditas.nama}
                  aria-invalid={Boolean(galat.nama)}
                  onChange={(event) => setFormKomoditas({ ...formKomoditas, nama: event.target.value })}
                />
                {galat.nama ? (
                  <p className="mt-1 text-sm text-naik" role="alert">
                    {galat.nama}
                  </p>
                ) : null}
                <label className={kelasLabel} htmlFor="satuan-komoditas">
                  Satuan
                </label>
                <input
                  id="satuan-komoditas"
                  className={kelasBidangTeks}
                  value={formKomoditas.satuan}
                  aria-invalid={Boolean(galat.satuan)}
                  onChange={(event) => setFormKomoditas({ ...formKomoditas, satuan: event.target.value })}
                />
                {galat.satuan ? (
                  <p className="mt-1 text-sm text-naik" role="alert">
                    {galat.satuan}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className={kelasUtama} type="submit" disabled={menyimpan}>
                    {menyimpan ? 'Menyimpan...' : 'Simpan komoditas'}
                  </button>
                  <button
                    type="button"
                    className={kelasSekunder}
                    onClick={() => {
                      setFormKomoditas(null)
                      setGalat({})
                    }}
                  >
                    Batalkan
                  </button>
                </div>
              </form>
            ) : null}

            {komoditas.length === 0 ? (
              <p className="mt-4 text-tinta">Belum ada komoditas. Tambah komoditas untuk mulai mencatat harga.</p>
            ) : (
              <div className={kelasTabel}>
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Daftar komoditas</caption>
                  <thead className="text-tinta-redup">
                    <tr>
                      <th className={kelasKepala} scope="col">
                        Nama
                      </th>
                      <th className={kelasKepala} scope="col">
                        Satuan
                      </th>
                      <th className={kelasKepala} scope="col">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {komoditas.map((item) => (
                      <tr key={item.id} className={kelasBaris}>
                        <td className="px-3 py-3 font-semibold">{item.nama}</td>
                        <td className="px-3 py-3">{item.satuan}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Ubah ${item.nama}`}
                              onClick={() => {
                                setFormPasar(null)
                                setGalat({})
                                setFormKomoditas({
                                  id: item.id,
                                  nama: item.nama,
                                  satuan: item.satuan,
                                })
                              }}
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Hapus ${item.nama}`}
                              onClick={() => setTarget({ jenis: 'komoditas', id: item.id, nama: item.nama })}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold">Pasar</h2>
              <button
                type="button"
                className={kelasSekunder}
                onClick={() => {
                  setFormKomoditas(null)
                  setGalat({})
                  setFormPasar({ id: null, nama: '', provinsiId: '', kota: '' })
                }}
              >
                Tambah pasar
              </button>
            </div>

            {formPasar ? (
              <form className="mt-4 max-w-xl border border-garis bg-permukaan p-4" onSubmit={simpanPasar} noValidate>
                <h3 className="text-base font-semibold">{formPasar.id == null ? 'Pasar baru' : 'Ubah pasar'}</h3>
                <label className={kelasLabel} htmlFor="nama-pasar">
                  Nama
                </label>
                <input
                  id="nama-pasar"
                  className={kelasBidangTeks}
                  value={formPasar.nama}
                  aria-invalid={Boolean(galat.nama)}
                  onChange={(event) => setFormPasar({ ...formPasar, nama: event.target.value })}
                />
                {galat.nama ? (
                  <p className="mt-1 text-sm text-naik" role="alert">
                    {galat.nama}
                  </p>
                ) : null}
                <label className={kelasLabel} htmlFor="provinsi-pasar">
                  Provinsi
                </label>
                <select
                  id="provinsi-pasar"
                  className={kelasBidangPilih}
                  value={formPasar.provinsiId}
                  aria-invalid={Boolean(galat.provinsiId)}
                  onChange={(event) => setFormPasar({ ...formPasar, provinsiId: event.target.value })}
                >
                  <option value="">Pilih provinsi</option>
                  {provinsi.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
                {galat.provinsiId ? (
                  <p className="mt-1 text-sm text-naik" role="alert">
                    {galat.provinsiId}
                  </p>
                ) : null}
                <label className={kelasLabel} htmlFor="kota-pasar">
                  Kota (opsional)
                </label>
                <input
                  id="kota-pasar"
                  className={kelasBidangTeks}
                  value={formPasar.kota}
                  onChange={(event) => setFormPasar({ ...formPasar, kota: event.target.value })}
                />
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className={kelasUtama} type="submit" disabled={menyimpan}>
                    {menyimpan ? 'Menyimpan...' : 'Simpan pasar'}
                  </button>
                  <button
                    type="button"
                    className={kelasSekunder}
                    onClick={() => {
                      setFormPasar(null)
                      setGalat({})
                    }}
                  >
                    Batalkan
                  </button>
                </div>
              </form>
            ) : null}

            {pasar.length === 0 ? (
              <p className="mt-4 text-tinta">Belum ada pasar. Tambah pasar supaya petugas bisa mencatat harga.</p>
            ) : (
              <div className={kelasTabel}>
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Daftar pasar</caption>
                  <thead className="text-tinta-redup">
                    <tr>
                      <th className={kelasKepala} scope="col">
                        Nama
                      </th>
                      <th className={kelasKepala} scope="col">
                        Provinsi
                      </th>
                      <th className={kelasKepala} scope="col">
                        Kota
                      </th>
                      <th className={kelasKepala} scope="col">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pasar.map((item) => (
                      <tr key={item.id} className={kelasBaris}>
                        <td className="px-3 py-3 font-semibold">{item.nama}</td>
                        <td className="px-3 py-3">{namaProvinsi(item.provinsi_id)}</td>
                        <td className="px-3 py-3">{item.kota ?? ''}</td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Ubah ${item.nama}`}
                              onClick={() => {
                                setFormKomoditas(null)
                                setGalat({})
                                setFormPasar({
                                  id: item.id,
                                  nama: item.nama,
                                  provinsiId: String(item.provinsi_id),
                                  kota: item.kota ?? '',
                                })
                              }}
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              className={kelasSekunder}
                              aria-label={`Hapus ${item.nama}`}
                              onClick={() => setTarget({ jenis: 'pasar', id: item.id, nama: item.nama })}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className="m-auto w-[calc(100%-2rem)] max-w-md border border-garis bg-permukaan p-6 text-tinta"
        onClose={() => setTarget(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setTarget(null)
        }}
      >
        <h2 className="text-xl font-semibold">Hapus {target?.nama ?? 'data ini'}?</h2>
        <p className="mt-2 text-tinta-redup">
          Data yang masih punya harga tidak bisa dihapus. Penghapusan baru jalan setelah tombol Hapus diklik.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={kelasSekunder} onClick={() => setTarget(null)}>
            Batalkan
          </button>
          <button type="button" className={kelasHapus} onClick={() => void konfirmasiHapus()} disabled={menyimpan}>
            Hapus
          </button>
        </div>
      </dialog>
    </section>
  )
}
