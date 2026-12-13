# DESIGN.md: HPN Monitor

Arah desain untuk semua tampilan. Dibaca bersama `.agents/skills/antislop/` (filter) dan `.agents/skills/ui-ux-pro-max/` (referensi). Status: **draf admin**, ubah lewat PR `admin-chore`.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

## Design Read

> Dashboard data publik untuk warga, petugas pasar, dan pengambil kebijakan, dengan bahasa visual layanan publik yang tenang (acuan rasa: GOV.UK, papan harga pasar), dial ENERGY 1 / RHYTHM 2 / MOTION 1.

- **ENERGY 1**: orang datang untuk mencari angka, bukan untuk terkesan. Tidak ada hero besar, ilustrasi, atau slogan.
- **RHYTHM 2**: dashboard boleh mencampur strip ringkasan, grafik, tabel, dan peta, tapi tiap halaman punya pola yang konsisten. Bukan grid kartu seragam dari atas sampai bawah.
- **MOTION 1**: hanya hover, fokus, dan transisi 150 ms. Tanpa scroll reveal, parallax, atau animasi angka berjalan. Hormati `prefers-reduced-motion`.

## Identitas

- **Karakter**: jujur, jelas, bisa dipercaya. Seperti papan harga di pasar yang ditulis rapi oleh petugas: angkanya besar, satuannya jelas, perubahannya langsung terlihat.
- **Bukan**: startup SaaS, aplikasi fintech, dashboard kripto. Tidak ada gradien, glow, glassmorphism, atau warna neon.
- **Tes identitas**: kalau logo diganti, halaman harus tetap terasa seperti "papan harga pangan Indonesia", bukan template admin panel.

## Motif identitas: label harga

Satu pola yang diulang di semua tempat harga muncul (dashboard, tabel, detail, peta):

```
Beras Medium
Rp13.500 /kg      ▲ 2,1%
─────── (garis kunyit di bawah harga hari ini)
```

- Harga memakai angka tabular, tebal, ukuran paling besar di bloknya.
- Satuan (`/kg`, `/liter`) kecil dan abu, menempel di harga.
- Perubahan selalu panah + tanda + persen (`▲ 2,1%`, `▼ 0,8%`, `= 0%`), tidak pernah hanya warna.
- Garis bawah kunyit tipis (2px) hanya untuk "harga hari ini". Ini satu-satunya aksen.

## Palet

Latar hangat seperti kertas, tinta gelap, dan warna makna yang konsisten. Untuk harga pangan, **naik itu kabar buruk bagi warga** (merah) dan **turun itu kabar baik** (hijau).

| Token | Hex | Pakai untuk |
|---|---|---|
| `kertas` | `#FAF8F3` | latar halaman |
| `permukaan` | `#FFFFFF` | tabel, panel, form |
| `garis` | `#E4DFD3` | pemisah baris tabel, border panel (dekoratif) |
| `garis-tegas` | `#857F72` | border input, checkbox, tombol sekunder (kontras 3,7:1, syarat WCAG non-teks) |
| `tinta` | `#1B1F1D` | teks utama, angka harga |
| `tinta-redup` | `#5B605C` | teks sekunder, satuan, label sumbu |
| `nila` | `#1F3A5F` | tautan, tombol utama, focus ring, elemen interaktif |
| `kunyit` | `#C98A00` | aksen tunggal: garis harga hari ini, penanda item terpilih. **Bukan untuk teks** (kontras kurang) |
| `naik` | `#B3261E` | harga naik, peringatan lonjakan, error |
| `turun` | `#1E7A46` | harga turun, pesan sukses |
| `stabil` | `#6B6F6C` | perubahan 0% |

Kontras teks di atas `kertas` (sudah dihitung): `tinta` 15,7 · `nila` 10,8 · `naik` 6,2 · `tinta-redup` 6,1 · `turun` 5,0 · `stabil` 4,8. Semua lolos WCAG AA.

Skala peta dan heatmap (harga rendah ke tinggi), satu rona, bukan pelangi: `#FBF1D9`, `#F3D38E`, `#E0A43C`, `#C26A1F`, `#8E3A12`.

Grafik garis multi-komoditas: maksimal 5 garis sekaligus, warna dari `nila`, `#8E3A12`, `#1E7A46`, `#6A4C93`, `#5B605C`. Komoditas yang dipilih tebal, sisanya tipis dan redup.

## Tipografi

- **Plus Jakarta Sans** (Google Fonts) untuk semua teks. Alasan: font open source yang dirancang untuk identitas kota Jakarta, jadi karakternya lokal tanpa terasa dekoratif.
- Angka harga dan tabel: `font-variant-numeric: tabular-nums` supaya digit sejajar di kolom.
- Skala: 14 (label, sel tabel padat), 16 (teks dasar), 20 (judul blok), 28 (judul halaman), 36 (harga utama di label harga). Berat 400, 600, 700 saja.
- Format: `Rp13.500`, `2,1%`, `13 Des 2026` (lewat `src/lib/format.ts`). Tanpa desimal pada rupiah.

## Tata letak

- Lebar konten maksimal 1200px, padding 16px (mobile) / 32px (desktop).
- Tabel adalah komponen utama, bukan kartu. Kartu hanya untuk strip ringkasan di dashboard (maksimal satu baris).
- Satu fokus per layar: di dashboard itu strip label harga; di halaman provinsi itu tabel; di detail komoditas itu label harga besar.
- Mobile dulu untuk halaman input (petugas di pasar memakai HP). Target sentuh minimal 44x44px.

## Komponen

- **Tombol utama**: latar `nila`, teks putih, sudut 6px. Satu tombol utama per layar.
- **Tombol sekunder**: border `garis-tegas`, teks `tinta`.
- **Tabel**: header lengket, baris bergaris `garis`, angka rata kanan, baris hover `kertas`.
- **Form**: border `garis-tegas`, label di atas field, pesan error `naik` di bawah field dengan kalimat yang menjelaskan cara memperbaiki.
- **Ikon**: SVG (Lucide). Tidak ada emoji sebagai ikon.
- **Focus**: ring 3px `nila` dengan offset 2px di semua elemen interaktif.

## Suara teks

- Bahasa Indonesia baku yang ramah dan pendek. Sapaan "kamu" tidak dipakai; tulis netral ("Pilih komoditas").
- Judul menyebut isi, bukan slogan: "Harga hari ini", bukan "Pantau Harga dengan Mudah!".
- Empty state menjelaskan apa yang terjadi dan langkah berikutnya: "Belum ada data harga untuk Bali pada 13 Des 2026. Coba tanggal lain."
- Sebut sumber dan waktu data di setiap tampilan angka: "Data per 13 Des 2026, 09.00 WIB".

## Token Tailwind (dipasang di tiket #5)

```css
@import 'tailwindcss';
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap');

@theme {
  --font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
  --color-kertas: #faf8f3;
  --color-permukaan: #ffffff;
  --color-garis: #e4dfd3;
  --color-garis-tegas: #857f72;
  --color-tinta: #1b1f1d;
  --color-tinta-redup: #5b605c;
  --color-nila: #1f3a5f;
  --color-kunyit: #c98a00;
  --color-naik: #b3261e;
  --color-turun: #1e7a46;
  --color-stabil: #6b6f6c;
}
```
