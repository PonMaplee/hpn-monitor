import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AuthProvider from './components/AuthProvider'
import Layout from './components/Layout'
import RuteTerlindung from './components/RuteTerlindung'
import Login from './pages/Login'
import NotFound from './pages/NotFound'

function Placeholder({ judul, tiket }: { judul: string; tiket: number }) {
  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">{judul}</h1>
      <p className="mt-2 text-tinta-redup">Halaman ini belum dibuat. Isinya dikerjakan di tiket #{tiket}.</p>
    </section>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Placeholder judul="Monitoring Harga Pangan Nasional" tiket={6} />} />
        <Route path="/provinsi" element={<Placeholder judul="Harga per Provinsi" tiket={9} />} />
        <Route path="/login" element={<Login />} />
        <Route element={<RuteTerlindung />}>
          <Route path="/input" element={<Placeholder judul="Input Harga" tiket={13} />} />
        </Route>
        <Route element={<RuteTerlindung peran="admin" />}>
          <Route path="/kelola" element={<Placeholder judul="Kelola Komoditas dan Pasar" tiket={14} />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
