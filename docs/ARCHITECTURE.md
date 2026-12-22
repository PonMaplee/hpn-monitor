# ARCHITECTURE: HPN Monitor

Aplikasi single-page (SPA) React + Vite. Data harga dibaca dari Supabase, dengan fallback ke mock selama backend belum siap.

## Alur data

```text
Komponen layar  →  src/lib/api.ts  →  Supabase (Postgres)
                        │
                        └─ fallback ke src/mocks/harga.ts (env kosong)
```

Komponen layar tidak memanggil `src/lib/supabase.ts` langsung. Semua akses data lewat `src/lib/api.ts`, yang memutuskan memakai Supabase atau mock.

## Struktur folder (usulan)

```text
src/
  main.tsx           titik masuk React
  App.tsx            routing (react-router)
  components/        komponen bersama: Layout, navbar, kartu, badge
  pages/             satu file per halaman
  lib/               api.ts, supabase.ts, format.ts, logika murni
  mocks/             data contoh (harga.ts)
  types.ts           tipe bersama
  test/              setup test
```

Catatan: struktur ini target, bukan kondisi awal. Halaman dibangun bertahap lewat tiket; folder `pages/` dan `components/` dibuat saat tiket terkait dikerjakan.

## Routing

| Route | Halaman | Akses | Tiket |
|---|---|---|---|
| `/` | Dashboard | publik | #6 |
| `/provinsi` | Tabel + peta per provinsi | publik | #9, #10 |
| `/komoditas/:id` | Detail komoditas | publik | #11 |
| `/login` | Login Supabase Auth | publik | #3 |
| `/input` | Form input harga | login | #13 |
| `/kelola` | Kelola komoditas & pasar | login | #14 |
| `*` | Halaman 404 | publik | #5 |

## Database dan RLS

Empat tabel: `komoditas`, `provinsi`, `pasar`, `harga_harian`. Publik hanya `SELECT`, tulis hanya user login. Detail ada di `docs/DATA-MODEL.md`.

Demo Big Data memakai MongoDB lokal terpisah (`database/mongodb/`, database `hpn_monitor`, 1.000.000 dokumen harga simulasi). Layar tidak memanggil MongoDB.

## Deploy

Vercel. SPA routing butuh rewrite supaya refresh di route dalam tetap jalan. Konfigurasi dan link deploy dicatat di `README.md` pada tiket #4.

## CI dan review

- `ci.yml`: `npm ci`, `npm run lint`, `npm test`, `npm run build`.
- `guard-pr.yml`: memastikan PR menautkan tiket milik pembuat PR dan tidak `blocked`.
- `guard-assign.yml` (Guard Tiket): hanya admin yang boleh assign/label/close tiket.
- `assign-tickets.yml`: assign tiket otomatis dari `[login]` di judul.
- Bot reviewer: mereview acceptance checklist, lalu merge setelah admin approve.

Detail alur review ada di `docs/team/REVIEW-GATE.md`.
