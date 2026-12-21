import type { SupabaseClient } from '@supabase/supabase-js'
import * as mock from '../mocks/harga'
import { buatApi, saringHarga, UKURAN_HALAMAN } from './api'

type Panggilan = [metode: string, ...argumen: unknown[]]

// Query builder Supabase palsu: mencatat setiap pemanggilan dan mengembalikan
// halaman hasil berurutan setiap kali query di-await.
function klienPalsu(halaman: unknown[][], error: { message: string } | null = null) {
  const panggilan: Panggilan[] = []
  let ke = 0
  const builder: Record<string, unknown> = {}
  for (const metode of ['select', 'eq', 'is', 'gte', 'lte', 'order', 'range', 'insert', 'update', 'delete']) {
    builder[metode] = (...argumen: unknown[]) => {
      panggilan.push([metode, ...argumen])
      return builder
    }
  }
  builder.then = (selesai: (hasil: unknown) => void) =>
    selesai(error ? { data: null, error } : { data: halaman[ke++] ?? [], error: null })
  const client = {
    from: (tabel: string) => {
      panggilan.push(['from', tabel])
      return builder
    },
  }
  return { client: client as unknown as SupabaseClient, panggilan }
}

describe('api tanpa Supabase (fallback mock)', () => {
  const api = buatApi(null)

  it('getKomoditas mengembalikan komoditas mock urut nama', async () => {
    const hasil = await api.getKomoditas()
    expect(hasil).toHaveLength(mock.komoditas.length)
    expect(hasil.map((k) => k.nama)).toEqual([...hasil.map((k) => k.nama)].sort((a, b) => a.localeCompare(b, 'id')))
  })

  it('getProvinsi mengembalikan provinsi mock urut kode BPS', async () => {
    const hasil = await api.getProvinsi()
    expect(hasil.map((p) => p.kode)).toEqual(['12', '31', '32', '35', '51'])
  })

  it('getHarga tanpa filter mengembalikan semua harga mock', async () => {
    expect(await api.getHarga()).toHaveLength(mock.hargaHarian.length)
  })

  it('getPasar tanpa Supabase mengembalikan daftar kosong', async () => {
    expect(await api.getPasar(1)).toEqual([])
  })

  it('getSemuaPasar tanpa Supabase mengembalikan daftar kosong', async () => {
    expect(await api.getSemuaPasar()).toEqual([])
  })

  it('tulis kelola tanpa Supabase menolak tanpa mengubah mock', async () => {
    await expect(api.tambahKomoditas({ nama: mock.komoditas[0].nama, satuan: mock.komoditas[0].satuan })).rejects.toMatchObject(
      {
        code: 'KONEKSI_KOSONG',
      },
    )
    await expect(api.hapusKomoditas(mock.komoditas[0].id)).rejects.toMatchObject({ code: 'KONEKSI_KOSONG' })
    await expect(api.hapusPasar(1)).rejects.toMatchObject({ code: 'KONEKSI_KOSONG' })
  })

  it('simpanHargaHarian tanpa Supabase menolak tanpa menulis mock', async () => {
    await expect(
      api.simpanHargaHarian({
        komoditasId: 1,
        provinsiId: 1,
        pasarId: 1,
        tanggal: '2026-12-13',
        harga: 13500,
      }),
    ).rejects.toMatchObject({ code: 'KONEKSI_KOSONG' })
  })

  it('getHarga menyaring komoditas, provinsi, dan rentang tanggal (inklusif)', async () => {
    const hasil = await api.getHarga({
      komoditasId: 1,
      provinsiId: 2,
      tanggalMulai: '2026-12-08',
      tanggalAkhir: '2026-12-10',
    })
    expect(hasil.map((h) => h.tanggal)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10'])
    expect(hasil.every((h) => h.komoditas_id === 1 && h.provinsi_id === 2)).toBe(true)
  })

  it('tidak mengubah urutan atau isi data mock', async () => {
    const sebelum = structuredClone(mock.komoditas)
    await api.getKomoditas()
    expect(mock.komoditas).toEqual(sebelum)
  })
})

describe('saringHarga', () => {
  const data = mock.hargaHarian.slice(0, 3)

  it('pasarId null hanya mengambil harga tingkat provinsi', () => {
    const campuran = [...data, { ...data[0], id: 9999, pasar_id: 7 }]
    expect(saringHarga(campuran, { pasarId: null }).some((h) => h.pasar_id !== null)).toBe(false)
    expect(saringHarga(campuran, { pasarId: 7 }).map((h) => h.id)).toEqual([9999])
  })

  it('mengurutkan berdasarkan tanggal lalu id', () => {
    const acak = [...mock.hargaHarian].reverse()
    const hasil = saringHarga(acak, {})
    for (let i = 1; i < hasil.length; i++) {
      const urut = hasil[i - 1].tanggal < hasil[i].tanggal || (hasil[i - 1].tanggal === hasil[i].tanggal && hasil[i - 1].id < hasil[i].id)
      expect(urut).toBe(true)
    }
  })
})

describe('api dengan Supabase', () => {
  it('getKomoditas dan getProvinsi memilih kolom dan urutan yang benar', async () => {
    const { client, panggilan } = klienPalsu([mock.komoditas, mock.provinsi])
    const api = buatApi(client)
    expect(await api.getKomoditas()).toEqual(mock.komoditas)
    expect(await api.getProvinsi()).toEqual(mock.provinsi)
    expect(panggilan).toEqual([
      ['from', 'komoditas'],
      ['select', 'id, nama, satuan'],
      ['order', 'nama'],
      ['from', 'provinsi'],
      ['select', 'id, kode, nama'],
      ['order', 'kode'],
    ])
  })

  it('getHarga menerjemahkan filter ke query', async () => {
    const { client, panggilan } = klienPalsu([[]])
    await buatApi(client).getHarga({
      komoditasId: 1,
      provinsiId: 2,
      pasarId: null,
      tanggalMulai: '2026-12-01',
      tanggalAkhir: '2026-12-07',
    })
    expect(panggilan).toEqual([
      ['from', 'harga_harian'],
      ['select', 'id, komoditas_id, provinsi_id, pasar_id, tanggal, harga'],
      ['eq', 'komoditas_id', 1],
      ['eq', 'provinsi_id', 2],
      ['is', 'pasar_id', null],
      ['gte', 'tanggal', '2026-12-01'],
      ['lte', 'tanggal', '2026-12-07'],
      ['order', 'tanggal'],
      ['order', 'id'],
      ['range', 0, UKURAN_HALAMAN - 1],
    ])
  })

  it('getHarga dengan pasarId angka memakai eq', async () => {
    const { client, panggilan } = klienPalsu([[]])
    await buatApi(client).getHarga({ pasarId: 3 })
    expect(panggilan).toContainEqual(['eq', 'pasar_id', 3])
  })

  it('getHarga mengambil halaman berikutnya sampai halaman tidak penuh', async () => {
    const penuh = Array.from({ length: UKURAN_HALAMAN }, (_, i) => ({ ...mock.hargaHarian[0], id: i + 1 }))
    const sisa = mock.hargaHarian.slice(0, 2)
    const { client, panggilan } = klienPalsu([penuh, sisa])
    const hasil = await buatApi(client).getHarga()
    expect(hasil).toHaveLength(UKURAN_HALAMAN + 2)
    expect(panggilan.filter(([m]) => m === 'range')).toEqual([
      ['range', 0, UKURAN_HALAMAN - 1],
      ['range', UKURAN_HALAMAN, 2 * UKURAN_HALAMAN - 1],
    ])
  })

  it('melempar error yang jelas saat Supabase gagal', async () => {
    const { client } = klienPalsu([], { message: 'permission denied' })
    await expect(buatApi(client).getKomoditas()).rejects.toThrow(
      'Gagal memuat data dari Supabase: permission denied',
    )
  })

  it('getPasar menyaring provinsi dan mengurutkan nama', async () => {
    // Seed dan mock tidak memuat pasar. Nama ini sudah dipakai di supabase/tests/schema.test.ts.
    const pasar = [{ id: 1, nama: 'Pasar Uji A', provinsi_id: 1, kota: null }]
    const { client, panggilan } = klienPalsu([pasar])
    expect(await buatApi(client).getPasar(1)).toEqual(pasar)
    expect(panggilan).toEqual([
      ['from', 'pasar'],
      ['select', 'id, nama, provinsi_id, kota'],
      ['eq', 'provinsi_id', 1],
      ['order', 'nama'],
    ])
  })

  it('getSemuaPasar mengurutkan nama lalu id dan mengambil halaman berikutnya', async () => {
    const penuh = Array.from({ length: UKURAN_HALAMAN }, (_, i) => ({
      id: i + 1,
      nama: mock.komoditas[0].nama,
      provinsi_id: mock.provinsi[0].id,
      kota: null,
    }))
    const sisa = [{ id: UKURAN_HALAMAN + 1, nama: mock.komoditas[1].nama, provinsi_id: mock.provinsi[1].id, kota: null }]
    const { client, panggilan } = klienPalsu([penuh, sisa])
    const hasil = await buatApi(client).getSemuaPasar()
    expect(hasil).toHaveLength(UKURAN_HALAMAN + 1)
    expect(panggilan.filter(([metode]) => metode === 'order')).toEqual([
      ['order', 'nama'],
      ['order', 'id'],
      ['order', 'nama'],
      ['order', 'id'],
    ])
    expect(panggilan.filter(([metode]) => metode === 'range')).toEqual([
      ['range', 0, UKURAN_HALAMAN - 1],
      ['range', UKURAN_HALAMAN, 2 * UKURAN_HALAMAN - 1],
    ])
  })

  it('hapus komoditas menolak bila RLS mengembalikan 0 baris', async () => {
    const hapus = klienPalsu([[]])
    await expect(buatApi(hapus.client).hapusKomoditas(mock.komoditas[0].id)).rejects.toMatchObject({ code: '42501' })
  })

  it('hapus pasar menolak bila RLS mengembalikan 0 baris', async () => {
    const hapus = klienPalsu([[]])
    await expect(buatApi(hapus.client).hapusPasar(1)).rejects.toMatchObject({ code: '42501' })
  })

  it('ubah komoditas berhasil bila ada baris yang berubah', async () => {
    const { client, panggilan } = klienPalsu([[{ id: mock.komoditas[0].id }]])
    await buatApi(client).ubahKomoditas(mock.komoditas[0].id, {
      nama: mock.komoditas[0].nama,
      satuan: mock.komoditas[0].satuan,
    })
    expect(panggilan).toEqual([
      ['from', 'komoditas'],
      ['update', { nama: mock.komoditas[0].nama, satuan: mock.komoditas[0].satuan }],
      ['eq', 'id', mock.komoditas[0].id],
      ['select', 'id'],
    ])
  })

  it('simpanHargaHarian menulis payload tanpa dibuat_oleh', async () => {
    const { client, panggilan } = klienPalsu([[]])
    await buatApi(client).simpanHargaHarian({
      komoditasId: 1,
      provinsiId: 2,
      pasarId: 3,
      tanggal: '2026-12-13',
      harga: 13500,
    })
    expect(panggilan).toEqual([
      ['from', 'harga_harian'],
      [
        'insert',
        {
          komoditas_id: 1,
          provinsi_id: 2,
          pasar_id: 3,
          tanggal: '2026-12-13',
          harga: 13500,
        },
      ],
    ])
  })
})
