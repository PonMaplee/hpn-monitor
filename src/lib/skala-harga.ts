const paletHarga = ['#FBF1D9', '#F3D38E', '#E0A43C', '#C26A1F', '#8E3A12']

export interface KelasHarga {
  minimum: number
  maksimum: number
  warna: string
}

export const warnaTanpaHarga = 'var(--color-garis)'

export function warnaGarisHarga(warna: string): string {
  return warna === paletHarga[4] ? 'var(--color-permukaan)' : 'var(--color-tinta)'
}

export function buatSkalaHarga(terendah: number, tertinggi: number): KelasHarga[] {
  if (terendah === tertinggi) {
    return [{ minimum: terendah, maksimum: tertinggi, warna: paletHarga[2] }]
  }

  const rentang = tertinggi - terendah + 1
  const jumlah = Math.min(paletHarga.length, rentang)
  return Array.from({ length: jumlah }, (_, indeks) => ({
    minimum: terendah + Math.ceil(indeks * rentang / jumlah),
    maksimum: terendah + Math.ceil((indeks + 1) * rentang / jumlah) - 1,
    warna: paletHarga[Math.round(indeks * (paletHarga.length - 1) / (jumlah - 1))],
  }))
}

export function warnaHarga(harga: number | undefined, skala: readonly KelasHarga[]): string {
  if (harga === undefined) return warnaTanpaHarga
  return skala.find(({ minimum, maksimum }) => harga >= minimum && harga <= maksimum)?.warna ?? warnaTanpaHarga
}
