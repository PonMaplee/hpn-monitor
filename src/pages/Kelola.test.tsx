import { fireEvent, render, screen } from '@testing-library/react'
import { getKomoditas, getSemuaPasar } from '../lib/api'
import { komoditas } from '../mocks/harga'
import Kelola from './Kelola'

const api = vi.hoisted(() => ({
  tambahKomoditas: vi.fn(),
  ubahKomoditas: vi.fn(),
  hapusKomoditas: vi.fn(),
  tambahPasar: vi.fn(),
  ubahPasar: vi.fn(),
  hapusPasar: vi.fn(),
}))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getSemuaPasar: vi.fn(async () => []),
    tambahKomoditas: api.tambahKomoditas,
    ubahKomoditas: api.ubahKomoditas,
    hapusKomoditas: api.hapusKomoditas,
    tambahPasar: api.tambahPasar,
    ubahPasar: api.ubahPasar,
    hapusPasar: api.hapusPasar,
  }
})

describe('Kelola', () => {
  beforeEach(() => {
    for (const fn of Object.values(api)) {
      fn.mockReset()
      fn.mockResolvedValue(undefined)
    }
    vi.mocked(getKomoditas).mockReset()
    vi.mocked(getKomoditas).mockImplementation(async () => komoditas.map((item) => ({ ...item })))
    vi.mocked(getSemuaPasar).mockReset()
    vi.mocked(getSemuaPasar).mockResolvedValue([])
  })

  it('menolak komoditas tanpa nama dan yang namanya duplikat', async () => {
    render(<Kelola />)
    expect(await screen.findByText(komoditas[0].nama)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tambah komoditas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan komoditas' }))
    expect(screen.getByText('Isi nama komoditas.')).toBeInTheDocument()
    expect(screen.getByText('Isi satuan, misalnya kg atau liter.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: ' beras medium ' } })
    fireEvent.change(screen.getByLabelText('Satuan'), { target: { value: 'kg' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan komoditas' }))
    expect(screen.getByText('Nama ini sudah dipakai. Gunakan nama lain.')).toBeInTheDocument()
    expect(api.tambahKomoditas).not.toHaveBeenCalled()
  })

  it('tidak menghapus sebelum konfirmasi, lalu menghapus setelahnya', async () => {
    render(<Kelola />)
    expect(await screen.findByRole('button', { name: 'Hapus Beras Medium' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Beras Medium' }))
    expect(screen.getByRole('heading', { name: 'Hapus Beras Medium?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    expect(api.hapusKomoditas).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Beras Medium' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(api.hapusKomoditas).toHaveBeenCalledWith(1)
    expect(await screen.findByRole('status')).toHaveTextContent('Komoditas dihapus.')
  })

  it('menampilkan pesan Error API saat daftar gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockRejectedValueOnce(new Error('Gagal memuat data dari Supabase: putus'))
    render(<Kelola />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: putus')
    expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument()
  })

  it('menutup form bila simpan berhasil tetapi daftar gagal dimuat ulang', async () => {
    vi.mocked(getKomoditas)
      .mockResolvedValueOnce(komoditas.map((item) => ({ ...item })))
      .mockRejectedValueOnce(new Error('Gagal memuat data dari Supabase: putus'))
    render(<Kelola />)
    expect(await screen.findByText(komoditas[0].nama)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tambah komoditas' }))
    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: 'Kedelai' } })
    fireEvent.change(screen.getByLabelText('Satuan'), { target: { value: 'kg' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan komoditas' }))

    expect(api.tambahKomoditas).toHaveBeenCalledWith({ nama: 'Kedelai', satuan: 'kg' })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Komoditas tersimpan, tetapi daftar gagal dimuat ulang.',
    )
    expect(screen.queryByRole('button', { name: 'Simpan komoditas' })).not.toBeInTheDocument()
  })

  it('menghapus pasar setelah konfirmasi', async () => {
    vi.mocked(getSemuaPasar).mockResolvedValue([
      { id: 1, nama: 'Pasar Uji A', provinsi_id: 1, kota: null },
    ])
    render(<Kelola />)
    expect(await screen.findByRole('button', { name: 'Hapus Pasar Uji A' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Pasar Uji A' }))
    expect(screen.getByRole('heading', { name: 'Hapus Pasar Uji A?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    expect(api.hapusPasar).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Pasar Uji A' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(api.hapusPasar).toHaveBeenCalledWith(1)
    expect(await screen.findByRole('status')).toHaveTextContent('Pasar dihapus.')
  })
})
