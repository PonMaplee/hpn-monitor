import type { HargaFilter } from './api'

export interface FilterHargaURL {
  komoditasId?: number
  provinsiId?: number
  tanggalMulai?: string
  tanggalAkhir?: string
}

const PARAMETER = {
  komoditasId: 'komoditas',
  provinsiId: 'provinsi',
  tanggalMulai: 'mulai',
  tanggalAkhir: 'sampai',
} as const

function bacaId(nilai: string | null): number | undefined {
  if (!nilai || !/^[1-9]\d*$/.test(nilai)) return undefined
  const id = Number(nilai)
  return Number.isSafeInteger(id) ? id : undefined
}

function tanggalSah(nilai: string | null): string | undefined {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return undefined
  const waktu = new Date(`${nilai}T00:00:00.000Z`)
  return waktu.toISOString().slice(0, 10) === nilai ? nilai : undefined
}

export function bacaFilterHarga(parameter: URLSearchParams): FilterHargaURL {
  return {
    komoditasId: bacaId(parameter.get(PARAMETER.komoditasId)),
    provinsiId: bacaId(parameter.get(PARAMETER.provinsiId)),
    tanggalMulai: tanggalSah(parameter.get(PARAMETER.tanggalMulai)),
    tanggalAkhir: tanggalSah(parameter.get(PARAMETER.tanggalAkhir)),
  }
}

export function rentangTanggalValid(filter: FilterHargaURL): boolean {
  return !filter.tanggalMulai || !filter.tanggalAkhir || filter.tanggalMulai <= filter.tanggalAkhir
}

export function filterUntukApi(filter: FilterHargaURL): HargaFilter {
  return {
    ...(filter.komoditasId !== undefined && { komoditasId: filter.komoditasId }),
    ...(filter.provinsiId !== undefined && { provinsiId: filter.provinsiId }),
    ...(filter.tanggalMulai && { tanggalMulai: filter.tanggalMulai }),
    ...(filter.tanggalAkhir && { tanggalAkhir: filter.tanggalAkhir }),
    pasarId: null,
  }
}

export function ubahQueryFilter(parameter: URLSearchParams, filter: FilterHargaURL): URLSearchParams {
  const hasil = new URLSearchParams(parameter)
  Object.values(PARAMETER).forEach((nama) => hasil.delete(nama))
  if (filter.komoditasId !== undefined) hasil.set(PARAMETER.komoditasId, String(filter.komoditasId))
  if (filter.provinsiId !== undefined) hasil.set(PARAMETER.provinsiId, String(filter.provinsiId))
  if (filter.tanggalMulai) hasil.set(PARAMETER.tanggalMulai, filter.tanggalMulai)
  if (filter.tanggalAkhir) hasil.set(PARAMETER.tanggalAkhir, filter.tanggalAkhir)
  return hasil
}
