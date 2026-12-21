import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { sumberMongo } from '../lib/mongo-api'

const menu = [
  { to: '/', label: 'Dashboard' },
  { to: '/provinsi', label: 'Provinsi' },
  { to: '/input', label: 'Input' },
]

const menuAdmin = { to: '/kelola', label: 'Kelola' }

function AreaAkun() {
  const auth = useAuth()

  if (auth.status === 'memuat') return <div className="min-h-11 w-20" aria-hidden="true" />

  if (auth.status === 'keluar') {
    return (
      <Link
        to="/login"
        className="flex min-h-11 items-center px-3 font-semibold text-nila underline-offset-4 hover:underline active:text-tinta"
      >
        Masuk
      </Link>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden max-w-48 truncate text-sm text-tinta-redup md:inline" title={auth.email ?? undefined}>
        {auth.nama ?? auth.email}
      </span>
      <button
        type="button"
        onClick={() => void auth.keluar()}
        className="min-h-11 cursor-pointer rounded-md border border-garis-tegas px-4 text-sm font-semibold text-tinta transition-colors duration-150 hover:bg-kertas active:bg-garis motion-reduce:transition-none"
      >
        Keluar
      </button>
    </div>
  )
}

function menuClass({ isActive }: { isActive: boolean }) {
  const dasar =
    'flex min-h-11 flex-1 items-center justify-center border-b-2 px-3 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none sm:flex-none sm:text-base'
  return isActive
    ? `${dasar} border-kunyit text-tinta`
    : `${dasar} border-transparent text-tinta-redup hover:text-nila active:text-nila`
}

export function Navbar() {
  const { peran } = useAuth()
  const menuTampil = peran === 'admin' ? [...menu, menuAdmin] : menu

  return (
    <header className="border-b border-garis bg-permukaan">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between px-4 sm:flex-nowrap sm:gap-4 sm:px-8">
        <NavLink
          to="/"
          className="order-1 flex min-h-11 items-center gap-2 py-2 text-tinta hover:text-nila"
        >
          <span className="text-xl font-bold">HPN Monitor</span>
          <span className="hidden text-sm text-tinta-redup md:inline">Harga Pangan Nasional</span>
        </NavLink>
        <div className="order-2 sm:order-3">
          <AreaAkun />
        </div>
        <nav
          aria-label="Menu utama"
          className="order-3 -mx-4 w-[calc(100%+2rem)] border-t border-garis sm:order-2 sm:mx-0 sm:ml-auto sm:w-auto sm:border-t-0"
        >
          <ul className="flex sm:gap-2">
            {menuTampil.map((item) => (
              <li key={item.to} className="flex flex-1 sm:flex-none">
                <NavLink to={item.to} end={item.to === '/'} className={menuClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-garis">
      <div className="mx-auto max-w-[1200px] px-4 py-6 text-sm text-tinta-redup sm:px-8">
        <p>HPN Monitor, pemantau harga pangan per provinsi.</p>
        <p>{sumberMongo ? 'Angka harga dibaca dari MongoDB lokal. Ini data simulasi, bukan harga resmi.' : 'Selama database belum terhubung, angka yang tampil adalah data contoh, bukan harga resmi.'}</p>
      </div>
    </footer>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-nila focus:px-4 focus:py-3 focus:text-white"
      >
        Lewati ke konten
      </a>
      <Navbar />
      <main id="konten" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
