import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { getHarga, getKomoditas, getProvinsi } from '../lib/api'
import Dashboard from './Dashboard'

vi.mock('../lib/api', () => ({
  getKomoditas: vi.fn(),
  getHarga: vi.fn(),
  getProvinsi: vi.fn(),
}))

const komoditasPalsu = [{ id: 1, nama: 'Beras Medium', satuan: 'kg' }]
const provinsiPalsu = [{ id: 1, kode: '11', nama: 'Aceh' }]

function LokasiTes() {
  const lokasi = useLocation()
  return <output aria-label="Alamat filter">{lokasi.search}</output>
}

function renderDashboard(route = '/') {
  return render(<MemoryRouter initialEntries={[route]}><LokasiTes /><Dashboard /></MemoryRouter>)
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.mocked(getKomoditas).mockReset()
    vi.mocked(getHarga).mockReset()
    vi.mocked(getProvinsi).mockReset()
    vi.mocked(getProvinsi).mockResolvedValue(provinsiPalsu)
  })

  it('menampilkan rata-rata dan kenaikan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-12', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    renderDashboard()

    expect(await screen.findByText('10,0%')).toBeInTheDocument()
    const ringkasan = screen.getByText('Harga hari ini').parentElement!
    const kartu = ringkasan.querySelector('ul li')
    expect(kartu?.textContent?.replace(/\s/g, ' ')).toContain('Rp 11.000')
    expect(kartu?.textContent).toContain('Naik')
    expect(ringkasan.textContent).toContain('13 Des 2026')
    expect(getHarga).toHaveBeenCalledWith({ pasarId: null })
    await waitFor(() => {
      expect(getHarga).toHaveBeenCalledWith({ pasarId: null, tanggalMulai: '2026-12-06', tanggalAkhir: '2026-12-13' })
    })
    expect(screen.getByRole('img', { name: 'Tren harga Beras Medium' })).toBeInTheDocument()
    fireEvent.focus(screen.getByRole('group', { name: /Gunakan panah kiri dan kanan/ }))
    expect(screen.getAllByRole('status').at(-1)).toHaveTextContent('Beras Medium, 12 Des 2026: Rp')
  })

  it('menjelaskan saat belum ada harga', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([])

    renderDashboard()

    expect(await screen.findByText(/Belum ada harga rata-rata/)).toBeInTheDocument()
  })

  it('menampilkan pesan saat data gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockRejectedValue(new Error('Gagal memuat data dari Supabase: putus'))
    vi.mocked(getHarga).mockResolvedValue([])

    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: putus')
  })

  it('menyimpan filter di URL dan memuat ulang harga sesuai pilihan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    renderDashboard('/?tab=harga')
    fireEvent.change(await screen.findByLabelText('Komoditas'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Provinsi'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Tanggal mulai'), { target: { value: '2026-12-13' } })
    fireEvent.change(screen.getByLabelText('Tanggal akhir'), { target: { value: '2026-12-13' } })

    expect(await screen.findByLabelText('Alamat filter')).toHaveTextContent('?tab=harga&komoditas=1&provinsi=1&mulai=2026-12-13&sampai=2026-12-13')
    expect(getHarga).toHaveBeenCalledWith({ komoditasId: 1, provinsiId: 1, tanggalMulai: '2026-12-13', tanggalAkhir: '2026-12-13', pasarId: null })
    expect(getHarga).toHaveBeenCalledWith({ komoditasId: 1, provinsiId: 1, tanggalMulai: '2026-12-06', tanggalAkhir: '2026-12-13', pasarId: null })
  })

  it('menyembunyikan banner pada batas 10% dan menampilkannya bila batas diturunkan', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-06', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    renderDashboard()
    expect(await screen.findByText('Tidak ada komoditas yang naik lebih dari 10% dibanding 6 Des 2026.')).toBeInTheDocument()
    expect(getHarga).toHaveBeenCalledWith({ pasarId: null, tanggalMulai: '2026-12-06', tanggalAkhir: '2026-12-13' })

    fireEvent.change(screen.getByLabelText('Batas kenaikan (%)'), { target: { value: '1' } })
    expect(await screen.findByText(/1 komoditas naik lebih dari 1%/)).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Lonjakan harga per provinsi' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Lonjakan harga per provinsi' })).toHaveTextContent('Aceh')
  })

  it('menolak batas yang bukan angka', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([])

    renderDashboard()
    expect(await screen.findByLabelText('Batas kenaikan (%)')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Batas kenaikan (%)'), { target: { value: '-5' } })
    expect(screen.getByText('Batas kenaikan tidak boleh negatif.')).toBeInTheDocument()
  })

  it('menampilkan pesan Error API bila data lonjakan gagal dimuat', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockRejectedValue(new Error('Gagal memuat data dari Supabase: putus'))

    renderDashboard()
    const alerts = await screen.findAllByRole('alert')
    expect(alerts.some((item) => item.textContent?.includes('Gagal memuat data dari Supabase: putus'))).toBe(true)
  })

  it('menolak rentang tanggal terbalik tanpa mempertahankan harga lama', async () => {
    vi.mocked(getKomoditas).mockResolvedValue(komoditasPalsu)
    vi.mocked(getHarga).mockResolvedValue([
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
    ])

    renderDashboard('/?mulai=2026-12-14&sampai=2026-12-13')
    expect(await screen.findByRole('alert')).toHaveTextContent('Tanggal mulai harus sama atau sebelum tanggal akhir.')
    expect(screen.queryByText('Rp 11.000')).not.toBeInTheDocument()
  })
})
