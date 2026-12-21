// Dataset simulasi HPN Monitor untuk demo Big Data.
// Nama provinsi, kode BPS, dan 13 komoditas mengikuti supabase/seed.sql
// (urutan insert = id identity di Postgres). Bukan data resmi BPS/Bapanas.

export const SUMBER = "data simulasi"
export const DIBUAT_PADA = "2026-12-21T00:00:00.000Z"
export const ADMIN_ID = "00000000-0000-4000-8000-000000000001"
export const PETUGAS_ID = "00000000-0000-4000-8000-000000000002"

export const TANGGAL_AKHIR = "2026-12-14"
export const JUMLAH_HARI = 1000
export const HARI_TERAKHIR = JUMLAH_HARI - 1
export const JARAK_LONJAKAN = 7
export const JUMLAH_DOKUMEN = 1_000_000

// 38 x 13 = 494 tidak membagi 1.000.000, begitu juga 13 dan 38 sendiri.
// Karena itu seri pasar tidak seragam: 494 seri tingkat provinsi + 506 seri pasar = 1.000 seri.
// 12 provinsi pertama (id seed 1-12) mendapat 14 seri pasar, 26 sisanya 13.
// 1.000 seri x 1.000 hari = 1.000.000 dokumen.
export const PROVINSI_SERI_LEBIH = 12
export const SERI_PASAR_DASAR = 13
export const SERI_PASAR_LEBIH = 14

export const ID_BAWANG_MERAH = 4
export const ID_CABAI_KERITING = 6
export const ID_CABAI_RAWIT = 7
export const ID_MINYAK_CURAH = 12
export const ID_BERAS_MEDIUM = 2

export const FAKTOR_RAWIT = 1.18
export const FAKTOR_BAWANG = 1.16
export const FAKTOR_KERITING = 1.25
export const FAKTOR_MINYAK_PAPUA = 1.15

const BATAS_HARGA = 2_147_483_647
const HARI_MS = 86_400_000

export const PROVINSI = [
  { id: 1, kode: "11", nama: "Aceh", ibukota: "Banda Aceh" },
  { id: 2, kode: "12", nama: "Sumatera Utara", ibukota: "Medan" },
  { id: 3, kode: "13", nama: "Sumatera Barat", ibukota: "Padang" },
  { id: 4, kode: "14", nama: "Riau", ibukota: "Pekanbaru" },
  { id: 5, kode: "15", nama: "Jambi", ibukota: "Jambi" },
  { id: 6, kode: "16", nama: "Sumatera Selatan", ibukota: "Palembang" },
  { id: 7, kode: "17", nama: "Bengkulu", ibukota: "Bengkulu" },
  { id: 8, kode: "18", nama: "Lampung", ibukota: "Bandar Lampung" },
  { id: 9, kode: "19", nama: "Kepulauan Bangka Belitung", ibukota: "Pangkalpinang" },
  { id: 10, kode: "21", nama: "Kepulauan Riau", ibukota: "Tanjungpinang" },
  { id: 11, kode: "31", nama: "DKI Jakarta", ibukota: "Jakarta" },
  { id: 12, kode: "32", nama: "Jawa Barat", ibukota: "Bandung" },
  { id: 13, kode: "33", nama: "Jawa Tengah", ibukota: "Semarang" },
  { id: 14, kode: "34", nama: "DI Yogyakarta", ibukota: "Yogyakarta" },
  { id: 15, kode: "35", nama: "Jawa Timur", ibukota: "Surabaya" },
  { id: 16, kode: "36", nama: "Banten", ibukota: "Serang" },
  { id: 17, kode: "51", nama: "Bali", ibukota: "Denpasar" },
  { id: 18, kode: "52", nama: "Nusa Tenggara Barat", ibukota: "Mataram" },
  { id: 19, kode: "53", nama: "Nusa Tenggara Timur", ibukota: "Kupang" },
  { id: 20, kode: "61", nama: "Kalimantan Barat", ibukota: "Pontianak" },
  { id: 21, kode: "62", nama: "Kalimantan Tengah", ibukota: "Palangka Raya" },
  { id: 22, kode: "63", nama: "Kalimantan Selatan", ibukota: "Banjarbaru" },
  { id: 23, kode: "64", nama: "Kalimantan Timur", ibukota: "Samarinda" },
  { id: 24, kode: "65", nama: "Kalimantan Utara", ibukota: "Tanjung Selor" },
  { id: 25, kode: "71", nama: "Sulawesi Utara", ibukota: "Manado" },
  { id: 26, kode: "72", nama: "Sulawesi Tengah", ibukota: "Palu" },
  { id: 27, kode: "73", nama: "Sulawesi Selatan", ibukota: "Makassar" },
  { id: 28, kode: "74", nama: "Sulawesi Tenggara", ibukota: "Kendari" },
  { id: 29, kode: "75", nama: "Gorontalo", ibukota: "Gorontalo" },
  { id: 30, kode: "76", nama: "Sulawesi Barat", ibukota: "Mamuju" },
  { id: 31, kode: "81", nama: "Maluku", ibukota: "Ambon" },
  { id: 32, kode: "82", nama: "Maluku Utara", ibukota: "Sofifi" },
  { id: 33, kode: "91", nama: "Papua Barat", ibukota: "Manokwari" },
  { id: 34, kode: "92", nama: "Papua Barat Daya", ibukota: "Sorong" },
  { id: 35, kode: "94", nama: "Papua", ibukota: "Jayapura" },
  { id: 36, kode: "95", nama: "Papua Selatan", ibukota: "Merauke" },
  { id: 37, kode: "96", nama: "Papua Tengah", ibukota: "Nabire" },
  { id: 38, kode: "97", nama: "Papua Pegunungan", ibukota: "Wamena" },
]

// dasar = rata-rata konsumen nasional Desember 2025 (Open Data Bapanas), rupiah utuh.
// Amplitudo tahunan terlihat di grafik musim, tetapi gerak 7 hari dijaga di bawah 9%
// supaya lonjakan demo yang disisipkan (>10%) tidak tercampur noise.
export const KOMODITAS = [
  { id: 1, nama: "Beras Premium", satuan: "kg", dasar: 15549, amplitudo: 0.025, siklus: 0.004, jitter: 0.004, tren: 0.02, fase: 40 },
  { id: 2, nama: "Beras Medium", satuan: "kg", dasar: 13540, amplitudo: 0.025, siklus: 0.004, jitter: 0.004, tren: 0.02, fase: 50 },
  { id: 3, nama: "Kedelai Biji Kering", satuan: "kg", dasar: 10776, amplitudo: 0.04, siklus: 0.006, jitter: 0.005, tren: 0.015, fase: 80 },
  { id: 4, nama: "Bawang Merah", satuan: "kg", dasar: 47236, amplitudo: 0.12, siklus: 0.008, jitter: 0.006, tren: 0, fase: 20 },
  { id: 5, nama: "Bawang Putih Bonggol", satuan: "kg", dasar: 37823, amplitudo: 0.06, siklus: 0.006, jitter: 0.005, tren: 0.01, fase: 100 },
  { id: 6, nama: "Cabai Merah Keriting", satuan: "kg", dasar: 57503, amplitudo: 0.16, siklus: 0.008, jitter: 0.006, tren: 0, fase: 15 },
  { id: 7, nama: "Cabai Rawit Merah", satuan: "kg", dasar: 67666, amplitudo: 0.18, siklus: 0.008, jitter: 0.006, tren: 0, fase: 10 },
  { id: 8, nama: "Daging Sapi Murni", satuan: "kg", dasar: 135300, amplitudo: 0.015, siklus: 0.003, jitter: 0.003, tren: 0.01, fase: 200 },
  { id: 9, nama: "Daging Ayam Ras", satuan: "kg", dasar: 39810, amplitudo: 0.05, siklus: 0.006, jitter: 0.005, tren: 0, fase: 120 },
  { id: 10, nama: "Telur Ayam Ras", satuan: "kg", dasar: 31390, amplitudo: 0.05, siklus: 0.006, jitter: 0.005, tren: 0, fase: 140 },
  { id: 11, nama: "Gula Pasir", satuan: "kg", dasar: 18044, amplitudo: 0.02, siklus: 0.004, jitter: 0.004, tren: 0.015, fase: 160 },
  { id: 12, nama: "Minyak Goreng Curah", satuan: "liter", dasar: 17640, amplitudo: 0.03, siklus: 0.004, jitter: 0.004, tren: -0.01, fase: 180 },
  { id: 13, nama: "Tepung Terigu", satuan: "kg", dasar: 12924, amplitudo: 0.02, siklus: 0.004, jitter: 0.004, tren: 0.01, fase: 220 },
]

const idAngka = { bsonType: ["int", "long"], minimum: 1 }
const teksWajib = { bsonType: "string", minLength: 1 }
const stempel = {
  bsonType: "string",
  pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
}
const uuid = {
  bsonType: "string",
  pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
}
const sumberSimulasi = { enum: [SUMBER] }

export const skemaProvinsi = {
  bsonType: "object",
  required: ["id", "kode", "nama"],
  additionalProperties: false,
  properties: {
    _id: idAngka,
    id: idAngka,
    kode: { bsonType: "string", pattern: "^[0-9]{2}$", description: "Kode wilayah BPS dua digit" },
    nama: teksWajib,
  },
}

export const skemaKomoditas = {
  bsonType: "object",
  required: ["id", "nama", "satuan", "dibuat_pada"],
  additionalProperties: false,
  properties: {
    _id: idAngka,
    id: idAngka,
    nama: teksWajib,
    satuan: teksWajib,
    dibuat_pada: stempel,
  },
}

export const skemaPasar = {
  bsonType: "object",
  required: ["id", "nama", "provinsi_id", "kota", "dibuat_pada", "sumber"],
  additionalProperties: false,
  properties: {
    _id: idAngka,
    id: idAngka,
    nama: teksWajib,
    provinsi_id: idAngka,
    kota: { anyOf: [{ bsonType: "null" }, teksWajib] },
    dibuat_pada: stempel,
    sumber: sumberSimulasi,
  },
}

export const skemaHarga = {
  bsonType: "object",
  required: [
    "id",
    "komoditas_id",
    "provinsi_id",
    "pasar_id",
    "tanggal",
    "harga",
    "sumber",
    "dibuat_oleh",
    "dibuat_pada",
  ],
  additionalProperties: false,
  properties: {
    _id: idAngka,
    id: idAngka,
    komoditas_id: idAngka,
    provinsi_id: idAngka,
    pasar_id: {
      anyOf: [{ bsonType: "null" }, idAngka],
      description: "null = harga rata-rata tingkat provinsi",
    },
    tanggal: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", description: "YYYY-MM-DD" },
    harga: {
      bsonType: ["int", "long"],
      minimum: 1,
      maximum: BATAS_HARGA,
      description: "Rupiah, bilangan bulat minimal 1. Setara check (harga > 0) di Postgres.",
    },
    sumber: sumberSimulasi,
    dibuat_oleh: { anyOf: [{ bsonType: "null" }, uuid] },
    dibuat_pada: stempel,
  },
}

export const skemaProfil = {
  bsonType: "object",
  required: ["user_id", "nama", "peran", "dibuat_pada", "sumber"],
  additionalProperties: false,
  properties: {
    _id: uuid,
    user_id: uuid,
    nama: teksWajib,
    peran: { enum: ["admin", "petugas"] },
    dibuat_pada: stempel,
    sumber: sumberSimulasi,
  },
}

export const INDEKS_HARGA = [
  { kunci: { komoditas_id: 1, tanggal: -1 }, opsi: { name: "harga_komoditas_tanggal" } },
  { kunci: { provinsi_id: 1, tanggal: -1 }, opsi: { name: "harga_provinsi_tanggal" } },
  { kunci: { pasar_id: 1 }, opsi: { name: "harga_pasar" } },
  {
    kunci: { komoditas_id: 1, provinsi_id: 1, pasar_id: 1, tanggal: 1 },
    opsi: { name: "harga_kunci_unik", unique: true },
  },
]

export const INDEKS_MASTER = {
  provinsi: [
    { kunci: { kode: 1 }, opsi: { name: "provinsi_kode", unique: true } },
    { kunci: { nama: 1 }, opsi: { name: "provinsi_nama", unique: true } },
  ],
  komoditas: [{ kunci: { nama: 1 }, opsi: { name: "komoditas_nama", unique: true } }],
  pasar: [{ kunci: { provinsi_id: 1, nama: 1 }, opsi: { name: "pasar_nama_per_provinsi", unique: true } }],
}

export function faktorWilayah(kode) {
  const n = Number(kode)
  if (n >= 91) return 1.12
  if (n >= 81) return 1.08
  if (n >= 61) return 1.05
  if (n >= 51) return 1.04
  if (n === 31) return 1.03
  return 0.98
}

export function jumlahSeriPasar(provinsiId) {
  return provinsiId <= PROVINSI_SERI_LEBIH ? SERI_PASAR_LEBIH : SERI_PASAR_DASAR
}

export function buatKalender(akhir = TANGGAL_AKHIR, jumlah = JUMLAH_HARI) {
  const [tahun, bulan, hari] = akhir.split("-").map(Number)
  const ujung = Date.UTC(tahun, bulan - 1, hari)
  const tanggal = new Array(jumlah)
  const doy = new Array(jumlah)
  for (let i = 0; i < jumlah; i += 1) {
    const waktu = ujung - (jumlah - 1 - i) * HARI_MS
    const t = new Date(waktu)
    tanggal[i] = t.toISOString().slice(0, 10)
    const awalTahun = Date.UTC(t.getUTCFullYear(), 0, 1)
    doy[i] = Math.round((waktu - awalTahun) / HARI_MS) + 1
  }
  return { tanggal, doy }
}

export function dokumenProvinsi() {
  return PROVINSI.map(({ id, kode, nama }) => ({ id, kode, nama }))
}

export function dokumenKomoditas() {
  return KOMODITAS.map(({ id, nama, satuan }) => ({
    id,
    nama,
    satuan,
    dibuat_pada: DIBUAT_PADA,
  }))
}

export function buatPasar() {
  const daftar = []
  let id = 1
  for (const provinsi of PROVINSI) {
    for (const peran of ["Induk", "Rakyat"]) {
      daftar.push({
        id,
        nama: `Pasar Simulasi ${peran} ${provinsi.ibukota}`,
        provinsi_id: provinsi.id,
        kota: provinsi.ibukota,
        dibuat_pada: DIBUAT_PADA,
        sumber: SUMBER,
      })
      id += 1
    }
  }
  return daftar
}

export function dokumenProfil() {
  return [
    {
      user_id: ADMIN_ID,
      nama: "Admin Simulasi",
      peran: "admin",
      dibuat_pada: DIBUAT_PADA,
      sumber: SUMBER,
    },
    {
      user_id: PETUGAS_ID,
      nama: "Petugas Simulasi",
      peran: "petugas",
      dibuat_pada: DIBUAT_PADA,
      sumber: SUMBER,
    },
  ]
}

export function buatSeri(pasar = buatPasar()) {
  const perProvinsi = new Map()
  for (const baris of pasar) {
    const daftar = perProvinsi.get(baris.provinsi_id) ?? []
    daftar.push(baris)
    perProvinsi.set(baris.provinsi_id, daftar)
  }

  const hasil = []
  const kunci = new Set()
  const taruh = (entri) => {
    const kode = `${entri.komoditas.id}|${entri.provinsi_id}|${entri.pasar_id}`
    if (kunci.has(kode)) throw new Error(`Seri ganda: ${kode}`)
    kunci.add(kode)
    hasil.push(entri)
  }

  for (const provinsi of PROVINSI) {
    const pasarProvinsi = perProvinsi.get(provinsi.id) ?? []
    if (pasarProvinsi.length !== 2) {
      throw new Error(`Provinsi ${provinsi.id} harus punya 2 pasar simulasi`)
    }
    const dasar = {
      provinsi_id: provinsi.id,
      kode: provinsi.kode,
      faktor: faktorWilayah(provinsi.kode),
    }
    for (const komoditas of KOMODITAS) {
      taruh({ ...dasar, komoditas, pasar_id: null, pasarKey: 0 })
    }
    const jumlah = jumlahSeriPasar(provinsi.id)
    for (let i = 0; i < jumlah; i += 1) {
      const komoditas = KOMODITAS[i % KOMODITAS.length]
      const dipilih = i < 7 ? pasarProvinsi[0] : pasarProvinsi[1]
      taruh({
        ...dasar,
        komoditas,
        pasar_id: dipilih.id,
        pasarKey: dipilih.id,
      })
    }
  }
  return hasil
}

function hashUnit(a, b, c, d) {
  let x =
    (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177) + Math.imul(d, 144067)) >>>
    0
  x ^= x >>> 13
  x = Math.imul(x, 1274126177) >>> 0
  x ^= x >>> 16
  return x / 4294967296
}

export function hargaAlami(seri, hari, kalender) {
  const komoditas = seri.komoditas
  const musim = 1 + komoditas.amplitudo * Math.sin((2 * Math.PI * (kalender.doy[hari] - komoditas.fase)) / 365)
  const siklus = 1 + komoditas.siklus * Math.sin((2 * Math.PI * hari) / 28 + komoditas.fase / 11)
  const tren = 1 + komoditas.tren * (hari / HARI_TERAKHIR)
  const acak = (hashUnit(komoditas.id, seri.provinsi_id, seri.pasarKey, hari) - 0.5) * 2 * komoditas.jitter
  const pasar = seri.pasarKey === 0 ? 1 : 1 + ((seri.pasarKey % 5) - 2) * 0.008
  const nilai = Math.round(komoditas.dasar * seri.faktor * musim * siklus * tren * pasar * (1 + acak))
  return nilai < 1 ? 1 : nilai
}

export function faktorLonjakan(seri) {
  if (seri.pasar_id !== null) return null
  const id = seri.komoditas.id
  if (id === ID_CABAI_RAWIT) return FAKTOR_RAWIT
  if (id === ID_BAWANG_MERAH) return FAKTOR_BAWANG
  if (id === ID_CABAI_KERITING && seri.provinsi_id % 3 === 0) return FAKTOR_KERITING
  if (id === ID_MINYAK_CURAH && Number(seri.kode) >= 91) return FAKTOR_MINYAK_PAPUA
  return null
}

export function hargaSetelahLonjak(dasar, faktor) {
  const dinaikkan = Math.round(dasar * faktor)
  const minimum = Math.floor(dasar * 1.1) + 1
  return Math.min(BATAS_HARGA, Math.max(dinaikkan, minimum, 1))
}

export function dokumenPada(seri, hari, kalender, id) {
  let harga = hargaAlami(seri, hari, kalender)
  if (hari === HARI_TERAKHIR) {
    const faktor = faktorLonjakan(seri)
    if (faktor !== null) {
      harga = hargaSetelahLonjak(hargaAlami(seri, HARI_TERAKHIR - JARAK_LONJAKAN, kalender), faktor)
    }
  }
  return {
    id,
    komoditas_id: seri.komoditas.id,
    provinsi_id: seri.provinsi_id,
    pasar_id: seri.pasar_id,
    tanggal: kalender.tanggal[hari],
    harga,
    sumber: SUMBER,
    dibuat_oleh: PETUGAS_ID,
    dibuat_pada: DIBUAT_PADA,
  }
}

export function buatKonteks() {
  const kalender = buatKalender()
  const pasar = buatPasar()
  const seri = buatSeri(pasar)
  return { kalender, pasar, seri }
}

export function* iterasiHarga(konteks = buatKonteks()) {
  const { seri, kalender } = konteks
  let id = 1
  for (let s = 0; s < seri.length; s += 1) {
    for (let hari = 0; hari < JUMLAH_HARI; hari += 1) {
      yield dokumenPada(seri[s], hari, kalender, id)
      id += 1
    }
  }
}

export function keNdjson(doc) {
  const angka = (n) => `{"$numberInt":"${n}"}`
  const pasar = doc.pasar_id === null ? "null" : angka(doc.pasar_id)
  return (
    `{"_id":${angka(doc.id)},"id":${angka(doc.id)},` +
    `"komoditas_id":${angka(doc.komoditas_id)},"provinsi_id":${angka(doc.provinsi_id)},` +
    `"pasar_id":${pasar},"tanggal":${JSON.stringify(doc.tanggal)},"harga":${angka(doc.harga)},` +
    `"sumber":${JSON.stringify(doc.sumber)},"dibuat_oleh":${JSON.stringify(doc.dibuat_oleh)},` +
    `"dibuat_pada":${JSON.stringify(doc.dibuat_pada)}}`
  )
}

export function dokumenSampel(konteks = buatKonteks()) {
  const cari = (uji) => {
    const index = konteks.seri.findIndex(uji)
    if (index < 0) throw new Error("Seri sampel tidak ditemukan")
    return { seri: konteks.seri[index], index }
  }
  const pilihan = [
    cari((s) => s.provinsi_id === 1 && s.komoditas.id === 1 && s.pasar_id === null),
    cari((s) => s.provinsi_id === 1 && s.komoditas.id === 1 && s.pasar_id !== null),
    cari((s) => s.provinsi_id === 1 && s.komoditas.id === ID_CABAI_RAWIT && s.pasar_id === null),
    cari((s) => s.kode === "94" && s.komoditas.id === ID_MINYAK_CURAH && s.pasar_id === null),
  ]
  const hari = [0, HARI_TERAKHIR - JARAK_LONJAKAN, HARI_TERAKHIR]
  const docs = []
  for (const item of pilihan) {
    for (const h of hari) {
      docs.push(dokumenPada(item.seri, h, konteks.kalender, item.index * JUMLAH_HARI + h + 1))
    }
  }
  return docs
}

export function teksSampelNdjson(konteks = buatKonteks()) {
  return `${dokumenSampel(konteks).map(keNdjson).join("\n")}\n`
}

function persen(sekarang, dasar) {
  return ((sekarang - dasar) / dasar) * 100
}

export function periksa(konteks = buatKonteks()) {
  const mulai = performance.now()
  const galat = []
  const ingat = (pesan) => {
    if (galat.length < 12) galat.push(pesan)
  }
  const kodeProvinsi = new Map(PROVINSI.map((p) => [p.id, p.kode]))
  const pemilikPasar = new Map(konteks.pasar.map((p) => [p.id, p.provinsi_id]))
  const seriKunci = new Set()
  const nasional = new Map()

  let jumlah = 0
  let palsu = 0
  let lonjakan = 0
  let seriIndex = -1
  let hari = -1
  let seriAktif = ""
  let jendela = []

  if (konteks.seri.length !== 1000) ingat(`Jumlah seri ${konteks.seri.length}, diharapkan 1000`)
  if (konteks.kalender.tanggal.length !== JUMLAH_HARI) ingat("Panjang kalender salah")
  if (konteks.kalender.tanggal[0] !== "2024-03-20" || konteks.kalender.tanggal[HARI_TERAKHIR] !== TANGGAL_AKHIR) {
    ingat(`Rentang tanggal ${konteks.kalender.tanggal[0]} .. ${konteks.kalender.tanggal[HARI_TERAKHIR]}`)
  }

  for (const doc of iterasiHarga(konteks)) {
    jumlah += 1
    const kunci = `${doc.komoditas_id}:${doc.provinsi_id}:${doc.pasar_id}`
    if (kunci !== seriAktif) {
      if (seriAktif !== "" && hari !== HARI_TERAKHIR) ingat(`Seri ${seriAktif} berhenti di hari ${hari}`)
      if (seriKunci.has(kunci)) ingat(`Kunci seri ganda ${kunci}`)
      seriKunci.add(kunci)
      seriAktif = kunci
      seriIndex += 1
      hari = 0
      jendela = []
    } else {
      hari += 1
    }

    const idHarapan = seriIndex * JUMLAH_HARI + hari + 1
    if (doc.id !== idHarapan) ingat(`id ${doc.id} tidak berurutan, harapan ${idHarapan}`)
    if (doc.tanggal !== konteks.kalender.tanggal[hari]) ingat(`Tanggal ${doc.tanggal} pada hari ${hari}`)
    if (!Number.isInteger(doc.harga) || doc.harga < 1 || doc.harga > BATAS_HARGA) {
      ingat(`Harga tidak valid: ${doc.harga}`)
    } else if (doc.harga < 1000 || doc.harga > 300_000) {
      ingat(`Harga di luar batas kewarasan generator: ${doc.harga} seri ${kunci} hari ${hari}`)
    }
    if (doc.sumber !== SUMBER) ingat("sumber bukan data simulasi")
    if (doc.dibuat_oleh !== PETUGAS_ID || doc.dibuat_pada !== DIBUAT_PADA) ingat("jejak audit simulasi berubah")
    if (doc.komoditas_id < 1 || doc.komoditas_id > KOMODITAS.length) ingat(`komoditas_id ${doc.komoditas_id}`)
    if (doc.provinsi_id < 1 || doc.provinsi_id > PROVINSI.length) ingat(`provinsi_id ${doc.provinsi_id}`)
    if (doc.pasar_id !== null && pemilikPasar.get(doc.pasar_id) !== doc.provinsi_id) {
      ingat(`pasar_id ${doc.pasar_id} tidak berada di provinsi ${doc.provinsi_id}`)
    }

    if (doc.pasar_id === null && (hari === HARI_TERAKHIR - JARAK_LONJAKAN || hari === HARI_TERAKHIR)) {
      const slot = nasional.get(doc.komoditas_id) ?? { lama: 0, baru: 0, nLama: 0, nBaru: 0 }
      if (hari === HARI_TERAKHIR) {
        slot.baru += doc.harga
        slot.nBaru += 1
      } else {
        slot.lama += doc.harga
        slot.nLama += 1
      }
      nasional.set(doc.komoditas_id, slot)
    }

    jendela.push(doc.harga)
    if (jendela.length === JARAK_LONJAKAN + 1) {
      const dasar = jendela[0]
      const naik = persen(doc.harga, dasar)
      const sengaja =
        hari === HARI_TERAKHIR &&
        faktorLonjakan({
          pasar_id: doc.pasar_id,
          provinsi_id: doc.provinsi_id,
          kode: kodeProvinsi.get(doc.provinsi_id),
          komoditas: { id: doc.komoditas_id },
        }) !== null
      if (sengaja) {
        if (naik <= 10) ingat(`Lonjakan sengaja hanya ${naik.toFixed(2)}% pada ${kunci}`)
        else lonjakan += 1
      } else if (naik > 9) {
        palsu += 1
        ingat(`Lonjakan palsu ${naik.toFixed(2)}% pada ${kunci} hari ${hari}`)
      }
      jendela.shift()
    }
  }

  if (jumlah !== JUMLAH_DOKUMEN) ingat(`Jumlah dokumen ${jumlah}`)
  if (seriKunci.size !== 1000) ingat(`Seri unik ${seriKunci.size}`)
  if (lonjakan !== 94) ingat(`Lonjakan sengaja ${lonjakan}, harapan 94`)
  if (palsu !== 0) ingat(`Lonjakan palsu ${palsu}`)

  const persenNasional = (id) => {
    const slot = nasional.get(id)
    if (!slot || slot.nLama !== 38 || slot.nBaru !== 38 || slot.lama === 0) return null
    return persen(slot.baru, slot.lama)
  }
  const nasionalPersen = {
    rawit: persenNasional(ID_CABAI_RAWIT),
    bawang: persenNasional(ID_BAWANG_MERAH),
    keriting: persenNasional(ID_CABAI_KERITING),
    minyak: persenNasional(ID_MINYAK_CURAH),
    berasMedium: persenNasional(ID_BERAS_MEDIUM),
  }
  if (nasionalPersen.rawit === null || nasionalPersen.rawit <= 17) {
    ingat(`Rata-rata nasional cabai rawit ${nasionalPersen.rawit}`)
  }
  if (nasionalPersen.bawang === null || nasionalPersen.bawang <= 15) {
    ingat(`Rata-rata nasional bawang merah ${nasionalPersen.bawang}`)
  }
  if (nasionalPersen.keriting === null || nasionalPersen.keriting >= 10) {
    ingat(`Rata-rata nasional cabai keriting seharusnya di bawah 10%: ${nasionalPersen.keriting}`)
  }
  if (nasionalPersen.minyak === null || nasionalPersen.minyak >= 10) {
    ingat(`Rata-rata nasional minyak seharusnya di bawah 10%: ${nasionalPersen.minyak}`)
  }
  if (nasionalPersen.berasMedium === null || Math.abs(nasionalPersen.berasMedium) >= 5) {
    ingat(`Beras medium bergerak terlalu jauh: ${nasionalPersen.berasMedium}`)
  }

  return {
    ok: galat.length === 0 && jumlah === JUMLAH_DOKUMEN && palsu === 0 && lonjakan === 94,
    jumlah,
    seri: seriKunci.size,
    hari: JUMLAH_HARI,
    lonjakan,
    palsu,
    nasional: nasionalPersen,
    detik: (performance.now() - mulai) / 1000,
    galat,
  }
}
