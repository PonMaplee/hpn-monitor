import type { ServerResponse } from 'node:http'
import { MongoClient, type Document } from 'mongodb'
import type { Plugin } from 'vite'

const URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017'
const DB = 'hpn_monitor'
const JENDELA_HARI = 30
const MAKS_HARI = 90

type BarisId = { id: number }

type Katalog = {
  komoditas: { id: number; nama: string; satuan: string }[]
  provinsi: { id: number; kode: string; nama: string }[]
  tanggalAkhir: string
}

let katalog: Katalog | null = null
let klien: MongoClient | null = null

function geserHari(iso: string, hari: number) {
  const waktu = new Date(`${iso}T00:00:00.000Z`)
  waktu.setUTCDate(waktu.getUTCDate() + hari)
  return waktu.toISOString().slice(0, 10)
}

function angka(nilai: unknown) {
  const hasil = Number(nilai)
  return Number.isInteger(hasil) ? hasil : null
}

async function db() {
  if (!klien) klien = new MongoClient(URI, { serverSelectionTimeoutMS: 4000 })
  await klien.connect()
  return klien.db(DB)
}

async function muatKatalog(): Promise<Katalog> {
  if (katalog) return katalog
  const basis = await db()
  const [komoditasMentah, provinsiMentah, terakhir] = await Promise.all([
    basis.collection('komoditas').find({}, { projection: { _id: 0, id: 1, nama: 1, satuan: 1 } }).toArray(),
    basis.collection('provinsi').find({}, { projection: { _id: 0, id: 1, kode: 1, nama: 1 } }).toArray(),
    basis.collection('harga_harian').find({ pasar_id: null }, { projection: { tanggal: 1, _id: 0 } }).sort({ tanggal: -1 }).limit(1).next(),
  ])
  const komoditas = komoditasMentah
    .map((doc) => ({ id: Number(doc.id), nama: String(doc.nama), satuan: String(doc.satuan) }))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
  const provinsi = provinsiMentah
    .map((doc) => ({ id: Number(doc.id), kode: String(doc.kode), nama: String(doc.nama) }))
    .sort((a, b) => a.kode.localeCompare(b.kode))
  katalog = {
    komoditas,
    provinsi,
    tanggalAkhir: String(terakhir?.tanggal ?? ''),
  }
  return katalog
}

function bacaQuery(url: URL) {
  const id = (nama: string) => {
    const nilai = url.searchParams.get(nama)
    if (!nilai || nilai === 'null') return undefined
    const hasil = Number(nilai)
    return Number.isInteger(hasil) ? hasil : undefined
  }
  return {
    komoditasId: id('komoditasId'),
    provinsiId: id('provinsiId'),
    pasarId: url.searchParams.get('pasarId'),
    tanggalMulai: url.searchParams.get('tanggalMulai') ?? undefined,
    tanggalAkhir: url.searchParams.get('tanggalAkhir') ?? undefined,
  }
}

function batasTanggal(mintaMulai: string | undefined, mintaAkhir: string | undefined, akhirData: string) {
  const akhir = mintaAkhir && mintaAkhir < akhirData ? mintaAkhir : akhirData
  const mulaiMentah = mintaMulai ?? geserHari(akhir, -(JENDELA_HARI - 1))
  const lantai = geserHari(akhir, -(MAKS_HARI - 1))
  return { tanggalMulai: mulaiMentah < lantai ? lantai : mulaiMentah, tanggalAkhir: akhir }
}

function adaId(daftar: BarisId[], id: number | undefined) {
  return id === undefined || daftar.some((item) => item.id === id)
}

async function harga(url: URL) {
  const data = await muatKatalog()
  if (!data.tanggalAkhir) return []
  const minta = bacaQuery(url)
  if (!adaId(data.komoditas, minta.komoditasId) || !adaId(data.provinsi, minta.provinsiId)) return []
  const { tanggalMulai, tanggalAkhir } = batasTanggal(minta.tanggalMulai, minta.tanggalAkhir, data.tanggalAkhir)
  const saring: Document = { tanggal: { $gte: tanggalMulai, $lte: tanggalAkhir } }
  if (minta.komoditasId !== undefined) saring.komoditas_id = minta.komoditasId
  if (minta.provinsiId !== undefined) saring.provinsi_id = minta.provinsiId
  if (minta.pasarId === 'null') saring.pasar_id = null
  else if (minta.pasarId) {
    const pasarId = angka(minta.pasarId)
    if (pasarId === null) return []
    saring.pasar_id = pasarId
  }
  const kol = (await db()).collection('harga_harian')
  const baris = await kol
    .find(saring)
    .project({ _id: 0, id: 1, komoditas_id: 1, provinsi_id: 1, pasar_id: 1, tanggal: 1, harga: 1 })
    .toArray()
  return baris
    .map((doc) => ({
      id: Number(doc.id),
      komoditas_id: Number(doc.komoditas_id),
      provinsi_id: Number(doc.provinsi_id),
      pasar_id: doc.pasar_id == null ? null : Number(doc.pasar_id),
      tanggal: String(doc.tanggal),
      harga: Number(doc.harga),
    }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.id - b.id)
}

function kirim(res: ServerResponse, status: number, isi: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(isi))
}

export function mongoDev(): Plugin {
  return {
    name: 'mongo-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        if (!url.pathname.startsWith('/api/mongo')) return next()
        try {
          const data = await muatKatalog()
          if (url.pathname === '/api/mongo/komoditas') return kirim(res, 200, data.komoditas)
          if (url.pathname === '/api/mongo/provinsi') return kirim(res, 200, data.provinsi)
          if (url.pathname === '/api/mongo/harga') return kirim(res, 200, await harga(url))
          return kirim(res, 404, { pesan: 'Jalur MongoDB tidak dikenal' })
        } catch (galat) {
          const pesan = galat instanceof Error ? galat.message : 'MongoDB tidak terjangkau'
          return kirim(res, 503, { pesan })
        }
      })
    },
  }
}
