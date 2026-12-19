import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { komoditas } from '../mocks/harga'
import { getKomoditas, getPasar, getProvinsi } from '../lib/api'
import InputHarga from './Input'

// Seed dan mock tidak memuat pasar. Nama ini sudah dipakai di supabase/tests/schema.test.ts.
const pasarUji = { id: 1, nama: 'Pasar Uji A', provinsi_id: 1, kota: null }

const { simpanHargaHarian } = vi.hoisted(() => ({
  simpanHargaHarian: vi.fn(),
}))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getPasar: vi.fn(async () => [{ id: 1, nama: 'Pasar Uji A', provinsi_id: 1, kota: null }]),
    simpanHargaHarian,
  }
})

async function isiFormValid() {
  render(
    <MemoryRouter>
      <InputHarga />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('option', { name: komoditas[0].nama })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Komoditas'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Provinsi'), { target: { value: '1' } })
  expect(await screen.findByRole('option', { name: pasarUji.nama })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Pasar'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2020-01-15' } })
  fireEvent.change(screen.getByLabelText('Harga'), { target: { value: '13.500' } })
}

describe('InputHarga', () => {
  beforeEach(() => {
    simpanHargaHarian.mockReset()
    simpanHargaHarian.mockResolvedValue(undefined)
    vi.mocked(getKomoditas).mockImplementation(async () => komoditas.map((item) => ({ ...item })))
    vi.mocked(getProvinsi).mockImplementation(async () => {
      const mock = await import('../mocks/harga')
      return mock.provinsi.map((item) => ({ ...item }))
    })
    vi.mocked(getPasar).mockResolvedValue([pasarUji])
  })

  it('menunjukkan pesan untuk isian yang kosong', async () => {
    render(
    <MemoryRouter>
      <InputHarga />
    </MemoryRouter>,
  )
    expect(await screen.findByRole('button', { name: 'Simpan harga' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(screen.getByText('Pilih komoditas.')).toBeInTheDocument()
    expect(screen.getByText('Pilih provinsi.')).toBeInTheDocument()
    expect(screen.getByText('Pilih pasar.')).toBeInTheDocument()
    expect(screen.getByText('Isi tanggal.')).toBeInTheDocument()
    expect(screen.getByText('Isi harga dalam rupiah.')).toBeInTheDocument()
    expect(simpanHargaHarian).not.toHaveBeenCalled()
  })

  it('menolak harga nol dan tanggal masa depan sebelum menyimpan', async () => {
    await isiFormValid()
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2099-01-01' } })
    fireEvent.change(screen.getByLabelText('Harga'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(screen.getByText('Tanggal tidak boleh lewat dari hari ini (waktu WIT).')).toBeInTheDocument()
    expect(screen.getByText('Harga harus lebih dari 0.')).toBeInTheDocument()
    expect(simpanHargaHarian).not.toHaveBeenCalled()
  })

  it('menyimpan harga terurai lalu menampilkan hasil', async () => {
    await isiFormValid()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(simpanHargaHarian).toHaveBeenCalledWith({
      komoditasId: 1,
      provinsiId: 1,
      pasarId: 1,
      tanggal: '2020-01-15',
      harga: 13500,
    })
    expect((await screen.findByRole('status')).textContent?.replace(/\s/g, ' ')).toBe('Harga Rp 13.500 tersimpan.')
    expect(screen.getByLabelText('Harga')).toHaveValue('')
  })

  it('menampilkan pesan gagal bila simpan ditolak', async () => {
    simpanHargaHarian.mockRejectedValue({ code: '23505', message: 'duplicate key' })
    await isiFormValid()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(
      await screen.findByText('Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('menampilkan pesan Error API bila daftar gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockRejectedValue(new Error('Gagal memuat data dari Supabase: putus'))
    render(<InputHarga />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: putus')
    expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument()
  })

  it('menjelaskan langkah berikutnya bila daftar komoditas kosong', async () => {
    vi.mocked(getKomoditas).mockResolvedValue([])
    render(<InputHarga />)

    expect(await screen.findByText('Belum ada komoditas atau provinsi yang bisa dipilih.')).toBeInTheDocument()
    expect(screen.getByText('Minta admin menambahkan data, lalu muat ulang halaman ini.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument()
  })
})
