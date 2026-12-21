import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { getHarga } from '../lib/api'
import PeringatanLonjakan from './PeringatanLonjakan'

vi.mock('../lib/api', () => ({
  getHarga: vi.fn(),
}))

const komoditas = [{ id: 1, nama: 'Beras Medium', satuan: 'kg' }]
const daftarProvinsi = [{ id: 1, kode: '31', nama: 'DKI Jakarta' }]

describe('PeringatanLonjakan', () => {
  beforeEach(() => {
    vi.mocked(getHarga).mockReset()
    vi.mocked(getHarga).mockResolvedValue([])
  })

  it('selalu meminta rentang 7 hari, termasuk saat filter tanggal kosong', async () => {
    render(
      <MemoryRouter>
        <PeringatanLonjakan daftarKomoditas={komoditas} daftarProvinsi={daftarProvinsi} />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Belum ada harga tingkat provinsi untuk dicek lonjakannya.')).toBeInTheDocument()
    expect(getHarga).toHaveBeenCalledWith({
      pasarId: null,
      tanggalMulai: '2026-12-06',
      tanggalAkhir: '2026-12-13',
    })
  })

  it('memakai tanggal akhir filter sebagai ujung rentang 7 hari', async () => {
    render(
      <MemoryRouter>
        <PeringatanLonjakan
          tanggalAkhir="2026-12-10"
          daftarKomoditas={komoditas}
          daftarProvinsi={daftarProvinsi}
        />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Belum ada harga tingkat provinsi untuk dicek lonjakannya.')).toBeInTheDocument()
    expect(getHarga).toHaveBeenCalledWith({
      pasarId: null,
      tanggalMulai: '2026-12-03',
      tanggalAkhir: '2026-12-10',
    })
  })
})
