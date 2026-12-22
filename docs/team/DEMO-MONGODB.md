# Demo UAS: website lokal membaca MongoDB

Branch: `cursor/mongodb-sejuta-dokumen-df9f`

Website online `https://hpn-monitor.vercel.app` tetap memakai Supabase. Harga PIHPS hanya muncul di `npm run dev` pada laptop yang MongoDB-nya sudah diisi.

Jangan jalankan `database/mongodb/import-1m.ps1` atau `import-1m.sh`. Skrip itu mengisi data simulasi.

## Siapkan laptop

Di folder `hpn-monitor` yang sudah ada:

```powershell
git fetch origin
git checkout cursor/mongodb-sejuta-dokumen-df9f
git pull
npm install
Copy-Item .env.example .env
```

File `.env` harus berisi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Tanpa itu, harga MongoDB tetap tampil, tetapi login petugas dan admin tidak bisa dipakai.

Minta berkas `hpn_monitor-mongodb.zip` dari Mangdee. Ekstrak, lalu impor:

```powershell
mongoimport --uri mongodb://127.0.0.1:27017 --db hpn_monitor --collection harga_harian --file harga_harian.json --drop
```

Jumlah dokumen `harga_harian` harus 1564381. Sumber setiap dokumen: `PIHPS Bank Indonesia`.

## Jalankan

```powershell
Start-Service MongoDB
npm run dev
```

Buka `http://localhost:5173`.

Pengguna melihat harga tanpa login. Petugas dan admin masuk di `/login`. Akun demo:

- Admin: `mangde@gmail.com`
- Petugas: `satria@gmail.com`, `juli@gmail.com`, `kesava@gmail.com`

Password tidak ditulis di repo. Minta ke Mangdee.

Di Compass, filter yang sama dengan laporan:

```json
{ "tanggal": "2026-12-15", "provinsi": "DKI Jakarta" }
```

Beras Kualitas Medium I pada tanggal itu Rp17150.
