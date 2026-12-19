import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatRupiah, formatTanggal } from '../lib/format'
import { buatBarisHargaProvinsi, rentangHargaProvinsi } from '../lib/harga-provinsi'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import PetaHargaProvinsi from './PetaHargaProvinsi'

const baris = buatBarisHargaProvinsi(provinsi, hargaHarian)
const rentang = rentangHargaProvinsi(baris)
const bali = baris.find((item) => item.provinsi.kode === '51')

describe('peta harga provinsi', () => {
  it('menampilkan 38 wilayah dan detail harga saat poligon dipilih', () => {
    render(<PetaHargaProvinsi baris={baris} komoditas={komoditas} rentang={rentang} />)

    const peta = screen.getByRole('group', { name: 'Peta Indonesia' })
    const area = peta.querySelector('path[data-kode="51"]')!
    const catatan = bali!.harga.get(komoditas[0].id)!
    const detail = screen.getByRole('status')

    expect(peta.querySelectorAll('path[data-kode]')).toHaveLength(38)
    expect(area).not.toHaveAttribute('fill', 'url(#tanpa-harga-peta)')
    fireEvent.click(area)
    expect(within(detail).getByRole('heading', { name: 'Bali' })).toBeInTheDocument()
    expect(detail).toHaveTextContent(formatRupiah(catatan.harga).replace(/\s/g, ' '))
    expect(within(detail).getByText(formatTanggal(catatan.tanggal))).toHaveAttribute('datetime', catatan.tanggal)

    fireEvent.change(screen.getByLabelText('Komoditas'), { target: { value: String(komoditas[1].id) } })
    expect(screen.getByLabelText('Provinsi pada peta')).toHaveValue('51')
    expect(within(detail).getByText(komoditas[1].nama)).toBeInTheDocument()
    expect(detail).toHaveTextContent(formatRupiah(bali!.harga.get(komoditas[1].id)!.harga).replace(/\s/g, ' '))
  })

  it('menandai wilayah tanpa harga dan memungkinkan pemilihan lewat daftar provinsi', () => {
    render(<PetaHargaProvinsi baris={baris} komoditas={komoditas} rentang={rentang} />)

    const peta = screen.getByRole('group', { name: 'Peta Indonesia' })
    const daftar = screen.getByRole('combobox', { name: 'Provinsi pada peta' })
    const detail = screen.getByRole('status')
    expect(within(daftar).getByRole('option', { name: 'Papua Pegunungan' })).toHaveValue('97')
    expect(peta.querySelector('path[data-kode="97"]')).toHaveAttribute('fill', 'url(#tanpa-harga-peta)')
    expect(screen.getByText('Tanpa data')).toBeInTheDocument()

    fireEvent.change(daftar, { target: { value: '97' } })
    expect(within(detail).getByRole('heading', { name: 'Papua Pegunungan' })).toBeInTheDocument()
    expect(within(detail).getByText('Belum ada harga untuk provinsi ini.')).toBeInTheDocument()
  })

  it('memindahkan fokus dengan panah dan memilih wilayah dengan Enter atau Spasi', () => {
    render(<PetaHargaProvinsi baris={baris} komoditas={komoditas} rentang={rentang} />)

    const peta = screen.getByRole('group', { name: 'Peta Indonesia' })
    const aceh = within(peta).getByRole('button', { name: 'Aceh' })
    const bali = within(peta).getByRole('button', { name: 'Bali' })
    expect(aceh).toHaveAttribute('tabindex', '0')
    expect(bali).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(aceh, { key: 'ArrowRight' })
    expect(bali).toHaveFocus()
    expect(bali).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(bali, { key: 'Enter' })
    expect(bali).toHaveAttribute('aria-pressed', 'true')

    fireEvent.keyDown(bali, { key: 'ArrowLeft' })
    fireEvent.keyDown(aceh, { key: ' ' })
    expect(aceh).toHaveAttribute('aria-pressed', 'true')
    expect(bali).toHaveAttribute('aria-pressed', 'false')
  })
})
