# HPN Monitor — Monitoring Harga Pangan Nasional

Aplikasi web untuk memantau harga pangan di seluruh provinsi Indonesia.

- Frontend: React + Vite + TypeScript + Tailwind
- Database & Auth: Supabase
- Test: Vitest + Testing Library

## Menjalankan

```bash
npm install
cp .env.example .env   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

Selama Supabase belum siap, pakai data contoh di `src/mocks/harga.ts`.

## Cek sebelum buka PR

```bash
npm run lint
npm test
npm run build
```

## Dokumen

| Dokumen | Isi |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Lingkup, peran pengguna, aturan bisnis |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Tabel, relasi, dan RLS |
| [docs/CONTRACT.md](docs/CONTRACT.md) | Tipe dan fungsi akses data |
| [docs/TESTING.md](docs/TESTING.md) | Daftar uji dan checklist |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Alasan keputusan teknis |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Struktur folder dan alur data |
| [docs/BACKLOG.md](docs/BACKLOG.md) | 16 tiket dan ketergantungan |
| [docs/team/START-HERE.md](docs/team/START-HERE.md) | Langkah pertama untuk manusia & AI |
| [docs/team/AI-GUIDE.md](docs/team/AI-GUIDE.md) | Panduan AI per anggota |
| [docs/team/REVIEW-GATE.md](docs/team/REVIEW-GATE.md) | Alur review PR otomatis |

## Cara kerja tim

Baca [CONTRIBUTING.md](CONTRIBUTING.md): satu orang satu tiket aktif, tiket di-assign admin, setiap PR direview bot lalu dikonfirmasi admin.
