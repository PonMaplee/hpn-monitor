import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import * as api from '../lib/api'
import Provinsi from './Provinsi'

vi.mock('../lib/api', async (importOriginal) => {
  const { buatApi } = await importOriginal<typeof api>()
  return buatApi(null)
})

vi.mock('./PetaHargaProvinsi', () => {
  throw new Error('Berkas peta tidak tersedia')
})

it('tetap menampilkan tabel provinsi jika berkas peta gagal dimuat', async () => {
  render(<Provinsi />, { wrapper: MemoryRouter })

  expect(await screen.findByRole('alert')).toHaveTextContent('Peta gagal dimuat.')
  expect(screen.getByRole('table', { name: 'Harga terbaru per komoditas dan provinsi' })).toBeInTheDocument()
})
