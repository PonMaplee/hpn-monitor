import contohCsv from '../../public/contoh-import.csv?raw'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import { parseCsv, simpanBarisValid, validasiCsv, type KonteksImpor } from './impor-csv'

// Mock tidak memuat pasar. Nama ini sudah dipakai di supabase/tests/schema.test.ts.
const pasarUji = { id: 1, nama: 'Pasar Uji A', provinsi_id: provinsi[0].id }

const konteks: KonteksImpor = {
  komoditas,
  provinsi,
  pasar: [pasarUji],
  sekarang: new Date('2026-12-14T03:00:00.000Z'),
}

const header = 'tanggal,provinsi,komoditas,pasar,harga'
const hargaJakarta = hargaHarian.find(
  (item) => item.tanggal === '2026-12-07' && item.komoditas_id === komoditas[0].id && item.provinsi_id === provinsi[0].id,
)!.harga
const hargaBali = hargaHarian.find(
  (item) => item.tanggal === '2026-12-07' && item.komoditas_id === komoditas[4].id && item.provinsi_id === provinsi[3].id,
)!.harga

describe('parseCsv', () => {
  it('memecah koma di dalam kutip dan kutip ganda', () => {
    expect(parseCsv('a,b\n"Jakarta, Pusat","kata ""kutip"""\n')).toEqual([
      ['a', 'b'],
      ['Jakarta, Pusat', 'kata "kutip"'],
    ])
  })

  it('mengabaikan baris kosong dan BOM', () => {
    expect(parseCsv('\uFEFFtanggal,harga\n\n2026-12-01,1000\r\n')).toEqual([
      ['tanggal', 'harga'],
      ['2026-12-01', '1000'],
    ])
  })
})

describe('validasiCsv', () => {
  it('menolak file kosong dan header yang tidak lengkap', () => {
    expect(validasiCsv('   ', konteks).galatFile).toBe('File CSV kosong.')
    expect(validasiCsv('nama,harga\nBeras,1', konteks).galatFile).toMatch(/kolom tanggal, provinsi, komoditas, dan harga/)
  })

  it('menerima baris lengkap dan menandai baris yang rusak tanpa menggagalkan yang lain', () => {
    const csv = [
      header,
      `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},${pasarUji.nama},${hargaJakarta}`,
      `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,0`,
      '2099-01-01,Tidak Ada,Tidak Ada,,1000',
      `2026-02-31,${provinsi[3].nama},${komoditas[4].nama},,${hargaBali}`,
      `2026-12-07,${provinsi[3].nama.toLocaleLowerCase('id')}, ${komoditas[4].nama} ,,${hargaBali}`,
    ].join('\n')

    const hasil = validasiCsv(csv, konteks)
    expect(hasil.galatFile).toBeUndefined()
    expect(hasil.baris.map((item) => item.ok)).toEqual([true, false, false, false, true])
    expect(hasil.baris[0].nilai).toEqual({
      komoditasId: komoditas[0].id,
      provinsiId: provinsi[0].id,
      pasarId: pasarUji.id,
      tanggal: '2026-12-07',
      harga: hargaJakarta,
    })
    expect(hasil.baris[1].alasan).toContain('Harga harus lebih dari 0.')
    expect(hasil.baris[2].alasan).toEqual(
      expect.arrayContaining([
        'Provinsi tidak dikenal.',
        'Komoditas tidak dikenal.',
        'Tanggal tidak boleh lewat dari hari ini (waktu WIT).',
      ]),
    )
    expect(hasil.baris[3].alasan).toContain('Tanggal tidak valid. Pakai format YYYY-MM-DD.')
    expect(hasil.baris[4].nilai).toMatchObject({
      provinsiId: provinsi[3].id,
      komoditasId: komoditas[4].id,
      pasarId: null,
      harga: hargaBali,
    })
  })

  it('menolak pasar yang tidak berada di provinsi baris itu', () => {
    const csv = `${header}\n2026-12-07,${provinsi[3].nama},${komoditas[4].nama},${pasarUji.nama},${hargaBali}`
    const hasil = validasiCsv(csv, konteks)
    expect(hasil.baris[0].ok).toBe(false)
    expect(hasil.baris[0].alasan).toContain('Pasar tidak ada di provinsi itu.')
  })

  it('menandai baris yang mengulang kunci yang sama di file', () => {
    const csv = [
      header,
      `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,${hargaJakarta}`,
      `2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,${hargaJakarta}`,
    ].join('\n')
    const hasil = validasiCsv(csv, konteks)
    expect(hasil.baris.map((item) => item.ok)).toEqual([true, false])
    expect(hasil.baris[1].alasan[0]).toMatch(/mengulang/)
  })

  it('contoh di public/ bisa divalidasi dengan data mock', () => {
    const hasil = validasiCsv(contohCsv, { ...konteks, pasar: [] })
    expect(hasil.galatFile).toBeUndefined()
    expect(hasil.baris.every((item) => item.ok)).toBe(true)
    expect(hasil.baris).toHaveLength(2)
    expect(hasil.baris[0].nilai?.harga).toBe(hargaJakarta)
    expect(hasil.baris[1].nilai?.harga).toBe(hargaBali)
  })
})

describe('simpanBarisValid', () => {
  it('hanya menyimpan baris valid dan melaporkan gagal simpan', async () => {
    const csv = `${header}\n2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,${hargaJakarta}\n2026-12-07,${provinsi[0].nama},${komoditas[0].nama},,0`
    const { baris } = validasiCsv(csv, konteks)
    const simpan = vi.fn(async () => {
      throw { code: 'KONEKSI_KOSONG', message: 'Database belum terhubung' }
    })
    const hasil = await simpanBarisValid(baris, simpan)
    expect(simpan).toHaveBeenCalledOnce()
    expect(simpan).toHaveBeenCalledWith(baris[0].nilai)
    expect(hasil).toEqual({
      tersimpan: 0,
      gagal: [{ nomor: 2, pesan: 'Harga belum tersimpan. Database belum terhubung.' }],
    })
  })
})
