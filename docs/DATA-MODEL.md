# DATA-MODEL: HPN Monitor

Database Supabase (Postgres 17). Sumber kebenaran adalah file SQL di `supabase/migrations/`; dokumen ini ringkasannya. Perubahan schema hanya lewat migration baru dalam pull request, tidak pernah lewat dashboard Supabase.

```
provinsi 1 ──< pasar
provinsi 1 ──< harga_harian >── 1 komoditas
pasar    1 ──< harga_harian      (opsional, pasar harus di provinsi yang sama)
auth.users 1 ── 1 profil         (peran admin / petugas)
auth.users 1 ──< harga_harian    (dibuat_oleh, opsional)
```

## Tabel

Semua `id` bertipe `bigint` identity (di TypeScript `number`). Kolom audit `dibuat_pada` (`timestamptz`, default `now()`, ada di komoditas, pasar, harga_harian, profil) dan `harga_harian.dibuat_oleh` sengaja tidak dimasukkan ke tipe TypeScript dan tidak di-select oleh `api.ts`, karena tidak dipakai layar. Tambahkan ke tipe dan kolom select kalau nanti ada layar riwayat input.

### komoditas

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint | primary key |
| `nama` | text | wajib, tidak boleh kosong, unik tanpa membedakan huruf besar/kecil dan spasi tepi (`Beras Medium` = ` beras medium `) |
| `satuan` | text | wajib, mis. `kg`, `liter` |

### provinsi

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint | primary key |
| `kode` | char(2) | kode wilayah BPS dua digit (`31` = DKI Jakarta), unik. Dipakai untuk mencocokkan GeoJSON peta (tiket #10) |
| `nama` | text | wajib, unik tanpa membedakan huruf besar/kecil |

Diisi lewat `supabase/seed.sql`: 38 provinsi dengan kode BPS. Tidak ada yang bisa menulis provinsi dari aplikasi.

### pasar

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint | primary key |
| `nama` | text | wajib, unik per provinsi tanpa membedakan huruf besar/kecil |
| `provinsi_id` | bigint | wajib, foreign key ke `provinsi.id` |
| `kota` | text | opsional |

### harga_harian

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | bigint | primary key |
| `komoditas_id` | bigint | wajib, foreign key ke `komoditas.id` |
| `provinsi_id` | bigint | wajib, foreign key ke `provinsi.id` |
| `pasar_id` | bigint | **opsional**. `null` berarti harga rata-rata tingkat provinsi. Kalau diisi, pasar harus berada di `provinsi_id` yang sama (foreign key komposit ke `pasar (id, provinsi_id)`) |
| `tanggal` | date | wajib, tidak boleh di masa depan (BR-02) |
| `harga` | integer | wajib, rupiah, `> 0` (BR-01) |
| `dibuat_oleh` | uuid | diisi otomatis dari user yang login saat insert; nilai dari payload diabaikan dan tidak berubah saat update |

Satu harga per kombinasi `komoditas_id + provinsi_id + pasar_id + tanggal` (`unique nulls not distinct`, jadi harga tingkat provinsi juga hanya satu per hari). Kalau mau mengoreksi, `update` baris yang ada, jangan insert lagi.

"Masa depan" dihitung dengan tanggal zona WIT (`Asia/Jayapura`), zona paling timur, supaya petugas di Papua tidak ditolak saat tanggal UTC/WIB masih tertinggal. Validasi di form (tiket #13) sebaiknya memakai aturan yang sama.

Indeks: `(komoditas_id, tanggal)`, `(provinsi_id, tanggal)`, `(pasar_id)`.

### profil

| Kolom | Tipe | Aturan |
|---|---|---|
| `user_id` | uuid | primary key, foreign key ke `auth.users.id`, ikut terhapus bila user dihapus |
| `nama` | text | wajib |
| `peran` | enum `peran` | `admin` atau `petugas`, default `petugas` |

Akun yang berhasil login tapi tidak punya baris profil **tidak bisa menulis apa pun**. Jadi pendaftaran akun liar tidak memberi akses tulis.

## Relasi dan penghapusan

- `pasar` milik satu `provinsi`. `harga_harian` menunjuk satu `komoditas`, satu `provinsi`, dan nol atau satu `pasar`.
- `harga_harian.dibuat_oleh` menunjuk `auth.users.id` dengan `on delete set null`: menghapus akun petugas tidak menghapus harga yang pernah dia input.
- Semua foreign key ke data master memakai `on delete restrict`: komoditas, provinsi, atau pasar yang masih punya harga tidak bisa dihapus. Halaman kelola (tiket #14) harus menampilkan pesan yang jelas untuk kasus ini.
- Agregasi (rata-rata nasional, tertinggi/terendah per provinsi) dihitung dari `harga_harian`, tidak disimpan.

## RLS (Row Level Security)

RLS aktif di semua tabel. Fungsi `public.peran_saya()` mengembalikan peran user yang sedang login (atau `null`).

| Tabel | Publik (anon) | Login tanpa profil | Petugas | Admin |
|---|---|---|---|---|
| komoditas | baca | baca | baca | baca, tambah, ubah, hapus |
| provinsi | baca | baca | baca | baca |
| pasar | baca | baca | baca | baca, tambah, ubah, hapus |
| harga_harian | baca | baca | baca, tambah, ubah | baca, tambah, ubah, hapus |
| profil | tidak ada | profil sendiri | profil sendiri | semua profil |

Profil tidak bisa ditulis dari aplikasi. Admin mengelola akun di dashboard Supabase:

1. Authentication > Users > **Add user** (email + password). Matikan "Allow new users to sign up" di Authentication > Sign In / Providers.
2. Buka SQL editor, lalu jalankan:
   ```sql
   insert into public.profil (user_id, nama, peran)
   select id, 'Nama Petugas', 'petugas' from auth.users where email = 'petugas@contoh.id';
   ```

Ini mengisi data, bukan mengubah schema, jadi boleh lewat dashboard.

## Data awal (seed)

`supabase/seed.sql` berisi 38 provinsi dan 13 komoditas pokok, tanpa data harga. Aman dijalankan ulang (`on conflict do nothing`). Ke project Supabase, admin menjalankan (CLI v3 menargetkan database lokal kalau `--remote` tidak ditulis):

```powershell
supabase link --project-ref tgspcylmvtiemfgioywh   # sekali saja, minta password database
supabase db push --remote --dry-run                # cek migration yang akan dijalankan
supabase db push --remote --include-seed
```

Kalau seed tidak ikut terisi, tempel isi `supabase/seed.sql` ke SQL editor Supabase. Ini mengisi data, bukan mengubah schema.

## Pengujian

`supabase/tests/seed.test.ts` memastikan seed valid terhadap schema, bisa dijalankan ulang, dan cocok dengan mock. `supabase/tests/schema.test.ts` menjalankan semua migration di Postgres WASM (PGlite) dengan stub role `anon`/`authenticated` dan `auth.uid()`, lalu menguji tabel RLS di atas serta semua aturan data. Ikut jalan di `npm test` dan CI, tanpa Docker dan tanpa menyentuh database Supabase.

## Tipe TypeScript

`src/types.ts` memuat `Komoditas`, `Provinsi`, `Pasar`, `HargaHarian`, `Peran`, dan `Profil`, sesuai tabel di atas. Kontrak fungsi akses data ada di `docs/CONTRACT.md`.

## Salinan demo MongoDB

Skema di atas tetap sumber kebenaran aplikasi. Untuk demo Big Data ada database lokal `hpn_monitor` dengan collection bernama sama dan 1.000.000 dokumen `harga_harian`. Field, 38 provinsi (kode BPS), dan 13 komoditas mengikuti `supabase/seed.sql`. `harga` bilangan bulat minimal 1, setara `check (harga > 0)`. Tiap harga membawa `sumber: "data simulasi"`. Cara memuat ada di `database/mongodb/README.md`.
