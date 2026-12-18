const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai)
}

export function formatPersen(nilai: number): string {
  const teks = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.abs(nilai))
  return `${teks}%`
}

export function formatTanggal(iso: string): string {
  const [tahun, bulanKe, hari] = iso.split('-').map(Number)
  return `${hari} ${bulan[bulanKe - 1]} ${tahun}`
}
