# DATA-MODEL: HPN Monitor

> Status: **kerangka**. Kolom detail dan aturan RLS diberi tanda `TODO` dan diselesaikan di tiket #1 (PonMaplee). Jangan menganggap dokumen ini final sampai TODO-nya dihapus.

Database Supabase (Postgres). Empat tabel inti:

```
komoditas 1 ────────────┐
provinsi  1 ────┐       │
pasar     N ── provinsi │
harga_harian ── komoditas + provinsi + pasar
```

## Tabel

### komoditas

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | int | primary key |
| `nama` | text | nama komoditas, unik — TODO: aturan duplikat |
| `satuan` | text | mis. `kg`, `liter` |

TODO: kolom tambahan (kategori, deskripsi) bila dibutuhkan.

### provinsi

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | int | primary key |
| `nama` | text | nama provinsi, unik |

TODO: kolom tambahan (koordinat, kode wilayah) bila dibutuhkan peta.

### pasar

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | int | primary key |
| `nama` | text | nama pasar |
| `provinsi_id` | int | foreign key → `provinsi.id` |

TODO: kolom tambahan (kota, alamat).

### harga_harian

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | int | primary key |
| `komoditas_id` | int | foreign key → `komoditas.id` |
| `provinsi_id` | int | foreign key → `provinsi.id` |
| `pasar_id` | int | foreign key → `pasar.id` — TODO: konfirmasi wajib atau opsional |
| `tanggal` | date | tanggal pencatatan |
| `harga` | int | harga dalam rupiah, `> 0` |

TODO: indeks untuk query per komoditas + rentang tanggal; constraint unik (satu harga per komoditas+pasar+tanggal).

## Relasi

- `pasar` milik satu `provinsi`.
- `harga_harian` menunjuk satu `komoditas`, satu `provinsi`, dan satu `pasar`.
- Agregasi (rata-rata nasional, harga tertinggi/terendah per provinsi) dihitung dari `harga_harian`.

## RLS (Row Level Security)

TODO — selesaikan di tiket #1:

- Publik (anon): hanya `SELECT`.
- User login (petugas/admin): boleh `INSERT` dan `UPDATE` di `harga_harian`, `komoditas`, `pasar`.
- Kebijakan `DELETE` dan peran `admin` vs `petugas` belum ditentukan.

## Tipe TypeScript

Tipe awal ada di `src/types.ts`: `Komoditas`, `Provinsi`, `HargaHarian`. Tipe `Pasar` belum ada — TODO, ditambahkan di tiket #1. Kontrak tipe dan fungsi ada di `docs/CONTRACT.md`.
