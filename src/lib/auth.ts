import { createContext, useContext } from 'react'
import type { Peran } from '../types'

export type StatusAuth = 'memuat' | 'keluar' | 'masuk'

export interface Auth {
  status: StatusAuth
  // false kalau VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong
  tersedia: boolean
  email: string | null
  nama: string | null
  // null = login berhasil tapi belum punya baris di tabel profil
  peran: Peran | null
  galatProfil: string | null
  // mengembalikan null kalau berhasil, atau pesan error untuk ditampilkan
  masuk: (email: string, password: string) => Promise<string | null>
  keluar: () => Promise<void>
}

export const PESAN_TANPA_SUPABASE = 'Login belum bisa dipakai karena koneksi Supabase belum diatur di file .env.'

export function pesanErrorLogin(error: { message: string; code?: string }): string {
  if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message)) {
    return 'Email atau kata sandi salah.'
  }
  if (error.code === 'email_not_confirmed') return 'Email ini belum dikonfirmasi. Hubungi admin.'
  if (/fetch|network/i.test(error.message)) {
    return 'Server login tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.'
  }
  return `Login gagal: ${error.message}`
}

export const authKeluar: Auth = {
  status: 'keluar',
  tersedia: false,
  email: null,
  nama: null,
  peran: null,
  galatProfil: null,
  masuk: async () => PESAN_TANPA_SUPABASE,
  keluar: async () => {},
}

export const AuthContext = createContext<Auth>(authKeluar)

export function useAuth(): Auth {
  return useContext(AuthContext)
}
