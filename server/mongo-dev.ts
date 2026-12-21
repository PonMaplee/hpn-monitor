import { MongoClient, type Document } from 'mongodb'
import type { Plugin } from 'vite'

const URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017'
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
  Papua: '94',
}

type Katalog = {
  komoditas: { id: number; nama: string; satuan: string }[]
  provinsi: { id: number; kode: string; nama: string }[]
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

async function muatKatalog(dbNama = 'hpn_monitor'): Promise<Katalog> {
  if (katalog) return katalog
  if (!klien) klien = new MongoClient(URI)
  await klien.connect()
  const kol = klien.db(dbNama).collection('harga_harian')
  await kol.createIndex({ tanggal: 1 }, { name: 'harga_tanggal' })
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
  const provinsi = (namaProvinsi as string[]).sort((a, b) => (KODE[a] ?? a).localeCompare(KODE[b] ?? b)).map((nama, i) => ({
    id: i + 1,
    kode: KODE[nama] ?? String(i + 1).padStart(2, '0'),
    nama,
  }))
  katalog = {
    komoditas,
    provinsi,
    komoditasNama: new Map(komoditas.map((item) => [item.id, item.nama])),
    provinsiNama: new Map(provinsi.map((item) => [item.id, item.nama])),
    tanggalAkhir: String(terakhir?.tanggal ?? ''),
  }
  return katalog
}

function bacaQuery(url: URL) {
  const angka = (nama: string) => {
    const nilai = url.searchParams.get(nama)
    if (!nilai || nilai === 'null') return undefined
    const id = Number(nilai)
    return Number.isInteger(id) ? id : undefined
  }
  return {
    komoditasId: angka('komoditasId'),
    provinsiId: angka('provinsiId'),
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
  const minta = bacaQuery(url)
  if (minta.pasarId && minta.pasarId !== 'null') return []
  const { tanggalMulai, tanggalAkhir } = batasTanggal(minta.tanggalMulai, minta.tanggalAkhir, data.tanggalAkhir)
  const saring: Document = { tanggal: { $gte: tanggalMulai, $lte: tanggalAkhir } }
  const namaKomoditas = minta.komoditasId ? data.komoditasNama.get(minta.komoditasId) : undefined
  const namaProvinsi = minta.provinsiId ? data.provinsiNama.get(minta.provinsiId) : undefined
  if (minta.komoditasId && !namaKomoditas) return []
  if (minta.provinsiId && !namaProvinsi) return []
  if (namaKomoditas) saring.komoditas = namaKomoditas
  if (namaProvinsi) saring.provinsi = namaProvinsi
  const idKomoditas = new Map(data.komoditas.map((item) => [item.nama, item.id]))
  const idProvinsi = new Map(data.provinsi.map((item) => [item.nama, item.id]))
  const kol = klien!.db('hpn_monitor').collection('harga_harian')
  const baris = await kol.find(saring).project({ tanggal: 1, komoditas: 1, provinsi: 1, harga: 1 }).toArray()
  return baris.map((doc) => ({
    id: Number(doc._id),
    komoditas_id: idKomoditas.get(String(doc.komoditas)) ?? 0,
    provinsi_id: idProvinsi.get(String(doc.provinsi)) ?? 0,
    pasar_id: null,
    tanggal: doc.tanggal,
    harga: doc.harga,
  })).sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)) || a.id - b.id)
}

function kirim(res: import('http').ServerResponse, status: number, isi: unknown) {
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
