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

## Cara kerja tim

Baca [CONTRIBUTING.md](CONTRIBUTING.md): satu orang satu tiket aktif, tiket di-assign admin, setiap PR direview bot lalu dikonfirmasi admin.
