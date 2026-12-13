import { BrowserRouter, Route, Routes } from 'react-router-dom'

function Placeholder({ judul }: { judul: string }) {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">{judul}</h1>
      <p className="text-gray-500">Belum dikerjakan. Lihat tiket di GitHub Issues.</p>
    </main>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Placeholder judul="Monitoring Harga Pangan Nasional" />} />
      <Route path="/provinsi" element={<Placeholder judul="Harga per Provinsi" />} />
      <Route path="/input" element={<Placeholder judul="Input Harga" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
