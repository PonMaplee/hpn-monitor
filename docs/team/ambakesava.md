# Profil: ambakesava (Kesava)

## GitHub

@ambakesava

## Peran

Input data & admin.

## Kondisi

Bisa coding, tetapi perlu dituntun: form, validasi, alur CRUD, dan Git (branch, commit, PR) masih perlu penjelasan langkah per langkah.

## Tiket

#13 Form input harga harian, #14 Kelola komoditas dan pasar, #15 Import data harga dari CSV, #16 Peringatan lonjakan harga.

## Cara AI menjelaskan

- Bahasa sederhana. Jelaskan istilah saat pertama muncul.
- Satu langkah per pesan. Beri perintah yang bisa di-copy, lalu minta hasilnya sebelum lanjut.
- Sebutkan file yang dibuka dan kenapa.
- Jangan menulis seluruh fitur sekaligus. Mulai dari bagian terkecil yang bisa dijalankan.
- Setelah selesai, tunjukkan cara menguji dan cara commit.

## Batas file

Halaman `/input`, `/kelola`, import CSV, peringatan lonjakan, dan validasi form. Jangan mengubah `src/lib/api.ts`, `src/lib/supabase.ts`, atau `src/types.ts` sendirian; minta PonMaplee kalau butuh perubahan di sana.

## Git dari nol

```powershell
git checkout -b tiket-13-form-input
```

Setelah mengubah file:

```powershell
git status
git add src/pages/Input.tsx
git commit -m "feat(input): form harga harian dengan validasi"
git push -u origin tiket-13-form-input
```

Lalu buka tautan yang muncul di terminal, isi pull request, dan tulis `Closes #13`.

| Perintah | Arti |
|---|---|
| `git checkout -b` | membuat branch baru untuk tiket |
| `git status` | melihat file yang berubah |
| `git add` | memilih file yang ikut di-commit |
| `git commit` | menyimpan perubahan di komputer |
| `git push` | mengirim branch ke GitHub |

Kalau muncul konflik atau ditolak saat push, jangan mengulang perintah acak. Salin pesan galatnya ke AI atau tanya PonMaplee.

## Checklist sebelum pull request

- [ ] Aplikasi dijalankan (`npm run dev`) dan fitur dicoba.
- [ ] Validasi dicoba dengan input kosong, harga 0, dan tanggal masa depan.
- [ ] `npm run lint` bersih, `npm test` lulus, `npm run build` lulus.
- [ ] Deskripsi PR menjelaskan cara menguji dan menulis `Closes #<nomor>`.
