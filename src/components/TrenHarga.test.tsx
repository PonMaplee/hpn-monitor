import { fireEvent, render, screen } from '@testing-library/react'
import TrenHarga from './TrenHarga'

const komoditas = Array.from({ length: 6 }, (_, index) => ({ id: index + 1, nama: `Komoditas ${index + 1}`, satuan: 'kg' }))
const harga = komoditas.flatMap((item) => [
  { id: item.id * 10, komoditas_id: item.id, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-01', harga: item.id * 1000 },
  { id: item.id * 10 + 1, komoditas_id: item.id, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-02', harga: item.id * 1100 },
])

describe('TrenHarga', () => {
  it('menavigasi tooltip dengan panah dan membatasi pilihan menjadi lima komoditas', () => {
    render(<TrenHarga status="siap" komoditas={komoditas} harga={harga} />)

    const grafik = screen.getByRole('group', { name: /Gunakan panah kiri dan kanan/ })
    fireEvent.focus(grafik)
    expect(screen.getByRole('status')).toHaveTextContent('1 Des 2026')
    fireEvent.keyDown(grafik, { key: 'ArrowRight' })
    expect(screen.getByRole('status')).toHaveTextContent('2 Des 2026')

    for (let id = 2; id <= 5; id += 1) {
      fireEvent.click(screen.getByRole('checkbox', { name: `Komoditas ${id}` }))
    }
    expect(screen.getByText('Maksimal 5 komoditas sekaligus.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Komoditas 6' })).toBeDisabled()
  })

  it('memberi warna berbeda untuk komoditas pertama dan keenam', () => {
    render(<TrenHarga status="siap" komoditas={komoditas} harga={harga} />)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Komoditas 6' }))
    const warna = [...document.querySelectorAll('polyline')].map((garis) => garis.getAttribute('stroke'))
    expect(warna).toEqual(['var(--color-nila)', '#8e3a12'])
  })

  it('menampilkan titik saat disentuh atau diarahkan penunjuk', () => {
    render(<TrenHarga status="siap" komoditas={komoditas.slice(0, 1)} harga={harga.slice(0, 2)} />)
    fireEvent.click(document.querySelector('circle')!)
    expect(screen.getByRole('status')).toHaveTextContent('Komoditas 1, 1 Des 2026')
  })
})
