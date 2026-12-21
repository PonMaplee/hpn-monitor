# HPN Monitor — Monitoring Harga Pangan Nasional

Aplikasi web untuk memantau harga pangan di seluruh provinsi Indonesia.

- Frontend: React + Vite + TypeScript + Tailwind
- Database & Auth: Supabase
- Test: Vitest + Testing Library

## Mulai cepat (anggota tim)

1. Terima undangan GitHub dan Supabase di email.
2. Clone dan buka di editor AI kamu:
   ```bash
   git clone https://github.com/PonMaplee/hpn-monitor.git
   ```
3. Bilang ke AI-mu:
   > Baca AGENTS.md dan docs/team/START-HERE.md. Aku `<username GitHub>`. Bantu aku mulai tiketku.

## Menjalankan manual

```bash
npm install
cp .env.example .env   # isi VITE_SUPABASE_ANON_KEY (lihat docs/team/START-HERE.md)
npm run dev
```

Kalau `.env` kosong, aplikasi memakai data contoh di `src/mocks/harga.ts`.

Dataset MongoDB 1 juta dokumen untuk demo Big Data ada di [database/mongodb/README.md](database/mongodb/README.md). Aplikasi web tidak membaca database itu.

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
| [DESIGN.md](DESIGN.md) | Arah desain: palet, font, motif label harga, dial antislop |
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
