import { komoditas as komoditasMock, provinsi as provinsiMock } from '../mocks/harga'
import { jalankanHapus, kunciNama, pesanGagalKelola, validasiKomoditas, validasiPasar } from './kelola'

const komoditas = komoditasMock.map(({ id, nama }) => ({ id, nama }))

// Mock tidak memuat pasar. Daftar kosong mengikuti mock; uji duplikat memakai
// baris tanpa nama pasar karangan.
const pasarKosong: { id: number; nama: string; provinsi_id: number }[] = []
const pasarSatuProvinsi = [{ id: 1, nama: komoditasMock[0].nama, provinsi_id: provinsiMock[0].id }]
const pasarDuaProvinsi = [
  { id: 1, nama: komoditasMock[0].nama, provinsi_id: provinsiMock[0].id },
  { id: 2, nama: komoditasMock[0].nama, provinsi_id: provinsiMock[1].id },
]

describe('validasiKomoditas', () => {
  it('menerima nama dan satuan yang belum dipakai', () => {
    expect(validasiKomoditas({ nama: ' Kedelai ', satuan: ' kg ' }, komoditas)).toEqual({
      ok: true,
      nilai: { nama: 'Kedelai', satuan: 'kg' },
    })
  })

  it('menolak nama kosong, satuan kosong, dan duplikat tanpa membedakan huruf', () => {
    expect(validasiKomoditas({ nama: '  ', satuan: '' }, komoditas)).toEqual({
      ok: false,
      galat: { nama: 'Isi nama komoditas.', satuan: 'Isi satuan, misalnya kg atau liter.' },
    })
    const duplikat = validasiKomoditas({ nama: ' beras medium ', satuan: 'kg' }, komoditas)
    expect(duplikat.ok).toBe(false)
    if (!duplikat.ok) expect(duplikat.galat.nama).toBe('Nama ini sudah dipakai. Gunakan nama lain.')
  })

  it('mengizinkan nama yang sama saat mengubah baris itu sendiri', () => {
    expect(validasiKomoditas({ nama: komoditasMock[0].nama, satuan: komoditasMock[0].satuan }, komoditas, 1).ok).toBe(
      true,
    )
  })
})

describe('validasiPasar', () => {
  it('menolak nama kosong dan provinsi kosong', () => {
    const hasil = validasiPasar({ nama: '', provinsiId: '', kota: '' }, pasarKosong)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) {
      expect(hasil.galat.nama).toBe('Isi nama pasar.')
      expect(hasil.galat.provinsiId).toBe('Pilih provinsi.')
    }
  })

  it('menolak duplikat hanya di provinsi yang sama', () => {
    const sama = validasiPasar(
      { nama: ` ${komoditasMock[0].nama.toLocaleLowerCase('id')} `, provinsiId: String(provinsiMock[0].id), kota: '' },
      pasarSatuProvinsi,
    )
    expect(sama.ok).toBe(false)
    if (!sama.ok) expect(sama.galat.nama).toBe('Nama pasar ini sudah ada di provinsi yang sama.')

    expect(
      validasiPasar(
        { nama: komoditasMock[1].nama, provinsiId: String(provinsiMock[0].id), kota: '  ' },
        pasarSatuProvinsi,
      ),
    ).toEqual({
      ok: true,
      nilai: { nama: komoditasMock[1].nama, provinsiId: provinsiMock[0].id, kota: null },
    })
  })

  it('mengizinkan nama yang sama di provinsi lain dan saat ubah', () => {
    expect(
      validasiPasar(
        { nama: komoditasMock[0].nama, provinsiId: String(provinsiMock[1].id), kota: '' },
        pasarDuaProvinsi,
        2,
      ),
    ).toEqual({
      ok: true,
      nilai: { nama: komoditasMock[0].nama, provinsiId: provinsiMock[1].id, kota: null },
    })
  })
})

describe('kunciNama', () => {
  it('mengabaikan spasi tepi dan huruf besar', () => {
    expect(kunciNama(`  ${komoditasMock[0].nama} `)).toBe(kunciNama(komoditasMock[0].nama.toLocaleLowerCase('id')))
  })
})

describe('jalankanHapus', () => {
  it('tidak memanggil hapus bila belum dikonfirmasi', async () => {
    const hapus = vi.fn(async () => undefined)
    await expect(jalankanHapus(false, hapus)).resolves.toEqual({
      ok: false,
      pesan: 'Penghapusan dibatalkan.',
    })
    expect(hapus).not.toHaveBeenCalled()
  })

  it('menghapus setelah konfirmasi', async () => {
    const hapus = vi.fn(async () => undefined)
    await expect(jalankanHapus(true, hapus)).resolves.toEqual({ ok: true })
    expect(hapus).toHaveBeenCalledOnce()
  })

  it('menjelaskan gagal hapus karena data masih dipakai atau database kosong', async () => {
    expect(pesanGagalKelola({ code: '23503' }, 'hapus')).toBe('Data ini masih dipakai harga, jadi belum bisa dihapus.')
    expect(pesanGagalKelola({ code: '23503' }, 'simpan')).toBe(
      'Perubahan ditolak karena data terkait tidak ditemukan atau masih dipakai.',
    )
    const masihDipakai = vi.fn(async () => {
      throw { code: '23503', message: 'violates foreign key constraint' }
    })
    await expect(jalankanHapus(true, masihDipakai)).resolves.toEqual({
      ok: false,
      pesan: 'Data ini masih dipakai harga, jadi belum bisa dihapus.',
    })

    const tanpaDatabase = vi.fn(async () => {
      throw { code: 'KONEKSI_KOSONG', message: 'Database belum terhubung' }
    })
    await expect(jalankanHapus(true, tanpaDatabase)).resolves.toEqual({
      ok: false,
      pesan: 'Perubahan belum tersimpan. Database belum terhubung.',
    })
  })
})
