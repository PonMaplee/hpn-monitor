import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { PESAN_TANPA_SUPABASE, useAuth } from '../lib/auth'

const field =
  'mt-1 block min-h-11 w-full rounded-md border border-garis-tegas bg-permukaan px-3 text-base text-tinta disabled:bg-kertas disabled:text-tinta-redup'

function tujuanSetelahLogin(state: unknown): string {
  const dari = (state as { dari?: unknown } | null)?.dari
  return typeof dari === 'string' && dari.startsWith('/') && dari !== '/login' ? dari : '/input'
}

export default function Login() {
  const auth = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [mengirim, setMengirim] = useState(false)

  const tujuan = tujuanSetelahLogin(location.state)

  if (auth.status === 'masuk') return <Navigate to={tujuan} replace />

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMengirim(true)
    setGalat(null)
    const pesan = await auth.masuk(email.trim(), password)
    setMengirim(false)
    if (pesan) setGalat(pesan)
    else navigate(tujuan, { replace: true })
  }

  return (
    <section className="max-w-md">
      <h1 className="text-[28px] font-bold leading-tight">Masuk petugas</h1>
      <p className="mt-2 text-tinta-redup">
        Untuk petugas dan admin yang mencatat harga. Melihat harga tidak perlu login. Akun dibuat oleh admin.
      </p>

      {!auth.tersedia ? (
        <p className="mt-6 rounded-md border border-garis bg-permukaan p-4 text-tinta" role="alert">
          {PESAN_TANPA_SUPABASE}
        </p>
      ) : (
        <form onSubmit={kirim} className="mt-6 space-y-4 rounded-md border border-garis bg-permukaan p-5" noValidate>
          <div>
            <label htmlFor="email" className="font-semibold">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={mengirim}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="password" className="font-semibold">
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={mengirim}
              className={field}
            />
          </div>

          {galat && (
            <p className="text-naik" role="alert">
              {galat}
            </p>
          )}

          <button
            type="submit"
            disabled={mengirim || !email.trim() || !password}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            {mengirim ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>
      )}
    </section>
  )
}
