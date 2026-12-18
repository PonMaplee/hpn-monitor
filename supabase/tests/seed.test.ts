// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { komoditas, provinsi } from '../../src/mocks/harga'
import { bacaSeed, buatDb } from './db'

let db: PGlite

const hitung = async (tabel: string) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from public.${tabel}`)).rows[0].n

beforeAll(async () => {
  db = await buatDb()
  await db.exec(bacaSeed())
}, 30_000)

describe('supabase/seed.sql', () => {
  it('mengisi 38 provinsi dengan kode BPS dua digit', async () => {
    expect(await hitung('provinsi')).toBe(38)
    const { rows } = await db.query<{ kode: string }>("select kode from public.provinsi where kode !~ '^[0-9]{2}$'")
    expect(rows).toHaveLength(0)
  })

  it('mengisi minimal 10 komoditas', async () => {
    expect(await hitung('komoditas')).toBeGreaterThanOrEqual(10)
  })

  it('tidak berisi data harga', async () => {
    expect(await hitung('harga_harian')).toBe(0)
  })

  it('aman dijalankan ulang', async () => {
    const provinsi = await hitung('provinsi')
    const komoditas = await hitung('komoditas')
    await db.exec(bacaSeed())
    expect(await hitung('provinsi')).toBe(provinsi)
    expect(await hitung('komoditas')).toBe(komoditas)
  })

  it('memuat semua komoditas dan provinsi yang dipakai mock, dengan kode yang sama', async () => {
    const komoditasSeed = new Set(
      (await db.query<{ nama: string }>('select nama from public.komoditas')).rows.map((r) => r.nama),
    )
    expect(komoditas.filter((k) => !komoditasSeed.has(k.nama))).toEqual([])

    const provinsiSeed = new Set(
      (await db.query<{ kode: string; nama: string }>('select kode, nama from public.provinsi')).rows.map(
        (r) => `${r.kode} ${r.nama}`,
      ),
    )
    expect(provinsi.filter((p) => !provinsiSeed.has(`${p.kode} ${p.nama}`))).toEqual([])
  })
})
