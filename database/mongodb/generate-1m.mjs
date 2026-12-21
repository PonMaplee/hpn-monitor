import { createWriteStream, mkdirSync, realpathSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import {
  JUMLAH_DOKUMEN,
  TANGGAL_AKHIR,
  iterasiHarga,
  keNdjson,
  periksa,
  teksSampelNdjson,
} from "./katalog.mjs"

function arg(nama, bawaan = undefined) {
  const index = process.argv.indexOf(nama)
  if (index === -1) return bawaan
  return process.argv[index + 1]
}

function uriMongo() {
  const langsung = arg("--uri")
  if (langsung) return langsung
  const host = arg("--host", "127.0.0.1")
  const port = arg("--port", "27017")
  return `mongodb://${host}:${port}`
}

function bantuan() {
  console.log(`Generator 1.000.000 dokumen harga_harian (data simulasi).

  node generate-1m.mjs --check
  node generate-1m.mjs --sampel sampel/harga-harian.ndjson
  node generate-1m.mjs --ndjson -
  node generate-1m.mjs --ndjson out/harga-harian.ndjson
  node generate-1m.mjs --insert
  node generate-1m.mjs --insert --uri mongodb://127.0.0.1:27017`)
}

function tulisSelesai(stream) {
  return new Promise((selesai, gagal) => {
    stream.end(() => selesai())
    stream.on("error", gagal)
  })
}

async function tulisNdjson(tujuan) {
  const keStdout = tujuan === "-"
  const stream = keStdout ? process.stdout : createWriteStream(tujuan)
  if (!keStdout) mkdirSync(dirname(tujuan), { recursive: true })
  let jumlah = 0
  for (const doc of iterasiHarga()) {
    const siap = stream.write(`${keNdjson(doc)}\n`)
    jumlah += 1
    if (!siap) await new Promise((lanjut) => stream.once("drain", lanjut))
    if (jumlah % 100_000 === 0) process.stderr.write(`tertulis ${jumlah}\n`)
  }
  if (!keStdout) await tulisSelesai(stream)
  process.stderr.write(`NDJSON selesai: ${jumlah} baris\n`)
  if (jumlah !== JUMLAH_DOKUMEN) process.exitCode = 1
}

async function sisipkan() {
  const { Int32, MongoClient } = await import("mongodb")
  const client = new MongoClient(uriMongo(), { serverSelectionTimeoutMS: 5000 })
  await client.connect()
  try {
    const kol = client.db("hpn_monitor").collection("harga_harian")
    const sudah = await kol.estimatedDocumentCount()
    if (sudah > 0) {
      throw new Error(
        `harga_harian sudah berisi sekitar ${sudah} dokumen. Jalankan dulu: node setup.js --reset`,
      )
    }
    const keBson = (doc) => ({
      _id: new Int32(doc.id),
      id: new Int32(doc.id),
      komoditas_id: new Int32(doc.komoditas_id),
      provinsi_id: new Int32(doc.provinsi_id),
      pasar_id: doc.pasar_id === null ? null : new Int32(doc.pasar_id),
      tanggal: doc.tanggal,
      harga: new Int32(doc.harga),
      sumber: doc.sumber,
      dibuat_oleh: doc.dibuat_oleh,
      dibuat_pada: doc.dibuat_pada,
    })
    let batch = []
    let jumlah = 0
    const kirim = async () => {
      if (batch.length === 0) return
      try {
        await kol.insertMany(batch, { ordered: true })
      } catch (galat) {
        throw new Error(`Gagal menyisipkan batch pada urutan ${jumlah - batch.length + 1}: ${galat.message}`)
      }
      batch = []
    }
    for (const doc of iterasiHarga()) {
      batch.push(keBson(doc))
      jumlah += 1
      if (batch.length === 10_000) {
        await kirim()
        if (jumlah % 100_000 === 0) process.stderr.write(`tersisip ${jumlah}\n`)
      }
    }
    await kirim()
    const akhir = await kol.countDocuments()
    process.stderr.write(`insertMany selesai: ${akhir} dokumen di harga_harian\n`)
    if (akhir !== JUMLAH_DOKUMEN) process.exitCode = 1
  } finally {
    await client.close()
  }
}

function cetakPeriksa() {
  const hasil = periksa()
  const angka = (n) => (n === null ? "tidak ada" : `${n.toFixed(1).replace(".", ",")}%`)
  console.log(`Dokumen       : ${hasil.jumlah}`)
  console.log(`Seri unik     : ${hasil.seri}`)
  console.log(`Hari          : ${hasil.hari} (${hasil.hari === 1000 ? "2024-03-20" : "?"} s.d. ${TANGGAL_AKHIR})`)
  console.log(`Lonjakan      : ${hasil.lonjakan} seri tingkat provinsi pada ${TANGGAL_AKHIR}`)
  console.log(`Lonjakan palsu: ${hasil.palsu}`)
  console.log(`Nasional 7 hari, cabai rawit   : ${angka(hasil.nasional.rawit)}`)
  console.log(`Nasional 7 hari, bawang merah  : ${angka(hasil.nasional.bawang)}`)
  console.log(`Nasional 7 hari, cabai keriting: ${angka(hasil.nasional.keriting)}`)
  console.log(`Nasional 7 hari, minyak curah  : ${angka(hasil.nasional.minyak)}`)
  console.log(`Nasional 7 hari, beras medium  : ${angka(hasil.nasional.berasMedium)}`)
  console.log(`Waktu periksa : ${hasil.detik.toFixed(1).replace(".", ",")} detik`)
  if (!hasil.ok) {
    console.log("Hasil         : gagal")
    for (const pesan of hasil.galat) console.log(`- ${pesan}`)
    process.exitCode = 1
    return
  }
  console.log("Hasil         : lulus")
}

async function main() {
  const argv = process.argv
  if (argv.includes("--help") || argv.length <= 2) {
    bantuan()
    return
  }
  if (argv.includes("--check")) {
    cetakPeriksa()
    return
  }
  if (argv.includes("--sampel")) {
    const tujuan = resolve(arg("--sampel"))
    mkdirSync(dirname(tujuan), { recursive: true })
    writeFileSync(tujuan, teksSampelNdjson())
    console.error(`Sampel ditulis ke ${tujuan}`)
    return
  }
  if (argv.includes("--ndjson")) {
    const tujuan = arg("--ndjson")
    if (!tujuan) throw new Error("Sertakan jalur file atau - untuk stdout")
    await tulisNdjson(tujuan === "-" ? "-" : resolve(tujuan))
    return
  }
  if (argv.includes("--insert")) {
    await sisipkan()
    return
  }
  bantuan()
  process.exitCode = 1
}

function sedangLangsung() {
  if (!process.argv[1]) return false
  return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
}

if (sedangLangsung()) {
  main().catch((galat) => {
    console.error(galat.message)
    process.exitCode = 1
  })
}
