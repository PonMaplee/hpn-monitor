export interface BarisEksporHarga {
  tanggal: string
  provinsi: string
  komoditas: string
  harga: number
}

function kutipCsv(nilai: string): string {
  return /[,"\r\n]/.test(nilai) ? `"${nilai.replaceAll('"', '""')}"` : nilai
}

function tulisNama(nilai: string): string {
  const teks = /^[^\S\t\r\n]*[=+@\t\r\n-]/.test(nilai.normalize('NFKC')) ? `'${nilai}` : nilai
  return kutipCsv(teks)
}

export function buatCsvHarga(baris: readonly BarisEksporHarga[]): string {
  const data = baris.map(({ tanggal, provinsi, komoditas, harga }) =>
    [kutipCsv(tanggal), tulisNama(provinsi), tulisNama(komoditas), harga].join(','),
  )
  return ['tanggal,provinsi,komoditas,harga', ...data].join('\r\n')
}
