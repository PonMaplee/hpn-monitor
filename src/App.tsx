import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AuthProvider from './components/AuthProvider'
import Layout from './components/Layout'
import RuteTerlindung from './components/RuteTerlindung'
import Dashboard from './pages/Dashboard'
import ImporHarga from './pages/Impor'
import InputHarga from './pages/Input'
import Kelola from './pages/Kelola'
import Komoditas from './pages/Komoditas'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Provinsi from './pages/Provinsi'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/provinsi" element={<Provinsi />} />
        <Route path="/komoditas/:id" element={<Komoditas />} />
        <Route path="/login" element={<Login />} />
        <Route element={<RuteTerlindung />}>
          <Route path="/input" element={<InputHarga />} />
          <Route path="/input/impor" element={<ImporHarga />} />
        </Route>
        <Route element={<RuteTerlindung peran="admin" />}>
          <Route path="/kelola" element={<Kelola />} />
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
