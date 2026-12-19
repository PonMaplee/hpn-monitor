import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App'
import * as api from '../lib/api'
import { komoditas } from '../mocks/harga'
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
  })

  it('mengubah arah urutan dan menampilkan hasil pencarian atau pesan kosong', async () => {
    render(<Provinsi />)

    const beras = await screen.findByRole('button', { name: komoditas[0].nama })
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
    expect(ambilHarga).toHaveBeenCalledWith({ pasarId: null })
  })

  it('menjelaskan jika permintaan harga provinsi gagal', async () => {
    vi.spyOn(api, 'getHarga').mockRejectedValue(new Error('Koneksi terputus'))
    render(<Provinsi />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Harga provinsi gagal dimuat.')
  })
})
