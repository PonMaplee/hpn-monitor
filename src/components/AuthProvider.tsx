import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, PESAN_TANPA_SUPABASE, pesanErrorLogin, type Auth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Peran } from '../types'

interface ProfilDimuat {
  userId: string
  nama: string | null
  peran: Peran | null
  galat: string | null
}

export default function AuthProvider({
  client = supabase,
  children,
}: {
  client?: SupabaseClient | null
  children: ReactNode
}) {
  // undefined = sesi belum diketahui
  const [sesi, setSesi] = useState<Session | null | undefined>(client ? undefined : null)
  const [profil, setProfil] = useState<ProfilDimuat | null>(null)

  useEffect(() => {
    if (!client) return
    const { data } = client.auth.onAuthStateChange((_event, sesiBaru) => {
      setSesi(sesiBaru)
      // Bersihkan profil saat logout supaya login ulang tidak memakai peran lama.
      if (!sesiBaru) setProfil(null)
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const userId = sesi?.user.id
  useEffect(() => {
    if (!client || !userId) return
    let aktif = true
    client
      .from('profil')
      .select('nama, peran')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!aktif) return
        setProfil({
          userId,
          nama: data?.nama ?? null,
          peran: data?.peran ?? null,
          galat: error ? `Gagal memuat profil: ${error.message}` : null,
        })
      })
    return () => {
      aktif = false
    }
  }, [client, userId])

  const masuk = useCallback(
    async (email: string, password: string) => {
      if (!client) return PESAN_TANPA_SUPABASE
      const { error } = await client.auth.signInWithPassword({ email, password })
      return error ? pesanErrorLogin(error) : null
    },
    [client],
  )

  const keluar = useCallback(async () => {
    if (!client) return
    const { error } = await client.auth.signOut()
    // Kalau jaringan gagal, tetap bersihkan sesi lokal supaya tidak tampak masih login.
    if (error) await client.auth.signOut({ scope: 'local' })
  }, [client])

  const nilai = useMemo<Auth>(() => {
    const profilSesi = profil && profil.userId === userId ? profil : null
    const status = sesi === undefined || (sesi && !profilSesi) ? 'memuat' : sesi ? 'masuk' : 'keluar'
    return {
      status,
      tersedia: client !== null,
      email: sesi?.user.email ?? null,
      nama: profilSesi?.nama ?? null,
      peran: profilSesi?.peran ?? null,
      galatProfil: profilSesi?.galat ?? null,
      masuk,
      keluar,
    }
  }, [client, sesi, profil, userId, masuk, keluar])

  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>
}
