import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { getKomoditas } from '../lib/api'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import ImporHarga from './Impor'

const { simpanHargaHarian } = vi.hoisted(() => ({ simpanHargaHarian: vi.fn() }))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getSemuaPasar: vi.fn(async () => []),
    simpanHargaHarian,
  }
})

const hargaJakarta = hargaHarian.find(
  (item) => item.tanggal === '2026-12-07' && item.komoditas_id === komoditas[0].id && item.provinsi_id === provinsi[0].id,
)!.harga

const csv = [
  'tanggal,provinsi,komoditas,pasar,harga',
  `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,${hargaJakarta}`,
  `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,0`,
].join('\n')

function renderImpor() {
  return render(
    <MemoryRouter>
      <ImporHarga />
    </MemoryRouter>,
  )
}

describe('ImporHarga', () => {
  beforeEach(() => {
    simpanHargaHarian.mockReset()
    simpanHargaHarian.mockResolvedValue(undefined)
    vi.mocked(getKomoditas).mockReset()
    vi.mocked(getKomoditas).mockImplementation(async () => komoditas.map((item) => ({ ...item })))
  })

  it('menandai baris rusak di pratinjau dan hanya menyimpan yang valid', async () => {
    renderImpor()
    expect(await screen.findByLabelText('File CSV')).toBeInTheDocument()
    const file = new File([csv], 'harga.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('File CSV'), { target: { files: [file] } })

    expect(await screen.findByText('Siap disimpan')).toBeInTheDocument()
    expect(screen.getByText('Harga harus lebih dari 0.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan baris valid' }))
    expect(simpanHargaHarian).toHaveBeenCalledOnce()
    expect(simpanHargaHarian).toHaveBeenCalledWith({
      komoditasId: komoditas[0].id,
      provinsiId: provinsi[0].id,
      pasarId: null,
      tanggal: '2026-12-07',
      harga: hargaJakarta,
    })
    expect(await screen.findByRole('status')).toHaveTextContent('1 baris tersimpan.')
  })

  it('menyediakan unduhan contoh CSV', async () => {
    renderImpor()
    const tautan = await screen.findByRole('link', { name: 'Unduh contoh CSV' })
    expect(tautan).toHaveAttribute('href', '/contoh-import.csv')
    expect(tautan).toHaveAttribute('download', 'contoh-import.csv')
  })

  it('menampilkan pesan Error API saat daftar gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockRejectedValueOnce(new Error('Gagal memuat data dari Supabase: putus'))
    renderImpor()
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: putus')
    expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument()
  })

  it('melaporkan baris yang gagal disimpan tanpa mengaku semua tersimpan', async () => {
    simpanHargaHarian.mockRejectedValueOnce({ code: 'KONEKSI_KOSONG', message: 'Database belum terhubung' })
    renderImpor()
    expect(await screen.findByLabelText('File CSV')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('File CSV'), {
      target: { files: [new File([csv], 'harga.csv', { type: 'text/csv' })] },
    })
    expect(await screen.findByText('Siap disimpan')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan baris valid' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak ada baris yang tersimpan.')
    expect(screen.getByRole('alert')).toHaveTextContent('Harga belum tersimpan. Database belum terhubung.')
  })
})
