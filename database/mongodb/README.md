# MongoDB lokal untuk demo Big Data

Dataset simulasi **1.000.000** dokumen `harga_harian` di database `hpn_monitor` (`127.0.0.1:27017`). Dipakai untuk demo UAS: volume data, indeks, dan agregasi.

Aplikasi web tetap membaca Supabase lewat `src/lib/api.ts`. Folder ini tidak mengganti database aplikasi.

Setiap dokumen harga membawa `sumber: "data simulasi"`. Angkanya dihasilkan rumus, bukan unduhan BPS, Bapanas, atau PIHPS. Jangan dipakai sebagai laporan resmi.

## Isi folder

| Berkas | Peran |
|---|---|
| `katalog.mjs` | 38 provinsi, 13 komoditas, skema, rumus harga |
| `setup.js` | Collection, validasi `$jsonSchema`, indeks, data master |
| `generate-1m.mjs` | Generator deterministik, NDJSON, atau `insertMany` |
| `import-1m.sh` / `import-1m.ps1` | Reset database lalu muat 1 juta dokumen |
| `benchmark-queries.js` | Agregasi demo + `explain("executionStats")` |
| `uji-validasi.mjs` | Memastikan skema menolak harga 0, double, dan kunci ganda |
| `sampel/harga-harian.ndjson` | 12 baris contoh, bukan beban penuh |

`node_modules/`, `out/`, dan NDJSON hasil generator tidak di-commit.

## Langkah cepat

Syarat: Node.js 20+, MongoDB jalan di `127.0.0.1:27017` tanpa autentikasi. Diuji dengan MongoDB 8.0. Perintah di bawah dijalankan dari folder ini.

Linux / macOS:

```bash
cd database/mongodb
./import-1m.sh
mongosh --quiet benchmark-queries.js
```

Windows (PowerShell):

```powershell
cd database\mongodb
.\import-1m.ps1
mongosh --quiet .\benchmark-queries.js
```

`import-1m` menghapus database `hpn_monitor` lalu mengisinya lagi. Mode bawaan menyisipkan lewat driver Node, 10.000 dokumen per `insertMany`. Kalau MongoDB Database Tools terpasang, `./import-1m.sh mongoimport` mengalirkan NDJSON ke `mongoimport`.

NDJSON memakai Extended JSON `$numberInt`. `mongoimport` menyimpan angka JSON biasa sebagai double, dan validator menolak double. Karena itu berkas generator tidak menulis angka telanjang.

Cek generator tanpa MongoDB:

```bash
node generate-1m.mjs --check
```

Kalau MongoDB memakai autentikasi, set `MONGO_URI` sebelum menjalankan skrip import. Host dan port bawaan bisa diganti dengan `MONGO_HOST` dan `MONGO_PORT`.

Di Compass, sambungkan ke `mongodb://127.0.0.1:27017` dan buka database `hpn_monitor`.

## Satu juta dokumen

`harga_harian` punya satu baris per kombinasi `komoditas_id + provinsi_id + pasar_id + tanggal`. `pasar_id: null` adalah harga tingkat provinsi, sama seperti di Postgres (`unique nulls not distinct`).

38 dan 13 tidak membagi 1.000.000, jadi kombinasinya tidak seragam:

| Lapisan | Seri | Dokumen |
|---|---:|---:|
| Tingkat provinsi, 38 × 13, `pasar_id: null` | 494 | 494.000 |
| Pasar simulasi | 506 | 506.000 |
| **Jumlah** | **1.000 seri × 1.000 hari** | **1.000.000** |

Tanggal tetap, inklusif: **2024-03-20** sampai **2026-12-14** (1000 hari). Bukan "hari ini", supaya hasilnya sama di komputer mana pun.

Dua pasar per provinsi (76 pasar): `Pasar Simulasi Induk <ibukota>` dan `Pasar Simulasi Rakyat <ibukota>`. Nama itu ilustrasi, bukan daftar pasar resmi. Provinsi `id` 1–12 (urutan `supabase/seed.sql`) mendapat 14 seri pasar; 26 provinsi lain 13 seri. Tujuh seri pertama masuk pasar Induk, sisanya pasar Rakyat. Satu komoditas bisa muncul di kedua pasar hanya pada provinsi yang punya 14 seri.

`id` provinsi dan komoditas mengikuti urutan `insert` di `supabase/seed.sql` (identity Postgres). Ini bukan id di `src/mocks/harga.ts`. Di seed, Beras Medium adalah `id` 2. Di mock, Beras Medium adalah `id` 1 karena mock hanya sebagian kecil data.

## Harga simulasi

Acuan titik tengah tiap komoditas adalah rata-rata harga konsumen nasional **Desember 2025** dari Open Data Badan Pangan Nasional, [Rata-rata Harga Pangan Bulanan Tingkat Konsumen Nasional](https://data.badanpangan.go.id/datasetpublications/cx8/rata-rata-harga-pangan-bulanan-konsumen-nasional) (dataset dipublikasikan 12 Januari 2026):

| Komoditas di HPN | Angka Desember 2025 | Catatan pemetaan |
|---|---:|---|
| Beras Premium | Rp15.549/kg | nama sama |
| Beras Medium | Rp13.540/kg | nama sama |
| Kedelai Biji Kering | Rp10.776/kg | nama sama |
| Bawang Merah | Rp47.236/kg | nama sama |
| Bawang Putih Bonggol | Rp37.823/kg | sumber: Bawang Putih (Bonggol) |
| Cabai Merah Keriting | Rp57.503/kg | nama sama |
| Cabai Rawit Merah | Rp67.666/kg | nama sama |
| Daging Sapi Murni | Rp135.300/kg | nama sama |
| Daging Ayam Ras | Rp39.810/kg | nama sama |
| Telur Ayam Ras | Rp31.390/kg | nama sama |
| Gula Pasir | Rp18.044/kg | sumber: Gula Pasir Lokal/Curah |
| Minyak Goreng Curah | Rp17.640/liter | nama sama |
| Tepung Terigu | Rp12.924/kg | sumber: Tepung Terigu Kemasan. Curah di tabel yang sama Rp9.722, tidak dipakai |

Survei harian resmi yang lain ada di [PIHPS Bank Indonesia](https://www.bi.go.id/hargapangan/). Dataset ini tidak menyalin rangkaian harian PIHPS.

Di atas angka acuan, generator menambahkan:

- faktor wilayah ilustrasi (bukan zona HET): Sumatera dan Jawa 0,98, DKI Jakarta 1,03, Bali dan Nusa Tenggara 1,04, Kalimantan dan Sulawesi 1,05, Maluku 1,08, Papua 1,12;
- gelombang musiman dan siklus 28 hari yang deterministik;
- selisih kecil antar pasar.

Gerak 7 hari di luar lonjakan yang disisipkan dijaga di bawah 9%, supaya ambang demo 10% tidak tercampur noise. Harga tingkat provinsi dan harga pasar dihitung terpisah. Yang tingkat provinsi bukan rata-rata hitung dari pasar pada hari yang sama.

## Lonjakan yang disisipkan

Hanya baris `pasar_id: null`, pada **2026-12-14**, dibanding harga seri yang sama pada **2026-12-07**. Deteksi di aplikasi (`src/lib/lonjakan.ts`) memakai jendela 7 hari dan ambang kenaikan **lebih dari** 10%.

| Komoditas | `id` | Cakupan | Kenaikan |
|---|---:|---|---:|
| Cabai Rawit Merah | 7 | 38 provinsi | 18% |
| Bawang Merah | 4 | 38 provinsi | 16% |
| Cabai Merah Keriting | 6 | provinsi dengan `id` kelipatan 3 (12 provinsi) | 25% |
| Minyak Goreng Curah | 12 | kode BPS `91` ke atas (6 provinsi Papua) | 15% |

Pada `--check` generator, rata-rata nasional 7 hari kira-kira: cabai rawit 18%, bawang merah 16%, cabai keriting 9% (belum melewati ambang nasional), minyak curah 2,6%, beras medium 0,1%. Cabai keriting dan minyak tetap terlihat di daftar lonjakan per provinsi.

## Skema dan indeks

Lima collection: `provinsi`, `komoditas`, `pasar`, `harga_harian`, `profil`. Validator `validationLevel: "strict"`, `validationAction: "error"`.

`harga` wajib `int` atau `long`, `minimum: 1`, `maximum: 2147483647`. Itu himpunan yang sama dengan `check (harga > 0)` di Postgres untuk bilangan bulat. Harga 0 dan double ditolak. Field `sumber` pada harga, pasar, dan profil hanya boleh `"data simulasi"`.

`_id` sama dengan `id` (bilangan), kecuali `profil` yang `_id`-nya `user_id`. Dua profil di bawah ini akun fiktif, bukan pengguna Supabase:

- `00000000-0000-4000-8000-000000000001` Admin Simulasi
- `00000000-0000-4000-8000-000000000002` Petugas Simulasi

Indeks `harga_harian`:

| Nama | Kunci | |
|---|---|---|
| `harga_komoditas_tanggal` | `{ komoditas_id: 1, tanggal: -1 }` | |
| `harga_provinsi_tanggal` | `{ provinsi_id: 1, tanggal: -1 }` | |
| `harga_pasar` | `{ pasar_id: 1 }` | |
| `harga_kunci_unik` | `{ komoditas_id: 1, provinsi_id: 1, pasar_id: 1, tanggal: 1 }` | unique |

MongoDB tidak memaksa foreign key antar collection. Generator yang menjamin `pasar_id` milik `provinsi_id` yang sama. Uji lokal:

```bash
node setup.js
node uji-validasi.mjs
```

## Query untuk demo

Tanggal acuan di data ini `2026-12-14`, pembanding `2026-12-07`. Skrip `benchmark-queries.js` mencari tanggal terakhir dari data, lalu mencetak hasil dan `explain("executionStats")`: `nReturned`, `totalDocsExamined`, `totalKeysExamined`, `executionTimeMillis`, dan nama indeks.

Di shell mongosh atau Compass:

```javascript
use hpn_monitor
const terakhir = "2026-12-14"
const pembanding = "2026-12-07"

db.harga_harian.explain("executionStats").aggregate([
  { $match: { pasar_id: null, tanggal: terakhir, komoditas_id: { $in: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] } } },
  { $group: { _id: "$komoditas_id", rata: { $avg: "$harga" }, provinsi: { $sum: 1 } } },
  { $sort: { _id: 1 } },
])
```

Tren Beras Medium (`komoditas_id: 2`) 30 hari, hanya tingkat provinsi:

```javascript
db.harga_harian.explain("executionStats").aggregate([
  { $match: { komoditas_id: 2, pasar_id: null, tanggal: { $gte: "2026-11-15", $lte: "2026-12-14" } } },
  { $group: { _id: "$tanggal", rata: { $avg: "$harga" } } },
  { $sort: { _id: 1 } },
])
```

Pindai koleksi untuk perbandingan, di pipeline yang sama:

```javascript
db.harga_harian.explain("executionStats").aggregate(
  [
    { $match: { komoditas_id: 2, pasar_id: null, tanggal: { $gte: "2026-11-15", $lte: "2026-12-14" } } },
    { $group: { _id: "$tanggal", rata: { $avg: "$harga" } } },
  ],
  { hint: { $natural: 1 } },
)
```

Pada muatan 1 juta dokumen ini, tren Beras Medium memakai `harga_kunci_unik`: sekitar 1.140 dokumen dibaca dalam 2 ms. Hint `$natural` memaksa pindai koleksi: 1.000.000 dokumen, sekitar 240 ms. Rata-rata nasional dan deteksi lonjakan memakai `harga_komoditas_tanggal` (1.000–2.000 dokumen). Query satu provinsi memakai `harga_provinsi_tanggal`. Query satu pasar memakai `harga_pasar`.

Lonjakan, ambang sama dengan aplikasi (`persen > 10`):

```javascript
db.harga_harian.aggregate([
  { $match: { pasar_id: null, tanggal: { $in: [pembanding, terakhir] } } },
  { $group: {
      _id: { komoditas_id: "$komoditas_id", provinsi_id: "$provinsi_id" },
      harga: { $max: { $cond: [{ $eq: ["$tanggal", terakhir] }, "$harga", "$$REMOVE"] } },
      dasar: { $max: { $cond: [{ $eq: ["$tanggal", pembanding] }, "$harga", "$$REMOVE"] } },
  } },
  { $project: {
      komoditas_id: "$_id.komoditas_id",
      provinsi_id: "$_id.provinsi_id",
      harga: 1,
      dasar: 1,
      persen: { $multiply: [{ $divide: [{ $subtract: ["$harga", "$dasar"] }, "$dasar"] }, 100] },
  } },
  { $match: { persen: { $gt: 10 } } },
  { $sort: { persen: -1 } },
])
```

Perbandingan cabai rawit antar provinsi pada tanggal acuan:

```javascript
db.harga_harian.find(
  { komoditas_id: 7, tanggal: terakhir, pasar_id: null },
  { provinsi_id: 1, harga: 1, _id: 0 },
).sort({ harga: -1 })
```

## Perkiraan waktu dan ukuran

Diukur saat dataset ini disiapkan (MongoDB 8.0 lokal, satu mesin):

| Langkah | Hasil pada mesin uji PR ini |
|---|---|
| `node generate-1m.mjs --check` | 0,2 detik, 1.000.000 dokumen lulus |
| `insertMany` 10.000 per batch, empat indeks sudah terpasang | 17 detik |
| NDJSON penuh (`--ndjson`) | sekitar 318 MB, perkiraan dari panjang baris sampel; tidak di-commit |
| `harga_harian.stats().size` | 216 MB (rata-rata 226 byte per dokumen) |
| `totalIndexSize` | 52 MB |
| `storageSize` terkompresi WiredTiger | 31 MB |

Angka waktu dan ukuran di atas dari MongoDB 8.0 pada SSD lokal. Mesin lain mengikuti kecepatan disk. Indeks dibuat sebelum muat supaya Explain langsung memakai indeks.

```javascript
use hpn_monitor
db.harga_harian.stats()
db.harga_harian.estimatedDocumentCount()
```

`estimatedDocumentCount()` harus 1000000.
