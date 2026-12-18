-- Data master awal. Aman dijalankan ulang: baris yang sudah ada dilewati.
-- Tidak berisi harga; harga diisi petugas lewat /input atau import CSV.

-- 38 provinsi, kode wilayah BPS
insert into public.provinsi (kode, nama) values
  ('11', 'Aceh'),
  ('12', 'Sumatera Utara'),
  ('13', 'Sumatera Barat'),
  ('14', 'Riau'),
  ('15', 'Jambi'),
  ('16', 'Sumatera Selatan'),
  ('17', 'Bengkulu'),
  ('18', 'Lampung'),
  ('19', 'Kepulauan Bangka Belitung'),
  ('21', 'Kepulauan Riau'),
  ('31', 'DKI Jakarta'),
  ('32', 'Jawa Barat'),
  ('33', 'Jawa Tengah'),
  ('34', 'DI Yogyakarta'),
  ('35', 'Jawa Timur'),
  ('36', 'Banten'),
  ('51', 'Bali'),
  ('52', 'Nusa Tenggara Barat'),
  ('53', 'Nusa Tenggara Timur'),
  ('61', 'Kalimantan Barat'),
  ('62', 'Kalimantan Tengah'),
  ('63', 'Kalimantan Selatan'),
  ('64', 'Kalimantan Timur'),
  ('65', 'Kalimantan Utara'),
  ('71', 'Sulawesi Utara'),
  ('72', 'Sulawesi Tengah'),
  ('73', 'Sulawesi Selatan'),
  ('74', 'Sulawesi Tenggara'),
  ('75', 'Gorontalo'),
  ('76', 'Sulawesi Barat'),
  ('81', 'Maluku'),
  ('82', 'Maluku Utara'),
  ('91', 'Papua Barat'),
  ('92', 'Papua Barat Daya'),
  ('94', 'Papua'),
  ('95', 'Papua Selatan'),
  ('96', 'Papua Tengah'),
  ('97', 'Papua Pegunungan')
on conflict do nothing;

-- Komoditas pokok yang dipantau harga eceran nasional
insert into public.komoditas (nama, satuan) values
  ('Beras Premium', 'kg'),
  ('Beras Medium', 'kg'),
  ('Kedelai Biji Kering', 'kg'),
  ('Bawang Merah', 'kg'),
  ('Bawang Putih Bonggol', 'kg'),
  ('Cabai Merah Keriting', 'kg'),
  ('Cabai Rawit Merah', 'kg'),
  ('Daging Sapi Murni', 'kg'),
  ('Daging Ayam Ras', 'kg'),
  ('Telur Ayam Ras', 'kg'),
  ('Gula Pasir', 'kg'),
  ('Minyak Goreng Curah', 'liter'),
  ('Tepung Terigu', 'kg')
on conflict do nothing;
