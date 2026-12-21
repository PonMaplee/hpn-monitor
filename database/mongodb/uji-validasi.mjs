import { Double, Int32, MongoClient } from "mongodb"

const uri = process.argv[2] ?? "mongodb://127.0.0.1:27017"
const lulus = []
const gagal = []

function docDasar(ganti = {}) {
  return {
    _id: new Int32(900_000_001),
    id: new Int32(900_000_001),
    komoditas_id: new Int32(1),
    provinsi_id: new Int32(1),
    pasar_id: null,
    tanggal: "1999-01-01",
    harga: new Int32(15000),
    sumber: "data simulasi",
    dibuat_oleh: "00000000-0000-4000-8000-000000000002",
    dibuat_pada: "2026-12-21T00:00:00.000Z",
    ...ganti,
  }
}

async function harapTolak(kol, judul, dokumen, kode) {
  try {
    await kol.insertOne(dokumen)
    gagal.push(`${judul}: insert diterima`)
  } catch (galat) {
    if (galat.code === kode) lulus.push(judul)
    else gagal.push(`${judul}: kode ${galat.code}, harapan ${kode}. ${galat.message}`)
  }
}

async function harapTerima(kol, judul, dokumen) {
  try {
    await kol.insertOne(dokumen)
    lulus.push(judul)
  } catch (galat) {
    gagal.push(`${judul}: ${galat.message}`)
  }
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
await client.connect()
try {
  const kol = client.db("hpn_monitor").collection("harga_harian")
  await kol.deleteMany({ tanggal: { $in: ["1999-01-01", "1999-01-02"] } })

  await harapTolak(kol, "harga 0 ditolak", docDasar({ harga: new Int32(0) }), 121)
  await harapTolak(kol, "harga double ditolak", docDasar({ harga: new Double(15000) }), 121)
  await harapTolak(kol, "sumber selain data simulasi ditolak", docDasar({ sumber: "BPS" }), 121)
  await harapTolak(kol, "field di luar skema ditolak", docDasar({ catatan: "resmi" }), 121)
  await harapTerima(kol, "harga 1 dengan pasar_id null diterima", docDasar({ harga: new Int32(1) }))
  await harapTerima(
    kol,
    "pasar_id null pada tanggal lain diterima",
    docDasar({
      _id: new Int32(900_000_002),
      id: new Int32(900_000_002),
      tanggal: "1999-01-02",
      harga: new Int32(2),
    }),
  )
  await harapTolak(
    kol,
    "kunci unik yang sama ditolak, termasuk pasar_id null",
    docDasar({
      _id: new Int32(900_000_003),
      id: new Int32(900_000_003),
      tanggal: "1999-01-01",
      harga: new Int32(3),
    }),
    11000,
  )

  const indeks = await kol.indexes()
  const nama = new Set(indeks.map((item) => item.name))
  for (const wajib of ["harga_komoditas_tanggal", "harga_provinsi_tanggal", "harga_pasar", "harga_kunci_unik"]) {
    if (nama.has(wajib)) lulus.push(`indeks ${wajib} ada`)
    else gagal.push(`indeks ${wajib} tidak ada`)
  }
  const unik = indeks.find((item) => item.name === "harga_kunci_unik")
  if (unik?.unique && Object.keys(unik.key).join(",") === "komoditas_id,provinsi_id,pasar_id,tanggal") {
    lulus.push("unique index pada kunci harga")
  } else {
    gagal.push(`unique index tidak sesuai: ${JSON.stringify(unik)}`)
  }
} finally {
  await client.db("hpn_monitor").collection("harga_harian").deleteMany({ tanggal: { $in: ["1999-01-01", "1999-01-02"] } })
  await client.close()
}

for (const judul of lulus) console.log(`lulus  ${judul}`)
for (const judul of gagal) console.log(`gagal  ${judul}`)
if (gagal.length > 0) process.exitCode = 1
else console.log(`Validasi MongoDB lulus (${lulus.length} pemeriksaan).`)
