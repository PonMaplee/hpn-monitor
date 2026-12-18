import { hargaHarian, komoditas } from '../mocks/harga'
import { persenPerubahan, rataRata, susunRingkasan } from './ringkasan'

describe('rataRata', () => {
  it('mengembalikan null kalau tidak ada angka', () => {
    expect(rataRata([])).toBeNull()
  })

  it('membulatkan rata-rata ke rupiah', () => {
    expect(rataRata([10, 20, 31])).toBe(20)
  })
})

describe('persenPerubahan', () => {
  it('menghitung kenaikan terhadap hari sebelumnya', () => {
    expect(persenPerubahan(110, 100)).toBe(10)
  })

  it('mengembalikan null kalau tidak ada pembanding atau pembanding nol', () => {
    expect(persenPerubahan(110, null)).toBeNull()
    expect(persenPerubahan(110, 0)).toBeNull()
  })
})

describe('susunRingkasan', () => {
  it('mengabaikan harga pasar dan komoditas tanpa harga provinsi', () => {
    const daftar = [
      { id: 1, nama: 'Beras', satuan: 'kg' },
      { id: 2, nama: 'Gula', satuan: 'kg' },
    ]
    const baris = [
      { id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-12', harga: 10000 },
      { id: 2, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-12', harga: 12000 },
      { id: 3, komoditas_id: 1, provinsi_id: 1, pasar_id: null, tanggal: '2026-12-13', harga: 11000 },
      { id: 4, komoditas_id: 1, provinsi_id: 2, pasar_id: null, tanggal: '2026-12-13', harga: 13000 },
      { id: 5, komoditas_id: 1, provinsi_id: 1, pasar_id: 9, tanggal: '2026-12-13', harga: 99999 },
    ]

    expect(susunRingkasan(daftar, baris)).toEqual({
      tanggal: '2026-12-13',
      sebelumnya: '2026-12-12',
      label: [{ id: 1, nama: 'Beras', satuan: 'kg', harga: 12000, persen: ((12000 - 11000) / 11000) * 100 }],
    })
  })

  it('memakai tanggal terakhir pada data contoh', () => {
    const hasil = susunRingkasan(komoditas, hargaHarian)
    const beras = hasil?.label.find((item) => item.nama === 'Beras Medium')

    expect(hasil?.tanggal).toBe('2026-12-13')
    expect(hasil?.sebelumnya).toBe('2026-12-12')
    expect(beras?.harga).toBe(13905)
    expect(beras?.persen).toBeCloseTo(0.484, 2)
  })
})
