import type { ServerResponse } from 'node:http'
import { MongoClient, type Document } from 'mongodb'
import type { Plugin } from 'vite'

const URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017'
const DB = 'hpn_monitor'
const JENDELA_HARI = 30
const MAKS_HARI = 90

const KODE: Record<string, string> = {
  Aceh: '11',
  'Sumatera Utara': '12',
  'Sumatera Barat': '13',
  Riau: '14',
  Jambi: '15',
  'Sumatera Selatan': '16',
  Bengkulu: '17',
  Lampung: '18',
  'Kepulauan Bangka Belitung': '19',
  'Kepulauan Riau': '21',
  'DKI Jakarta': '31',
  'Jawa Barat': '32',
  'Jawa Tengah': '33',
  'DI Yogyakarta': '34',
  'Jawa Timur': '35',
  Banten: '36',
  Bali: '51',
  'Nusa Tenggara Barat': '52',
  'Nusa Tenggara Timur': '53',
  'Kalimantan Barat': '61',
  'Kalimantan Tengah': '62',
  'Kalimantan Selatan': '63',
  'Kalimantan Timur': '64',
  'Kalimantan Utara': '65',
  'Sulawesi Utara': '71',
  'Sulawesi Tengah': '72',
  'Sulawesi Selatan': '73',
  'Sulawesi Tenggara': '74',
  Gorontalo: '75',
  'Sulawesi Barat': '76',
  Maluku: '81',
  'Maluku Utara': '82',
  'Papua Barat': '91',
  'Papua Barat Daya': '92',
  Papua: '94',
  'Papua Selatan': '95',
  'Papua Tengah': '96',
  'Papua Pegunungan': '97',
}

type Komoditas = { id: number; nama: string; satuan: string }
type Provinsi = { id: number; kode: string; nama: string }
type Bentuk = 'nama' | 'id'

type Katalog = {
  bentuk: Bentuk
  komoditas: Komoditas[]
  provinsi: Provinsi[]
  komoditasNama: Map<number, string>
  provinsiNama: Map<number, string>
  tanggalAkhir: string
}

let katalog: Katalog | null = null
let klien: MongoClient | null = null

function geserHari(iso: string, hari: number) {
  const waktu = new Date(`${iso}T00:00:00.000Z`)
  waktu.setUTCDate(waktu.getUTCDate() + hari)
  return waktu.toISOString().slice(0, 10)
}

function satuan(nama: string) {
  return nama.startsWith('Minyak Goreng') ? 'liter' : 'kg'
}

async function basis() {
  if (!klien) klien = new MongoClient(URI, { serverSelectionTimeoutMS: 4000 })
  await klien.connect()
  return klien.db(DB)
}

async function muatKatalog(): Promise<Katalog> {
  if (katalog) return katalog
  const db = await basis()
  const kol = db.collection('harga_harian')
  const contoh = await kol.findOne({}, { projection: { komoditas: 1, komoditas_id: 1 } })
  const bentuk: Bentuk = contoh && typeof contoh.komoditas === 'string' ? 'nama' : 'id'
  if (bentuk === 'nama') {
    const [namaKomoditas, namaProvinsi, terakhir] = await Promise.all([
      kol.distinct('komoditas'),
      kol.distinct('provinsi'),
      kol.find({}, { projection: { tanggal: 1, _id: 0 } }).sort({ tanggal: -1 }).limit(1).next(),
    ])
    const komoditas = (namaKomoditas as string[]).sort((a, b) => a.localeCompare(b, 'id')).map((nama, i) => ({
      id: i + 1,
      nama,
      satuan: satuan(nama),
    }))
    const provinsi = (namaProvinsi as string[])
      .sort((a, b) => (KODE[a] ?? '99').localeCompare(KODE[b] ?? '99'))
      .map((nama, i) => ({ id: i + 1, kode: KODE[nama] ?? '', nama }))
    katalog = {
      bentuk,
      komoditas,
      provinsi,
      komoditasNama: new Map(komoditas.map((item) => [item.id, item.nama])),
      provinsiNama: new Map(provinsi.map((item) => [item.id, item.nama])),
      tanggalAkhir: String(terakhir?.tanggal ?? ''),
    }
    return katalog
  }

  const [komoditasMentah, provinsiMentah, terakhir] = await Promise.all([
    db.collection('komoditas').find({}, { projection: { _id: 0, id: 1, nama: 1, satuan: 1 } }).toArray(),
    db.collection('provinsi').find({}, { projection: { _id: 0, id: 1, kode: 1, nama: 1 } }).toArray(),
    kol.find({ pasar_id: null }, { projection: { tanggal: 1, _id: 0 } }).sort({ tanggal: -1 }).limit(1).next(),
  ])
  const komoditas = komoditasMentah
    .map((doc) => ({ id: Number(doc.id), nama: String(doc.nama), satuan: String(doc.satuan) }))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
  const provinsi = provinsiMentah
    .map((doc) => ({ id: Number(doc.id), kode: String(doc.kode), nama: String(doc.nama) }))
    .sort((a, b) => a.kode.localeCompare(b.kode))
  katalog = {
    bentuk,
    komoditas,
    provinsi,
    komoditasNama: new Map(komoditas.map((item) => [item.id, item.nama])),
    provinsiNama: new Map(provinsi.map((item) => [item.id, item.nama])),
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

async function harga(url: URL) {
  const data = await muatKatalog()
  if (!data.tanggalAkhir) return []
  const minta = bacaQuery(url)
  if (minta.pasarId && minta.pasarId !== 'null') return []
  const { tanggalMulai, tanggalAkhir } = batasTanggal(minta.tanggalMulai, minta.tanggalAkhir, data.tanggalAkhir)
  const saring: Document = { tanggal: { $gte: tanggalMulai, $lte: tanggalAkhir } }
  if (data.bentuk === 'nama') {
    const namaKomoditas = minta.komoditasId ? data.komoditasNama.get(minta.komoditasId) : undefined
    const namaProvinsi = minta.provinsiId ? data.provinsiNama.get(minta.provinsiId) : undefined
    if (minta.komoditasId && !namaKomoditas) return []
    if (minta.provinsiId && !namaProvinsi) return []
    if (namaKomoditas) saring.komoditas = namaKomoditas
    if (namaProvinsi) saring.provinsi = namaProvinsi
  } else {
    if (minta.komoditasId && !data.komoditasNama.has(minta.komoditasId)) return []
    if (minta.provinsiId && !data.provinsiNama.has(minta.provinsiId)) return []
    saring.pasar_id = null
    if (minta.komoditasId !== undefined) saring.komoditas_id = minta.komoditasId
    if (minta.provinsiId !== undefined) saring.provinsi_id = minta.provinsiId
  }
  const kol = (await basis()).collection('harga_harian')
  const baris = await kol.find(saring).project({ tanggal: 1, komoditas: 1, provinsi: 1, komoditas_id: 1, provinsi_id: 1, harga: 1 }).toArray()
  const idKomoditas = new Map([...data.komoditasNama].map(([id, nama]) => [nama, id]))
  const idProvinsi = new Map([...data.provinsiNama].map(([id, nama]) => [nama, id]))
  return baris
    .map((doc) => ({
      komoditas_id: data.bentuk === 'nama' ? idKomoditas.get(String(doc.komoditas)) ?? 0 : Number(doc.komoditas_id),
      provinsi_id: data.bentuk === 'nama' ? idProvinsi.get(String(doc.provinsi)) ?? 0 : Number(doc.provinsi_id),
      pasar_id: null as number | null,
      tanggal: String(doc.tanggal),
      harga: Number(doc.harga),
    }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.komoditas_id - b.komoditas_id || a.provinsi_id - b.provinsi_id)
    .map((item, i) => ({ id: i + 1, ...item }))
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
