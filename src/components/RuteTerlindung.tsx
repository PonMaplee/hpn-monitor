import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import type { Peran } from '../types'

const tombolSekunder =
  'mt-6 inline-flex min-h-11 cursor-pointer items-center rounded-md border border-garis-tegas px-5 font-semibold text-tinta transition-colors duration-150 hover:bg-kertas active:bg-garis motion-reduce:transition-none'

function Pesan({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="max-w-xl">
      <h1 className="text-[28px] font-bold leading-tight">{judul}</h1>
      {children}
    </section>
  )
}

export default function RuteTerlindung({ peran }: { peran?: Peran }) {
  const auth = useAuth()
  const location = useLocation()

  if (auth.status === 'memuat') {
    return (
      <p role="status" className="text-tinta-redup">
        Memeriksa sesi login...
      </p>
    )
  }

  if (auth.status === 'keluar') {
    return <Navigate to="/login" replace state={{ dari: location.pathname }} />
  }

  if (auth.galatProfil) {
    return (
      <Pesan judul="Profil tidak bisa dimuat">
        <p className="mt-3 text-naik" role="alert">
          {auth.galatProfil}
        </p>
        <p className="mt-2 text-tinta-redup">Muat ulang halaman. Kalau masih gagal, hubungi admin.</p>
      </Pesan>
    )
  }

  if (!auth.peran) {
    return (
      <Pesan judul="Akun belum terdaftar">
        <p className="mt-3 text-tinta-redup">
          Akun <span className="font-semibold text-tinta">{auth.email}</span> sudah masuk, tetapi belum terdaftar
          sebagai petugas atau admin. Hubungi admin untuk menambahkan profil.
        </p>
        <button type="button" onClick={() => void auth.keluar()} className={tombolSekunder}>
          Keluar
        </button>
      </Pesan>
    )
  }

  if (peran === 'admin' && auth.peran !== 'admin') {
    return (
      <Pesan judul="Khusus admin">
        <p className="mt-3 text-tinta-redup">Halaman ini hanya untuk admin. Akun ini terdaftar sebagai petugas.</p>
        <Link to="/input" className={tombolSekunder}>
          Buka halaman Input
        </Link>
      </Pesan>
    )
  }

  return <Outlet />
}
