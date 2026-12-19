import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, vi } from 'vitest'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import Dashboard from './Dashboard'

vi.mock('../lib/api', () => ({
  getKomoditas: vi.fn(),
  getProvinsi: vi.fn(),
  getHarga: vi.fn(),
}))

const komoditasPalsu = [{ id: 1, nama: 'Beras Medium', satuan: 'kg' }]
const provinsiPalsu = [{ id: 1, kode: '31', nama: 'DKI Jakarta' }]

describe('Dashboard', () => {
  beforeEach(() => {
    vi.mocked(getKomoditas).mockReset()
    vi.mocked(getProvinsi).mockReset()
    vi.mocked(getHarga).mockReset()
    vi.mocked(getProvinsi).mockResolvedValue(provinsiPalsu)
  })

  it('menampilkan rata-rata dan kenaikan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-12', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    render(<Dashboard />)

    expect(await screen.findByText('10,0%')).toBeInTheDocument()
    const kartu = screen.getByText('Beras Medium').closest('li')
    expect(kartu?.textContent?.replace(/\s/g, ' ')).toContain('Rp 11.000')
    expect(kartu?.textContent).toContain('Naik')
    expect(screen.getAllByText(/13 Des 2026/).length).toBeGreaterThan(0)
    expect(getHarga).toHaveBeenCalledWith()
  })

  it('menjelaskan saat belum ada harga', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([])

    render(<Dashboard />)

    expect(await screen.findByText(/Belum ada harga rata-rata/)).toBeInTheDocument()
  })

  it('menampilkan pesan saat data gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockRejectedValue(new Error('Gagal memuat data dari Supabase: putus'))
    vi.mocked(getHarga).mockResolvedValue([])

    render(<Dashboard />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: putus')
  })

  it('menyembunyikan banner pada batas 10% dan menampilkannya bila batas diturunkan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-12', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    render(<Dashboard />)
    expect(await screen.findByText('Tidak ada lonjakan di atas batas pada data yang ada.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Batas kenaikan'), { target: { value: '1' } })
    expect(await screen.findByRole('status')).toHaveTextContent(/Naik di atas batas:/)
    expect(screen.getByRole('table', { name: 'Lonjakan harga per provinsi' })).toBeInTheDocument()
    expect(screen.getByText('DKI Jakarta')).toBeInTheDocument()
  })

  it('menolak batas yang bukan angka', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([])

    render(<Dashboard />)
    expect(await screen.findByLabelText('Batas kenaikan')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Batas kenaikan'), { target: { value: '-5' } })
    expect(screen.getByText('Batas kenaikan tidak boleh negatif.')).toBeInTheDocument()
  })
})
