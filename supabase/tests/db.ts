import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const folderSupabase = join(import.meta.dirname, '..')

export function bacaSeed(): string {
  return readFileSync(join(folderSupabase, 'seed.sql'), 'utf8')
}

// Postgres WASM dengan stub role dan schema auth yang disediakan Supabase,
// lalu semua migration dijalankan berurutan.
export async function buatDb(): Promise<PGlite> {
  const db = new PGlite()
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
  const folderMigrasi = join(folderSupabase, 'migrations')
  for (const file of readdirSync(folderMigrasi).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(folderMigrasi, file), 'utf8'))
  }
  return db
}
