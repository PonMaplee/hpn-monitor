import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App'
import * as api from '../lib/api'
import { AuthContext, authKeluar } from '../lib/auth'
import { batasTanggalHargaProvinsi } from '../lib/harga-provinsi'
import { tanggalHariIniWit } from '../lib/validasi-harga'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import Provinsi from './Provinsi'

vi.mock('../lib/api', async (importOriginal) => {
  const { buatApi } = await importOriginal<typeof api>()
  return buatApi(null)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('halaman harga per provinsi', () => {
  it('menampilkan tabel dan penanda harga saat route /provinsi dibuka langsung', async () => {
    render(
      <MemoryRouter initialEntries={['/provinsi']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Harga per Provinsi' })).toBeInTheDocument()
    expect(screen.getByText('Memuat harga provinsi.')).toBeInTheDocument()
    expect(await screen.findAllByRole('columnheader')).toHaveLength(komoditas.length + 1)
    expect(screen.getAllByText('Tertinggi')).toHaveLength(komoditas.length)
    expect(screen.getAllByText('Terendah')).toHaveLength(komoditas.length)

    const [beras] = komoditas
    const tautan = screen.getByRole('link', { name: beras.nama })
    expect(tautan).toHaveAttribute('href', `/komoditas/${beras.id}`)
    fireEvent.click(tautan)
    expect(await screen.findByRole('heading', { name: beras.nama })).toBeInTheDocument()
  })

  it('mengubah arah urutan dan menampilkan hasil pencarian atau pesan kosong', async () => {
    render(<Provinsi />, { wrapper: MemoryRouter })

    const beras = await screen.findByRole('button', { name: `Urutkan harga ${komoditas[0].nama}` })
    expect(beras.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    fireEvent.click(beras)
    expect(beras.closest('th')).toHaveAttribute('aria-sort', 'ascending')
    fireEvent.click(beras)
    expect(beras.closest('th')).toHaveAttribute('aria-sort', 'descending')

    const cari = screen.getByRole('searchbox', { name: 'Cari provinsi' })
    fireEvent.change(cari, { target: { value: 'bali' } })
    const tabel = screen.getByRole('table')
    expect(within(tabel).getAllByRole('rowheader')).toHaveLength(1)
    expect(within(tabel).getByRole('rowheader', { name: 'Bali' })).toBeInTheDocument()
    expect(within(tabel).queryByText('Tertinggi')).not.toBeInTheDocument()
    expect(within(tabel).queryByText('Terendah')).not.toBeInTheDocument()

    fireEvent.change(cari, { target: { value: 'tidak ada' } })
    expect(within(tabel).getByText('Provinsi tidak ditemukan. Coba nama lain.')).toBeInTheDocument()
  })

  it('menjelaskan jika API belum memiliki harga provinsi', async () => {
    const ambilHarga = vi.spyOn(api, 'getHarga').mockResolvedValue([])
    render(<Provinsi />)

    expect(await screen.findByText('Belum ada harga rata-rata tingkat provinsi.')).toBeInTheDocument()
    expect(screen.getByText('Harga baru muncul setelah petugas mengisi halaman Input.')).toBeInTheDocument()
    expect(screen.getByText('Sumber data: data contoh HPN Monitor.')).toBeInTheDocument()
    expect(screen.getByText('Harga terbaru dalam 90 hari hingga 13 Des 2026.')).toBeInTheDocument()
    expect(ambilHarga).toHaveBeenCalledWith({ pasarId: null, tanggalMulai: '2026-09-15', tanggalAkhir: '2026-12-13' })
  })

  it('menonaktifkan ekspor jika provinsi yang cocok belum memiliki harga', async () => {
    const bali = provinsi.find(({ nama }) => nama === 'Bali')!
    vi.spyOn(api, 'getHarga').mockResolvedValue(hargaHarian.filter(({ provinsi_id }) => provinsi_id !== bali.id))
    render(<Provinsi />, { wrapper: MemoryRouter })

    const ekspor = await screen.findByRole('button', { name: 'Ekspor CSV' })
    expect(ekspor).toBeEnabled()

    const cari = screen.getByRole('searchbox', { name: 'Cari provinsi' })
    fireEvent.change(cari, { target: { value: 'Bali' } })
    expect(screen.getByRole('rowheader', { name: 'Bali' })).toBeInTheDocument()
    expect(screen.getByText('Tidak ada harga untuk diekspor.')).toBeInTheDocument()
    expect(ekspor).toBeDisabled()

    fireEvent.change(cari, { target: { value: 'tidak ditemukan' } })
    expect(ekspor).toBeDisabled()
  })

  it('membatasi harga Supabase hingga hari ini menurut WIT', async () => {
    const ambilHarga = vi.spyOn(api, 'getHarga').mockResolvedValue([])
    const tanggalAkhir = tanggalHariIniWit()
    render(
      <AuthContext.Provider value={{ ...authKeluar, tersedia: true }}>
        <Provinsi />
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('Belum ada harga rata-rata tingkat provinsi.')).toBeInTheDocument()
    expect(screen.getByText('Sumber data: Supabase HPN Monitor.')).toBeInTheDocument()
    expect(ambilHarga).toHaveBeenCalledWith({ pasarId: null, ...batasTanggalHargaProvinsi(tanggalAkhir) })
  })

  it('menjelaskan jika permintaan harga provinsi gagal', async () => {
    vi.spyOn(api, 'getHarga').mockRejectedValue(new Error('Gagal memuat data dari Supabase: Koneksi terputus'))
    render(<Provinsi />)

    const galat = await screen.findByRole('alert')
    expect(galat).toHaveTextContent('Gagal memuat data dari Supabase: Koneksi terputus')
    expect(galat).toHaveTextContent('Muat ulang halaman untuk mencoba lagi.')
  })
})
