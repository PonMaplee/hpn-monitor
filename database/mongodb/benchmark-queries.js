// Skrip mongosh. Dari folder ini:
//   mongosh --quiet --host 127.0.0.1 --port 27017 benchmark-queries.js

const db = globalThis.db
const print = globalThis.print
const quit = globalThis.quit
if (!db || !print || !quit) {
  throw new Error("Jalankan berkas ini dengan mongosh, bukan node.")
}

const hpn = db.getSiblingDB("hpn_monitor")

function geserHari(iso, hari) {
  const t = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))))
  t.setUTCDate(t.getUTCDate() + hari)
  return t.toISOString().slice(0, 10)
}

function rupiah(nilai) {
  return `Rp${Math.round(nilai).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`
}

function persenTeks(nilai) {
  return `${nilai.toFixed(1).replace(".", ",")}%`
}

function badanExplain(penjelasan) {
  if (penjelasan.queryPlanner || penjelasan.executionStats) return penjelasan
  for (const tahap of penjelasan.stages ?? []) {
    if (tahap.$cursor) return tahap.$cursor
    if (tahap.queryPlanner || tahap.executionStats) return tahap
  }
  return penjelasan
}

function rantaiMenang(node) {
  const hasil = []
  let sekarang = node?.queryPlanner?.winningPlan?.queryPlan ?? node?.queryPlanner?.winningPlan
  while (sekarang) {
    if (sekarang.stage === "IXSCAN" || sekarang.stage === "COLLSCAN") {
      hasil.push(sekarang.indexName ? `${sekarang.stage} ${sekarang.indexName}` : sekarang.stage)
    }
    sekarang = sekarang.inputStage ?? sekarang.inputStages?.[0] ?? null
  }
  return hasil
}

function ringkasExplain(penjelasan) {
  const badan = badanExplain(penjelasan)
  return { rencana: rantaiMenang(badan), stats: badan.executionStats ?? penjelasan.executionStats ?? null }
}

function cetakExplain(judul, penjelasan) {
  const { rencana, stats } = ringkasExplain(penjelasan)
  print(`\n-- ${judul}`)
  print(`rencana: ${rencana.join(" -> ") || "(tahap indeks tidak terbaca)"}`)
  if (!stats) {
    print("executionStats tidak berada di bentuk yang dikenali.")
    return
  }
  print(`nReturned: ${stats.nReturned}`)
  print(`totalKeysExamined: ${stats.totalKeysExamined}`)
  print(`totalDocsExamined: ${stats.totalDocsExamined}`)
  print(`executionTimeMillis: ${stats.executionTimeMillis}`)
}

function cetakBaris(baris) {
  for (const item of baris) print(`  ${JSON.stringify(item)}`)
}

const jumlah = hpn.harga_harian.estimatedDocumentCount()
print(`Database hpn_monitor, perkiraan dokumen harga_harian: ${jumlah}`)
if (jumlah < 1_000_000) {
  print("Muat dulu 1.000.000 dokumen lewat import-1m.sh atau import-1m.ps1.")
  quit(1)
}

print("\nIndeks harga_harian:")
for (const indeks of hpn.harga_harian.getIndexes()) {
  print(`  ${indeks.name}: ${JSON.stringify(indeks.key)}${indeks.unique ? " unique" : ""}`)
}

const terakhirDoc = hpn.harga_harian.find({ pasar_id: null }, { tanggal: 1, _id: 0 }).sort({ tanggal: -1 }).limit(1).toArray()[0]
if (!terakhirDoc) {
  print("Tidak ada baris tingkat provinsi.")
  quit(1)
}
const terakhir = terakhirDoc.tanggal
const pembanding = geserHari(terakhir, -7)
const awalTren = geserHari(terakhir, -29)
const idKomoditas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
print(`\nTanggal acuan ${terakhir}, pembanding 7 hari ${pembanding}.`)

const pipelineRata = [
  { $match: { pasar_id: null, tanggal: terakhir, komoditas_id: { $in: idKomoditas } } },
  { $group: { _id: "$komoditas_id", rata: { $avg: "$harga" }, provinsi: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  {
    $lookup: {
      from: "komoditas",
      localField: "_id",
      foreignField: "id",
      as: "komoditas",
    },
  },
  {
    $project: {
      _id: 0,
      komoditas_id: "$_id",
      nama: { $arrayElemAt: ["$komoditas.nama", 0] },
      satuan: { $arrayElemAt: ["$komoditas.satuan", 0] },
      rata: { $round: ["$rata", 0] },
      provinsi: 1,
    },
  },
]

print("\n== Rata-rata nasional per komoditas (tingkat provinsi) ==")
for (const baris of hpn.harga_harian.aggregate(pipelineRata).toArray()) {
  print(`  ${baris.nama}: ${rupiah(baris.rata)}/${baris.satuan} (${baris.provinsi} provinsi)`)
}
cetakExplain(
  "explain rata-rata nasional",
  hpn.harga_harian.explain("executionStats").aggregate(pipelineRata),
)

const pipelineTren = [
  {
    $match: {
      komoditas_id: 2,
      pasar_id: null,
      tanggal: { $gte: awalTren, $lte: terakhir },
    },
  },
  { $group: { _id: "$tanggal", rata: { $avg: "$harga" }, n: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, tanggal: "$_id", rata: { $round: ["$rata", 0] }, n: 1 } },
]

print("\n== Tren harian Beras Medium, 30 hari, rata-rata provinsi ==")
const tren = hpn.harga_harian.aggregate(pipelineTren).toArray()
print(`  ${tren.length} titik, ${tren[0].tanggal} ${rupiah(tren[0].rata)} -> ${tren[tren.length - 1].tanggal} ${rupiah(tren[tren.length - 1].rata)}`)
cetakExplain("explain tren dengan indeks", hpn.harga_harian.explain("executionStats").aggregate(pipelineTren))
cetakExplain(
  "explain tren, pindai koleksi (hint $natural)",
  hpn.harga_harian.explain("executionStats").aggregate(pipelineTren, { hint: { $natural: 1 } }),
)

const pipelineLonjak = [
  {
    $match: {
      pasar_id: null,
      tanggal: { $in: [pembanding, terakhir] },
      komoditas_id: { $in: idKomoditas },
    },
  },
  {
    $group: {
      _id: { komoditas_id: "$komoditas_id", provinsi_id: "$provinsi_id" },
      harga: { $max: { $cond: [{ $eq: ["$tanggal", terakhir] }, "$harga", "$$REMOVE"] } },
      dasar: { $max: { $cond: [{ $eq: ["$tanggal", pembanding] }, "$harga", "$$REMOVE"] } },
    },
  },
  {
    $project: {
      _id: 0,
      komoditas_id: "$_id.komoditas_id",
      provinsi_id: "$_id.provinsi_id",
      harga: 1,
      dasar: 1,
      persen: {
        $multiply: [{ $divide: [{ $subtract: ["$harga", "$dasar"] }, "$dasar"] }, 100],
      },
    },
  },
  { $match: { persen: { $gt: 10 } } },
  { $sort: { persen: -1, komoditas_id: 1, provinsi_id: 1 } },
]

print("\n== Lonjakan tingkat provinsi, kenaikan > 10% terhadap 7 hari sebelumnya ==")
const lonjak = hpn.harga_harian.aggregate(pipelineLonjak).toArray()
print(`  ${lonjak.length} baris`)
for (const baris of lonjak.slice(0, 8)) {
  print(
    `  komoditas ${baris.komoditas_id}, provinsi ${baris.provinsi_id}: ${rupiah(baris.dasar)} -> ${rupiah(baris.harga)} (${persenTeks(baris.persen)})`,
  )
}
if (lonjak.length > 8) print(`  ... ${lonjak.length - 8} baris lagi`)
cetakExplain("explain deteksi lonjakan", hpn.harga_harian.explain("executionStats").aggregate(pipelineLonjak))

const pipelineBanding = [
  { $match: { komoditas_id: 7, tanggal: terakhir, pasar_id: null } },
  { $sort: { harga: -1 } },
  {
    $lookup: {
      from: "provinsi",
      localField: "provinsi_id",
      foreignField: "id",
      as: "provinsi",
    },
  },
  {
    $project: {
      _id: 0,
      kode: { $arrayElemAt: ["$provinsi.kode", 0] },
      provinsi: { $arrayElemAt: ["$provinsi.nama", 0] },
      harga: 1,
    },
  },
]

print("\n== Perbandingan antar provinsi, Cabai Rawit Merah, tanggal acuan ==")
const banding = hpn.harga_harian.aggregate(pipelineBanding).toArray()
print(`  tertinggi ${banding[0].provinsi} (${banding[0].kode}) ${rupiah(banding[0].harga)}`)
print(`  terendah  ${banding[banding.length - 1].provinsi} (${banding[banding.length - 1].kode}) ${rupiah(banding[banding.length - 1].harga)}`)
print(`  ${banding.length} provinsi`)
cetakExplain(
  "explain perbandingan provinsi",
  hpn.harga_harian.explain("executionStats").aggregate(pipelineBanding),
)

const pipelineWilayah = [
  { $match: { provinsi_id: 11, pasar_id: null, tanggal: { $gte: awalTren, $lte: terakhir } } },
  { $group: { _id: "$komoditas_id", rata: { $avg: "$harga" } } },
  { $sort: { _id: 1 } },
]
print("\n== DKI Jakarta (provinsi 11), rata-rata 30 hari per komoditas ==")
print(`  ${hpn.harga_harian.aggregate(pipelineWilayah).toArray().length} komoditas`)
cetakExplain(
  "explain indeks harga_provinsi_tanggal",
  hpn.harga_harian.explain("executionStats").aggregate(pipelineWilayah),
)

const pipelinePasar = [{ $match: { pasar_id: 1, tanggal: terakhir } }, { $count: "n" }]
print("\n== Indeks pasar_id: harga di Pasar Simulasi Induk Banda Aceh pada tanggal acuan ==")
cetakBaris(hpn.harga_harian.aggregate(pipelinePasar).toArray())
cetakExplain("explain indeks harga_pasar", hpn.harga_harian.explain("executionStats").aggregate(pipelinePasar))

print("\nSelesai. Di Compass, tempel pipeline yang sama lalu tombol Explain.")
