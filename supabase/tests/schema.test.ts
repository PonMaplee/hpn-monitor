// @vitest-environment node
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const ADMIN = '00000000-0000-0000-0000-00000000000a'
const PETUGAS = '00000000-0000-0000-0000-00000000000b'
const TANPA_PROFIL = '00000000-0000-0000-0000-00000000000c'

const folderMigrasi = join(import.meta.dirname, '..', 'migrations')
const db = new PGlite()

type Peran = 'anon' | 'authenticated'

async function sebagai(peran: Peran, uid: string | null, sql: string) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ''])
  await db.exec(`set role ${peran}`)
  try {
    return await db.query<Record<string, unknown>>(sql)
  } finally {
    await db.exec('reset role')
  }
}

const tambahHargaSebagai = (peran: Peran, uid: string | null, nilai: string) =>
  sebagai(peran, uid, `insert into public.harga_harian (komoditas_id, provinsi_id, pasar_id, tanggal, harga) values ${nilai}`)

const tambahHarga = (nilai: string) => tambahHargaSebagai('authenticated', ADMIN, nilai)

beforeAll(async () => {
  // Stub minimal dari role dan schema auth yang disediakan Supabase
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant execute on function auth.uid() to anon, authenticated;
  `)
  for (const file of readdirSync(folderMigrasi).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(folderMigrasi, file), 'utf8'))
  }
  await db.exec(`
    insert into auth.users values ('${ADMIN}'), ('${PETUGAS}'), ('${TANPA_PROFIL}');
    insert into public.profil (user_id, nama, peran) values ('${ADMIN}', 'Admin', 'admin'), ('${PETUGAS}', 'Petugas', 'petugas');
    insert into public.provinsi (id, kode, nama) values (1, '31', 'DKI Jakarta'), (2, '32', 'Jawa Barat');
    insert into public.komoditas (id, nama, satuan) values (1, 'Beras Medium', 'kg');
    insert into public.pasar (id, nama, provinsi_id) values (1, 'Pasar Uji A', 1), (2, 'Pasar Uji B', 2);
    select setval(pg_get_serial_sequence('public.komoditas', 'id'), 1);
  `)
}, 30_000)

describe('RLS publik (anon)', () => {
  it('bisa membaca komoditas, provinsi, pasar, dan harga', async () => {
    for (const tabel of ['komoditas', 'provinsi', 'pasar', 'harga_harian']) {
      await expect(sebagai('anon', null, `select * from public.${tabel}`)).resolves.toBeDefined()
    }
  })

  it('tidak bisa menulis atau membaca profil', async () => {
    await expect(sebagai('anon', null, "insert into public.komoditas (nama, satuan) values ('Gula', 'kg')")).rejects.toThrow()
    await expect(tambahHargaSebagai('anon', null, "(1, 1, null, '2026-12-01', 13000)")).rejects.toThrow()
    await expect(sebagai('anon', null, 'select * from public.profil')).rejects.toThrow()
  })
})

describe('RLS user login', () => {
  it('akun tanpa profil tidak bisa menulis harga', async () => {
    await expect(tambahHargaSebagai('authenticated', TANPA_PROFIL, "(1, 1, null, '2026-12-01', 13000)")).rejects.toThrow()
  })

  it('petugas bisa menambah dan mengubah harga, dibuat_oleh diisi dari sesi', async () => {
    const r = await sebagai(
      'authenticated',
      PETUGAS,
      `insert into public.harga_harian (komoditas_id, provinsi_id, pasar_id, tanggal, harga, dibuat_oleh)
       values (1, 1, 1, '2026-12-01', 13000, '${ADMIN}') returning dibuat_oleh`,
    )
    expect(r.rows[0].dibuat_oleh).toBe(PETUGAS)
    const ubah = await sebagai('authenticated', PETUGAS, "update public.harga_harian set harga = 13200 where tanggal = '2026-12-01'")
    expect(ubah.affectedRows).toBe(1)
  })

  it('petugas tidak bisa menghapus harga, mengelola komoditas, atau menaikkan perannya', async () => {
    const hapus = await sebagai('authenticated', PETUGAS, "delete from public.harga_harian where tanggal = '2026-12-01'")
    expect(hapus.affectedRows).toBe(0)
    await expect(sebagai('authenticated', PETUGAS, "insert into public.komoditas (nama, satuan) values ('Gula', 'kg')")).rejects.toThrow()
    await expect(sebagai('authenticated', PETUGAS, "update public.profil set peran = 'admin'")).rejects.toThrow()
    const profil = await sebagai('authenticated', PETUGAS, 'select * from public.profil')
    expect(profil.rows).toHaveLength(1)
  })

  it('admin bisa mengelola komoditas, melihat semua profil, dan menghapus harga', async () => {
    await expect(sebagai('authenticated', ADMIN, "insert into public.komoditas (nama, satuan) values ('Gula Pasir', 'kg')")).resolves.toBeDefined()
    expect((await sebagai('authenticated', ADMIN, 'select * from public.profil')).rows).toHaveLength(2)
    const hapus = await sebagai('authenticated', ADMIN, "delete from public.harga_harian where tanggal = '2026-12-01'")
    expect(hapus.affectedRows).toBe(1)
  })
})

describe('aturan data', () => {
  it('menolak harga 0 dan tanggal masa depan (patokan WIT)', async () => {
    await expect(tambahHarga("(1, 1, null, '2026-12-01', 0)")).rejects.toThrow()
    await expect(tambahHarga("(1, 1, null, (now() at time zone 'Asia/Jayapura')::date + 1, 13000)")).rejects.toThrow(/masa depan/)
    await expect(tambahHarga("(1, 1, null, (now() at time zone 'Asia/Jayapura')::date, 13000)")).resolves.toBeDefined()
  })

  it('menolak pasar dari provinsi lain', async () => {
    await expect(tambahHarga("(1, 1, 2, '2026-12-02', 13000)")).rejects.toThrow()
  })

  it('satu harga per komoditas, provinsi, pasar, dan tanggal', async () => {
    await expect(tambahHarga("(1, 1, null, '2026-12-03', 13000), (1, 1, null, '2026-12-03', 13100)")).rejects.toThrow()
    await expect(tambahHarga("(1, 1, null, '2026-12-04', 13000), (1, 1, 1, '2026-12-04', 13100)")).resolves.toBeDefined()
  })

  it('menolak nama komoditas kosong atau duplikat (beda huruf/spasi)', async () => {
    await expect(sebagai('authenticated', ADMIN, "insert into public.komoditas (nama, satuan) values (' beras medium ', 'kg')")).rejects.toThrow()
    await expect(sebagai('authenticated', ADMIN, "insert into public.komoditas (nama, satuan) values ('  ', 'kg')")).rejects.toThrow()
  })

  it('komoditas yang sudah punya harga tidak bisa dihapus', async () => {
    await expect(sebagai('authenticated', ADMIN, 'delete from public.komoditas where id = 1')).rejects.toThrow()
  })
})