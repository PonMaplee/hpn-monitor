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
```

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

Di Compass, filter yang sama dengan laporan:

```json
{ "tanggal": "2026-12-15", "provinsi": "DKI Jakarta" }
```

Beras Kualitas Medium I pada tanggal itu Rp17150.
