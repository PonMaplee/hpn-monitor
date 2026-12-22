// @vitest-environment node
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import {
  INDEKS_HARGA,
  JUMLAH_DOKUMEN,
  JUMLAH_HARI,
  KOMODITAS,
  PROVINSI,
  SUMBER,
  TANGGAL_AKHIR,
  keNdjson,
  periksa,
  skemaHarga,
  teksSampelNdjson,
} from "./katalog.mjs"

const folder = dirname(fileURLToPath(import.meta.url))
const sql = readFileSync(join(folder, "../../supabase/seed.sql"), "utf8")

function pasangan(teks, pola) {
  return [...teks.matchAll(pola)].map((cocok) => [cocok[1], cocok[2]])
}

describe("katalog MongoDB selaras dengan seed Supabase", () => {
  const provinsiTeks = sql.slice(sql.indexOf("insert into public.provinsi"), sql.indexOf("insert into public.komoditas"))
  const komoditasTeks = sql.slice(sql.indexOf("insert into public.komoditas"))
  const provinsiSeed = pasangan(provinsiTeks, /\('(\d{2})', '([^']+)'\)/g)
  const komoditasSeed = pasangan(komoditasTeks, /\('([^']+)', '(kg|liter)'\)/g)

  it("memuat 38 provinsi dengan kode BPS dan id urutan seed", () => {
    expect(provinsiSeed).toHaveLength(38)
    expect(PROVINSI.map((p) => [p.kode, p.nama])).toEqual(provinsiSeed)
    expect(PROVINSI.map((p) => p.id)).toEqual(PROVINSI.map((_, i) => i + 1))
  })

  it("memuat 13 komoditas dengan satuan dan id urutan seed", () => {
    expect(komoditasSeed).toHaveLength(13)
    expect(KOMODITAS.map((k) => [k.nama, k.satuan])).toEqual(komoditasSeed)
    expect(KOMODITAS.map((k) => k.id)).toEqual(KOMODITAS.map((_, i) => i + 1))
  })
})

describe("satu juta dokumen harga simulasi", () => {
  it("menutup kartu 1.000 seri x 1.000 hari", () => {
    expect(38 * 13).toBe(494)
    expect(12 * 14 + 26 * 13).toBe(506)
    expect((494 + 506) * JUMLAH_HARI).toBe(JUMLAH_DOKUMEN)
  })

  it("menghasilkan tepat 1.000.000 dokumen unik yang lolos aturan skema", () => {
    const hasil = periksa()
    expect(hasil.galat).toEqual([])
    expect(hasil.ok).toBe(true)
    expect(hasil.jumlah).toBe(1_000_000)
    expect(hasil.seri).toBe(1000)
    expect(hasil.palsu).toBe(0)
    expect(hasil.lonjakan).toBe(94)
    expect(hasil.nasional.rawit).toBeGreaterThan(17)
    expect(hasil.nasional.bawang).toBeGreaterThan(15)
    expect(hasil.nasional.keriting).toBeLessThan(10)
    expect(hasil.nasional.minyak).toBeLessThan(10)
    expect(Math.abs(hasil.nasional.berasMedium)).toBeLessThan(5)
    expect(hasil.detik).toBeLessThan(15)
  }, 30_000)

  it("menulis sampel NDJSON dengan bilangan bulat Extended JSON", () => {
    const teks = teksSampelNdjson()
    expect(readFileSync(join(folder, "sampel/harga-harian.ndjson"), "utf8")).toBe(teks)
    const baris = teks.trim().split("\n")
    expect(baris).toHaveLength(12)
    const provinsi = JSON.parse(baris[0])
    const pasar = JSON.parse(baris[3])
    const rawitPembanding = JSON.parse(baris[7])
    const rawitAkhir = JSON.parse(baris[8])
    expect(provinsi.pasar_id).toBeNull()
    expect(provinsi.sumber).toBe(SUMBER)
    expect(provinsi.tanggal).toBe("2024-03-20")
    expect(provinsi.harga.$numberInt).toMatch(/^[1-9]\d*$/)
    expect(pasar.pasar_id.$numberInt).toMatch(/^[1-9]\d*$/)
    expect(rawitAkhir.tanggal).toBe(TANGGAL_AKHIR)
    const naik =
      (Number(rawitAkhir.harga.$numberInt) - Number(rawitPembanding.harga.$numberInt)) /
      Number(rawitPembanding.harga.$numberInt)
    expect(naik).toBeGreaterThan(0.1)
    expect(keNdjson({
      id: 1,
      komoditas_id: 1,
      provinsi_id: 1,
      pasar_id: null,
      tanggal: "2024-03-20",
      harga: 1,
      sumber: SUMBER,
      dibuat_oleh: "00000000-0000-4000-8000-000000000002",
      dibuat_pada: "2026-12-21T00:00:00.000Z",
    })).toContain('"$numberInt":"1"')
  })

  it("mengunci harga sebagai bilangan bulat minimal 1 dan indeks yang diminta", () => {
    expect(skemaHarga.properties.harga).toMatchObject({
      bsonType: ["int", "long"],
      minimum: 1,
    })
    expect(skemaHarga.properties.harga.bsonType).not.toContain("double")
    expect(INDEKS_HARGA.map((indeks) => indeks.kunci)).toEqual([
      { komoditas_id: 1, tanggal: -1 },
      { provinsi_id: 1, tanggal: -1 },
      { pasar_id: 1 },
      { komoditas_id: 1, provinsi_id: 1, pasar_id: 1, tanggal: 1 },
    ])
    expect(INDEKS_HARGA[3].opsi.unique).toBe(true)
  })
})
