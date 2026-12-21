import { MongoClient, Int32 } from "mongodb"
import {
  INDEKS_HARGA,
  INDEKS_MASTER,
  skemaHarga,
  skemaKomoditas,
  skemaPasar,
  skemaProfil,
  skemaProvinsi,
  buatPasar,
  dokumenKomoditas,
  dokumenProfil,
  dokumenProvinsi,
} from "./katalog.mjs"

function arg(nama, bawaan = undefined) {
  const index = process.argv.indexOf(nama)
  if (index === -1) return bawaan
  return process.argv[index + 1]
}

function uriMongo() {
  const langsung = arg("--uri")
  if (langsung) return langsung
  return `mongodb://${arg("--host", "127.0.0.1")}:${arg("--port", "27017")}`
}

function denganAngka(doc, bidang) {
  const hasil = { ...doc }
  for (const nama of bidang) {
    if (hasil[nama] != null) hasil[nama] = new Int32(hasil[nama])
  }
  hasil._id = new Int32(doc.id)
  return hasil
}

async function pastikanKoleksi(db, nama, skema) {
  const ada = (await db.listCollections({ name: nama }).toArray()).length > 0
  const validator = { $jsonSchema: skema }
  const opsi = { validator, validationLevel: "strict", validationAction: "error" }
  if (!ada) {
    await db.createCollection(nama, opsi)
    return
  }
  await db.command({ collMod: nama, ...opsi })
}

async function pasangIndeks(db, nama, daftar) {
  const kol = db.collection(nama)
  for (const indeks of daftar) {
    await kol.createIndex(indeks.kunci, indeks.opsi)
  }
}

async function gantiIsi(db, nama, docs) {
  const kol = db.collection(nama)
  await kol.deleteMany({})
  if (docs.length > 0) await kol.insertMany(docs, { ordered: true })
}

async function main() {
  const client = new MongoClient(uriMongo(), { serverSelectionTimeoutMS: 5000 })
  try {
    await client.connect()
  } catch (galat) {
    console.error(`Tidak terhubung ke MongoDB (${uriMongo()}). Nyalakan mongod atau Compass, lalu coba lagi.`)
    console.error(galat.message)
    process.exitCode = 1
    return
  }

  try {
    const db = client.db("hpn_monitor")
    if (process.argv.includes("--reset")) {
      await db.dropDatabase()
      console.log("Database hpn_monitor direset.")
    }

    await pastikanKoleksi(db, "provinsi", skemaProvinsi)
    await pastikanKoleksi(db, "komoditas", skemaKomoditas)
    await pastikanKoleksi(db, "pasar", skemaPasar)
    await pastikanKoleksi(db, "harga_harian", skemaHarga)
    await pastikanKoleksi(db, "profil", skemaProfil)

    await pasangIndeks(db, "provinsi", INDEKS_MASTER.provinsi)
    await pasangIndeks(db, "komoditas", INDEKS_MASTER.komoditas)
    await pasangIndeks(db, "pasar", INDEKS_MASTER.pasar)
    await pasangIndeks(db, "harga_harian", INDEKS_HARGA)

    const provinsi = dokumenProvinsi().map((doc) => denganAngka(doc, ["id"]))
    const komoditas = dokumenKomoditas().map((doc) => denganAngka(doc, ["id"]))
    const pasar = buatPasar().map((doc) => denganAngka(doc, ["id", "provinsi_id"]))
    const profil = dokumenProfil().map((doc) => ({ _id: doc.user_id, ...doc }))

    await gantiIsi(db, "provinsi", provinsi)
    await gantiIsi(db, "komoditas", komoditas)
    await gantiIsi(db, "pasar", pasar)
    await gantiIsi(db, "profil", profil)

    console.log(`provinsi     : ${provinsi.length}`)
    console.log(`komoditas    : ${komoditas.length}`)
    console.log(`pasar        : ${pasar.length}`)
    console.log(`profil       : ${profil.length}`)
    console.log(`harga_harian : ${await db.collection("harga_harian").estimatedDocumentCount()} (belum diisi generator)`)
    console.log("Indeks harga : harga_komoditas_tanggal, harga_provinsi_tanggal, harga_pasar, harga_kunci_unik")
  } finally {
    await client.close()
  }
}

main().catch((galat) => {
  console.error(galat.message)
  process.exitCode = 1
})
