# CONTRACT: HPN Monitor

Kontrak tipe data dan fungsi akses data. Sumber kebenaran untuk `src/types.ts`, `src/lib/api.ts`, `src/lib/format.ts`, dan fallback `src/mocks/harga.ts`.

Aturan: komponen layar memakai `src/lib/api.ts`, bukan `src/lib/supabase.ts` langsung. Perubahan tipe atau tanda tangan fungsi di sini wajib diperbarui di pull request yang sama.

## Tipe (`src/types.ts`)

```ts
export interface Komoditas {
  id: number
  nama: string
  satuan: string
}

export interface Provinsi {
  id: number
  kode: string      // kode wilayah BPS dua digit, mis. '31'
  nama: string
}

export interface Pasar {
  id: number
  nama: string
  provinsi_id: number
  kota: string | null
}

export interface HargaHarian {
  id: number
  komoditas_id: number
  provinsi_id: number
  pasar_id: number | null  // null = harga rata-rata tingkat provinsi
  tanggal: string   // YYYY-MM-DD
  harga: number     // rupiah, integer > 0
}

export type Peran = 'admin' | 'petugas'

export interface Profil {
  user_id: string
  nama: string
  peran: Peran
}
```

Aturan kolom, relasi, dan hak akses per peran ada di `docs/DATA-MODEL.md`.

## Fungsi akses data (`src/lib/api.ts`)

```ts
interface HargaFilter {
  komoditasId?: number
  provinsiId?: number
  pasarId?: number | null  // undefined = semua; null = hanya harga tingkat provinsi
  tanggalMulai?: string    // YYYY-MM-DD, inklusif
  tanggalAkhir?: string    // YYYY-MM-DD, inklusif
}

getKomoditas(): Promise<Komoditas[]>               // urut nama
getProvinsi(): Promise<Provinsi[]>                 // urut kode BPS (barat ke timur)
getHarga(filter?: HargaFilter): Promise<HargaHarian[]>  // urut tanggal, lalu id
getPasar(provinsiId: number): Promise<Pasar[]>     // pasar satu provinsi, urut nama
getSemuaPasar(): Promise<Pasar[]>                  // semua pasar, urut nama lalu id, per halaman 1000
simpanHargaHarian(nilai: HargaTervalidasi): Promise<void>
tambahKomoditas(nilai: NilaiKomoditas): Promise<void>
ubahKomoditas(id: number, nilai: NilaiKomoditas): Promise<void>
hapusKomoditas(id: number): Promise<void>
tambahPasar(nilai: NilaiPasar): Promise<void>
ubahPasar(id: number, nilai: NilaiPasar): Promise<void>
hapusPasar(id: number): Promise<void>
```

`NilaiKomoditas` berisi `nama` dan `satuan`. `NilaiPasar` berisi `nama`, `provinsiId`, dan `kota` (`string | null`).

- Semua fungsi baca melempar `Error` berpesan `Gagal memuat data dari Supabase: ...` kalau query gagal. Layar menangkapnya dan menampilkan pesan, bukan layar kosong.
- `getHarga` dan `getSemuaPasar` mengambil data per halaman 1000 baris sampai habis, karena Supabase diam-diam memotong hasil di 1000 baris. Tetap kirim rentang tanggal kalau tidak butuh semua riwayat harga.
- `saringHarga(data, filter)` adalah logika filter murni yang dipakai jalur mock; boleh dipakai ulang di layar.
- Untuk test, `buatApi(client)` membuat set fungsi yang sama dengan client tertentu (`null` = mock).
- `getPasar` dan `getSemuaPasar` tanpa Supabase mengembalikan daftar kosong, karena mock tidak memuat pasar dan nama pasar tidak dikarang.
- `simpanHargaHarian` menulis ke `harga_harian`. `dibuat_oleh` tidak dikirim; trigger database mengisinya dari sesi. Tanpa Supabase, fungsi menolak dengan kode `KONEKSI_KOSONG` dan tidak menulis ke mock. Galat tulis dilempar apa adanya supaya `pesanGagalSimpan` bisa memetakan kodenya.
- Fungsi tulis kelola (`tambah`/`ubah`/`hapus` komoditas dan pasar) juga menolak dengan `KONEKSI_KOSONG` tanpa Supabase. Update dan delete yang mengubah 0 baris (RLS menolak tanpa error) dilempar sebagai kode `42501`.

## Validasi dan kirim harga (tiket #13)

Logika murni, diuji unit. Layar `/input` tidak memanggil Supabase langsung.

```ts
validasiInputHarga(input: InputHargaMentah, sekarang?: Date): HasilValidasi
tanggalHariIniWit(sekarang?: Date): string          // YYYY-MM-DD zona Asia/Jayapura
tanggalKalenderValid(nilai: string): boolean        // menolak 2026-02-31 dan format selain YYYY-MM-DD
bacaHarga(teks: string): { ok: true; nilai: number } | { ok: false; pesan: string }
kirimHarga(nilai: HargaTervalidasi, simpan: (nilai: HargaTervalidasi) => Promise<void>): Promise<HasilKirim>
pesanGagalSimpan(galat: GalatSimpan): string
payloadHarga(nilai: HargaTervalidasi): BarisHargaHarian
class GagalSimpan extends Error                    // code: string, dipakai simpanHargaHarian saat koneksi kosong
```

`HargaTervalidasi` memuat `komoditasId`, `provinsiId`, `pasarId` (`number`, atau `null` untuk harga tingkat provinsi), `tanggal` (`YYYY-MM-DD`, tidak lewat dari hari ini zona WIT / `Asia/Jayapura`), dan `harga` (integer rupiah `> 0`, maksimal `2147483647`). Titik ribuan Indonesia (`13.500`) diterima. `pasar_id` di database boleh null untuk rata-rata provinsi; form input mewajibkan pasar. `bacaHarga` menerima `13500` atau `13.500` dan menolak desimal, nol, dan nilai di atas `2147483647`.

## Kelola komoditas dan pasar (tiket #14)

Validasi dan alur hapus di `src/lib/kelola.ts`. Layar `/kelola` memakai `api.ts`.

```ts
validasiKomoditas(input, daftar, kecualiId?): HasilKelola
validasiPasar(input, daftar, kecualiId?): HasilPasar
jalankanHapus(dikonfirmasi, hapus): Promise<HasilHapus>
pesanGagalKelola(galat, operasi?: 'simpan' | 'hapus'): string
```

Nama dibandingkan setelah `trim` dan tanpa membedakan huruf, sama seperti indeks unik di database. Duplikat pasar hanya di provinsi yang sama. `jalankanHapus` tidak memanggil penghapusan bila belum dikonfirmasi. Kode `23503` berarti hapus ditolak karena masih dipakai harga, atau simpan ditolak karena data terkait tidak ditemukan. Kalau tulis berhasil tetapi daftar gagal dimuat ulang, layar bilang data sudah tersimpan. Proteksi route `/kelola` tetap milik tiket #3.

## Impor CSV (`src/lib/impor-csv.ts`)

Parser dan validasi di `src/lib/impor-csv.ts`. Contoh file: `public/contoh-import.csv`. Halaman `/input/impor` untuk petugas dan admin.

```ts
parseCsv(teks: string): string[][]
validasiCsv(teks: string, konteks: KonteksImpor): HasilImpor
simpanBarisValid(baris, simpan): Promise<{ tersimpan: number; gagal: { nomor: number; pesan: string }[] }>
```

Kolom wajib: `tanggal`, `provinsi`, `komoditas`, `harga`. Kolom `pasar` opsional; kosong berarti harga tingkat provinsi (`pasar_id` null). Nama dicocokkan seperti kelola. Baris tidak valid tetap tampil beserta alasannya dan tidak ikut disimpan. Baris yang mengulang kunci yang sama di file juga ditandai. Contoh CSV memakai nama dan harga dari `src/mocks/harga.ts`.

## Login (`src/lib/auth.ts`)

```ts
const { status, peran, email, nama, masuk, keluar } = useAuth()
// status: 'memuat' | 'keluar' | 'masuk'
// peran: 'admin' | 'petugas' | null  (null = login tapi belum punya profil)
// masuk(email, password): Promise<string | null>  (null = berhasil, string = pesan error siap tampil)
```

- `AuthProvider` (`src/components/AuthProvider.tsx`) membungkus aplikasi di `App.tsx` dan membaca peran dari tabel `profil`.
- Halaman yang butuh login dibungkus route `<RuteTerlindung />` (login + punya profil) atau `<RuteTerlindung peran="admin" />` di `App.tsx`. Halaman di dalamnya tidak perlu memeriksa login lagi.
- Tanpa `.env`, halaman login menjelaskan Supabase belum diatur; tidak ada jalan pintas login. Untuk mencoba `/input` atau `/kelola` di lokal, minta admin membuatkan akun petugas.
- Di test, bungkus dengan `<AuthContext.Provider value={{ ...authKeluar, status: 'masuk', peran: 'petugas' }}>` (contoh di `src/components/auth.test.tsx`).

## Fallback mock (`src/mocks/harga.ts`)

Saat `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` kosong, `api.ts` mengembalikan data dari mock dengan urutan dan filter yang sama seperti Supabase. Nama komoditas dan kode/nama provinsi di mock sama dengan `supabase/seed.sql` (dijaga oleh `supabase/tests/seed.test.ts`). Mock memuat 5 komoditas pokok, 5 provinsi contoh, dan 7 hari `hargaHarian`. Mock adalah data contoh; jangan dipakai sebagai angka laporan asli.

## Format (`src/lib/format.ts`)

```ts
export function formatRupiah(nilai: number): string
export function formatPersen(nilai: number): string   // nilai mutlak, satu desimal, contoh `2,1%`
export function formatTanggal(iso: string): string    // `2026-12-13` menjadi `13 Des 2026`
```

Memformat angka ke Rupiah tanpa desimal, contoh `Rp 13.500`. Tanda naik atau turun tidak ditulis di `formatPersen`; layar yang menambah panah.

## Ringkasan harga (`src/lib/ringkasan.ts`)

```ts
rataRata(nilai: number[]): number | null                 // dibulatkan ke rupiah; null jika kosong
persenPerubahan(sekarang: number, sebelumnya: number | null): number | null
susunRingkasan(komoditas, harga): RingkasanHari | null
```

`susunRingkasan` memakai hanya baris `pasar_id === null` (rata-rata tingkat provinsi). Tanggal yang dipakai adalah tanggal terakhir yang ada di data, lalu dibanding tanggal sebelumnya yang juga ada. Harga pasar tidak masuk hitungan. Hasil `null` berarti belum ada harga provinsi.

## Tabel harga provinsi (`src/lib/harga-provinsi.ts`)

- Halaman `/provinsi` mengirim `pasarId: null` dan batas tanggal inklusif dari `batasTanggalHargaProvinsi(tanggalAkhir)` ke `getHarga`. Fungsi `tanggalAcuanHarga(tersedia, sekarang)` memakai hari ini menurut WIT untuk Supabase, atau tanggal terakhir di dataset contoh. Catatan di luar periode 90 hari tidak ditampilkan.

- `buatBarisHargaProvinsi(daftarProvinsi, hargaHarian)` memilih catatan terbaru per pasangan provinsi dan komoditas. Catatan pasar diabaikan. Harga yang belum tercatat tidak memiliki entri.
- `cariHargaProvinsi(baris, kataKunci)` mencari potongan nama provinsi dan mengabaikan kapitalisasi serta spasi di tepi kata kunci.
- `urutkanHargaProvinsi(baris, { kolom, arah })` mengembalikan salinan baris terurut. Kolom berupa `'provinsi'` atau ID komoditas. Arah berupa `'ascending'` atau `'descending'`. Harga kosong selalu di akhir.
- `rentangHargaProvinsi(baris)` mengembalikan harga terendah dan tertinggi per ID komoditas. Halaman menghitung rentang dari seluruh provinsi sebelum pencarian.
- Ikon sortir SVG `arrow-up`, `arrow-down`, dan `arrow-up-down` diadaptasi dari [Lucide](https://github.com/lucide-icons/lucide/tree/800d7ece06c5849706e449a2de95437cdc769bf8/icons). Lisensi disalin ke `public/lucide-LICENSE.txt`.

## Detail komoditas (`src/lib/detail-komoditas.ts`)

- `bacaIdKomoditas(nilai)` menerima ID bilangan bulat positif yang aman ditampung sebagai `number`. ID lain menghasilkan `null`.
- `ringkasHargaKomoditas(komoditasId, daftarProvinsi, hargaHarian)` memakai satu tanggal terbaru dari catatan tingkat provinsi untuk komoditas tersebut. Rata-rata nasional dibulatkan ke Rupiah. Nilai tertinggi dan terendah mencakup semua provinsi yang seri. Baris provinsi tanpa harga pada tanggal itu bernilai `null`.
- Detail komoditas memakai periode inklusif 90 hari dengan acuan WIT yang sama dengan halaman provinsi. Query harga mengirim `komoditasId`, `pasarId: null`, dan kedua batas tanggal.

## Ekspor harga (`src/lib/ekspor-csv.ts`)

- `buatCsvHarga(baris)` menerima daftar `BarisEksporHarga` dengan kolom `tanggal,provinsi,komoditas,harga` dalam urutan tersebut. CSV menggunakan UTF-8 tanpa BOM, pemisah koma, dan akhir baris CRLF. Tanggal memakai `YYYY-MM-DD` dan harga adalah angka rupiah tanpa pemisah ribuan.
- Nama yang berisi koma, kutip, atau baris baru diapit kutip ganda. Kutip di dalam nama digandakan. Nama dengan awalan yang dapat dibaca sebagai formula spreadsheet diberi apostrof untuk menandainya sebagai teks.
- Tabel Provinsi mengekspor satu rekaman per sel berharga sesuai hasil pencarian dan urutan tabel, memakai tanggal masing-masing catatan. Detail Komoditas memakai tanggal laporan dan urutan provinsi pada tabel detail. Kedua halaman melewati entri tanpa harga.

## Peta harga provinsi (`src/lib/skala-harga.ts`)

- `buatSkalaHarga(terendah, tertinggi)` membagi rentang Rupiah bulat menjadi maksimal lima kelas inklusif. Jika semua harga sama, hasilnya satu kelas berwarna tengah.
- `warnaHarga(harga, skala)` mengembalikan warna kelas yang sesuai. Harga yang kosong atau di luar rentang memakai warna netral.
- `warnaGarisHarga(warna)` memilih token garis terang pada kelas tergelap, dan token garis gelap pada kelas lain serta wilayah tanpa harga.
- Peta memakai catatan terbaru yang sama dengan tabel untuk komoditas terpilih. Kode BPS menghubungkan harga ke geometri, dan provinsi yang tidak memiliki catatan tetap terlihat.
- Geometri tampilan `src/pages/peta-indonesia.json` berasal dari [GeoJSON Indonesia 38 Provinsi, revisi 486e89c](https://github.com/ardian28/GeoJson-Indonesia-38-Provinsi/tree/486e89ca57c9f9910991dbf00afca26297b3baa3). Lisensi MIT upstream disalin ke `public/peta-indonesia-LICENSE.txt`. Koordinat lintang dan bujur diproyeksikan secara equirectangular ke bidang tampilan dan dibulatkan ke 0,1 unit SVG. Nama wilayah dipadankan dengan kode BPS pada `supabase/seed.sql`, termasuk provinsi hasil pemekaran Papua. Geometri ini untuk visualisasi harga.

## Grafik tren harga (`src/lib/grafik.ts`)

- `pilihTick(tanggal: string[], maksimal = 7): string[]` mengembalikan paling banyak tujuh tanggal yang tersebar merata untuk label sumbu. Jika tanggal melebihi batas, tanggal pertama dan terakhir tetap disertakan.
- `susunSeriGrafik(daftar, harga)` membuat satu seri per komoditas dari rata-rata harga tingkat provinsi (`pasar_id === null`) pada setiap tanggal.
- Titik seri berisi tanggal `YYYY-MM-DD` dan harga Rupiah integer; catatan pasar diabaikan.

## Filter dashboard (`src/lib/filter-harga.ts`)

- `bacaFilterHarga(parameter)` membaca `komoditas`, `provinsi`, `mulai`, dan `sampai` dari query URL, mengabaikan nilai yang tidak sah.
- `filterUntukApi(filter)` menerjemahkan filter URL ke `HargaFilter` dan membatasi data ke harga tingkat provinsi.
- `rentangTanggalValid(filter)` memastikan tanggal mulai tidak melewati tanggal akhir.
- `ubahQueryFilter(parameter, filter)` memperbarui parameter filter sambil mempertahankan parameter URL lain.

## Deteksi lonjakan (`src/lib/lonjakan.ts`)

```ts
geserHari(tanggal: string, hari: number): string
tanggalPembandingLonjakan(harga, tanggal, jendelaHari = 7): string | null
deteksiLonjakan(harga, { batasPersen = 10, jendelaHari = 7 }): HasilLonjakan
bacaBatasKenaikan(teks: string): { ok: true, nilai: number } | { ok: false, pesan: string }
```

Hanya baris `pasar_id === null`. Tanggal acuan adalah tanggal terakhir di data. Pembanding adalah harga pada tanggal acuan dikurangi `jendelaHari`; jika tanggal itu tidak ada, dipakai tanggal paling awal di jendela tersebut. Jika jarak pembanding kurang dari 5 hari, lonjakan tidak ditampilkan. Lonjakan jika kenaikan **lebih besar** dari batas (default 10%). Rata-rata nasional memakai `rataRata` dari ringkasan, hanya dari provinsi yang punya harga di tanggal acuan **dan** tanggal pembanding, supaya provinsi yang baru atau berhenti melapor tidak memicu lonjakan palsu. Banner dashboard memakai `HasilLonjakan.komoditas`; tabel memakai `HasilLonjakan.provinsi`. Query peringatan selalu mengirim `pasarId: null` dan jendela 7 hari sampai tanggal akhir filter, atau sampai `tanggalAcuanHarga` bila filter tidak punya tanggal akhir.

## Aturan pemakaian

- Harga selalu `number` rupiah; tanggal string `YYYY-MM-DD`.
- Logika murni (rata-rata, perubahan persen, sort, pencarian, skala warna, CSV, validasi, deteksi lonjakan) hidup di `src/lib/` dengan unit test.
- Komponen layar tidak membaca database langsung; selalu lewat `api.ts`.
