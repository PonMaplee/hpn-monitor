export interface Komoditas {
  id: number
  nama: string
  satuan: string
}

export interface Provinsi {
  id: number
  nama: string
}

export interface HargaHarian {
  id: number
  komoditas_id: number
  provinsi_id: number
  tanggal: string
  harga: number
}
