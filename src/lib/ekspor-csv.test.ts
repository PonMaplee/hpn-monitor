import { describe, expect, it } from 'vitest'
import { hargaHarian, komoditas, provinsi } from '../mocks/harga'
import { buatCsvHarga, type BarisEksporHarga } from './ekspor-csv'

const header = 'tanggal,provinsi,komoditas,harga'
const [catatanPertama, catatanKedua] = hargaHarian
const baris: BarisEksporHarga = {
  tanggal: catatanPertama.tanggal,
  provinsi: provinsi[0].nama,
  komoditas: komoditas[0].nama,
  harga: catatanPertama.harga,
}

describe('buatCsvHarga', () => {
  it('mengembalikan header saja untuk data kosong', () => {
    expect(buatCsvHarga([])).toBe(header)
  })

  it('mempertahankan urutan baris dan menulis harga mentah dengan pemisah CRLF', () => {
    const barisKedua = { ...baris, provinsi: provinsi[1].nama, harga: catatanKedua.harga }

    expect(buatCsvHarga([barisKedua, baris])).toBe(
      `${header}\r\n${barisKedua.tanggal},${barisKedua.provinsi},${baris.komoditas},${catatanKedua.harga}` +
      `\r\n${baris.tanggal},${baris.provinsi},${baris.komoditas},${catatanPertama.harga}`,
    )
  })

  it('mengutip koma, kutip ganda, CR, dan LF serta mempertahankan Unicode', () => {
    const data = { ...baris, provinsi: 'Wilayah, "É"\rUtara', komoditas: 'Beras\nMerah' }

    expect(buatCsvHarga([data])).toBe(
      `${header}\r\n${baris.tanggal},"Wilayah, ""É""\rUtara","Beras\nMerah",${baris.harga}`,
    )
  })

  it.each([
    ['=', "'="],
    [' +', "' +"],
    ['  -', "'  -"],
    [' @', "' @"],
    ['＝', "'＝"],
    ['　＠', "'　＠"],
    ['\t', "'\t"],
    ['\r', `"'\r"`],
    ['\n', `"'\n"`],
    ['  =,', `"'  =,"`],
    ['Nama - contoh', 'Nama - contoh'],
  ])('menulis nama %j sebagai %j', (nama, hasil) => {
    expect(buatCsvHarga([{ ...baris, provinsi: nama, komoditas: nama }])).toBe(
      `${header}\r\n${baris.tanggal},${hasil},${hasil},${baris.harga}`,
    )
  })
})
