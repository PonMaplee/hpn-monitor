import { fireEvent, render, screen, within } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as api from '../lib/api'
import { formatRupiah } from '../lib/format'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import Komoditas from './Komoditas'

vi.mock('../lib/api', async (importOriginal) => {
  const { buatApi } = await importOriginal<typeof api>()
  return buatApi(null)
})

afterEach(() => {
  vi.restoreAllMocks()
})

const [beras, cabai] = komoditas

function renderDetail(id: string | number) {
  render(
    <MemoryRouter initialEntries={[`/komoditas/${id}`]}>
      <Link to={`/komoditas/${cabai.id}`}>Ganti komoditas</Link>
      <Routes>
        <Route path="/komoditas/:id" element={<Komoditas />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('halaman detail komoditas', () => {
  it('menampilkan ringkasan nasional dan harga per provinsi dari data contoh', async () => {
    const permintaanHarga = vi.spyOn(api, 'getHarga')
    const tanggal = hargaHarian.at(-1)!.tanggal
    const hargaBeras = hargaHarian.filter((catatan) => catatan.komoditas_id === beras.id && catatan.tanggal === tanggal)
    const rata = Math.round(hargaBeras.reduce((total, catatan) => total + catatan.harga, 0) / hargaBeras.length)
    renderDetail(beras.id)

    expect(await screen.findByRole('heading', { name: beras.nama })).toBeInTheDocument()
    expect(screen.getByText('Sumber data: data contoh HPN Monitor.')).toBeInTheDocument()
    expect(screen.getByText('Rata-rata nasional').nextElementSibling)
      .toHaveTextContent(formatRupiah(rata).replace(/\s/g, ' '))
    expect(screen.getByText('Harga tertinggi')).toBeInTheDocument()
    expect(screen.getByText('Harga terendah')).toBeInTheDocument()

    const tabel = screen.getByRole('table', { name: 'Harga per provinsi' })
    expect(within(tabel).getAllByRole('rowheader')).toHaveLength(provinsi.length)
    expect(within(tabel).getByRole('rowheader', { name: 'Bali' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kembali ke harga per provinsi' })).toHaveAttribute('href', '/provinsi')
    expect(permintaanHarga).toHaveBeenCalledWith({
      komoditasId: beras.id,
      pasarId: null,
      tanggalMulai: '2026-09-15',
      tanggalAkhir: tanggal,
    })
  })

  it('memuat komoditas baru saat ID pada URL berubah', async () => {
    renderDetail(beras.id)
    await screen.findByRole('heading', { name: beras.nama })

    fireEvent.click(screen.getByRole('link', { name: 'Ganti komoditas' }))
    expect(await screen.findByRole('heading', { name: cabai.nama })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: beras.nama })).not.toBeInTheDocument()
  })

  it.each(['abc', '99999'])('menjelaskan ID %s yang tidak dikenal tanpa meminta data harga', async (id) => {
    const permintaanHarga = vi.spyOn(api, 'getHarga')
    renderDetail(id)

    expect(await screen.findByRole('heading', { name: 'Komoditas tidak ditemukan' })).toBeInTheDocument()
    expect(permintaanHarga).not.toHaveBeenCalled()
  })

  it('menjelaskan apa yang perlu dilakukan jika data harga kosong', async () => {
    vi.spyOn(api, 'getHarga').mockResolvedValue([])
    renderDetail(beras.id)

    expect(await screen.findByText('Harga baru muncul setelah petugas mengisi halaman Input.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('menampilkan pesan API dan mengulang permintaan harga saat pengguna mencoba lagi', async () => {
    const permintaanHarga = vi.spyOn(api, 'getHarga')
      .mockRejectedValueOnce(new Error('Gagal memuat data dari Supabase: Koneksi terputus'))
    renderDetail(beras.id)

    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data dari Supabase: Koneksi terputus')
    fireEvent.click(screen.getByRole('button', { name: 'Muat ulang harga' }))
    expect(await screen.findByRole('heading', { name: beras.nama })).toBeInTheDocument()
    expect(permintaanHarga).toHaveBeenCalledTimes(2)
  })
})
