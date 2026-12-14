import { Link, useLocation } from 'react-router-dom'

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <section className="max-w-xl">
      <p className="text-sm font-semibold text-tinta-redup">404</p>
      <h1 className="mt-1 text-[28px] font-bold leading-tight">Halaman tidak ditemukan</h1>
      <p className="mt-3 text-tinta-redup">
        Alamat <code className="break-all font-semibold text-tinta">{pathname}</code> tidak ada di HPN Monitor.
        Periksa ejaan alamatnya atau buka halaman lewat menu.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-nila px-5 font-semibold text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 motion-reduce:transition-none"
      >
        Buka Dashboard
      </Link>
    </section>
  )
}
