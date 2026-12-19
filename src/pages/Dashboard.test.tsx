import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, vi } from 'vitest'
import { getHarga, getKomoditas } from '../lib/api'
import Dashboard from './Dashboard'

vi.mock('../lib/api', () => ({
  getKomoditas: vi.fn(),
  getHarga: vi.fn(),
}))

const komoditasPalsu = [{ id: 1, nama: 'Beras Medium', satuan: 'kg' }]

describe('Dashboard', () => {
  beforeEach(() => {
    vi.mocked(getKomoditas).mockReset()
    vi.mocked(getHarga).mockReset()
  })

  it('menampilkan rata-rata dan kenaikan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-12', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    render(<Dashboard />)

    expect(await screen.findByText('10,0%')).toBeInTheDocument()
    const ringkasan = screen.getByText('Harga hari ini').parentElement!
    const kartu = ringkasan.querySelector('ul li')
    expect(kartu?.textContent?.replace(/\s/g, ' ')).toContain('Rp 11.000')
    expect(kartu?.textContent).toContain('Naik')
    expect(ringkasan.textContent).toContain('13 Des 2026')
    expect(getHarga).toHaveBeenCalledWith({ pasarId: null })
    expect(screen.getByRole('img', { name: 'Tren harga Beras Medium' })).toBeInTheDocument()
    fireEvent.focus(screen.getByRole('group', { name: /Gunakan panah kiri dan kanan/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Beras Medium, 12 Des 2026: Rp')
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
})
