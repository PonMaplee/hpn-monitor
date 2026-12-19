import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { AuthContext, authKeluar, pesanErrorLogin, PESAN_TANPA_SUPABASE, useAuth, type Auth } from '../lib/auth'
import AuthProvider from './AuthProvider'

function renderDengan(auth: Partial<Auth>, path: string) {
  return render(
    <AuthContext.Provider value={{ ...authKeluar, tersedia: true, ...auth }}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

// Auth yang berubah jadi "masuk" sebagai petugas setelah masuk() dipanggil
function AuthBerstatus({ children, masuk }: { children: ReactNode; masuk: Auth['masuk'] }) {
  const [status, setStatus] = useState<Auth['status']>('keluar')
  const nilai: Auth = {
    ...authKeluar,
    tersedia: true,
    status,
    email: status === 'masuk' ? 'petugas@contoh.id' : null,
    peran: status === 'masuk' ? 'petugas' : null,
    masuk: async (email, password) => {
      const galat = await masuk(email, password)
      if (!galat) setStatus('masuk')
      return galat
    },
  }
  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>
}

function isiLogin(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Masuk' }))
}

describe('route terproteksi', () => {
  it('mengarahkan ke /login saat belum masuk, lalu kembali ke halaman asal setelah login', async () => {
    const masuk = vi.fn(async () => null)
    render(
      <AuthBerstatus masuk={masuk}>
        <MemoryRouter initialEntries={['/input']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthBerstatus>,
    )
    expect(screen.getByRole('heading', { name: 'Masuk petugas' })).toBeInTheDocument()

    isiLogin('  petugas@contoh.id ', 'rahasia')
    expect(await screen.findByRole('heading', { name: 'Input harga harian' })).toBeInTheDocument()
    expect(masuk).toHaveBeenCalledWith('petugas@contoh.id', 'rahasia')
  })

  it('menampilkan status memuat selama sesi diperiksa', () => {
    renderDengan({ status: 'memuat' }, '/input')
    expect(screen.getByRole('status')).toHaveTextContent('Memeriksa sesi login')
  })

  it('akun tanpa profil tidak bisa membuka /input dan bisa keluar', () => {
    const keluar = vi.fn(async () => {})
    renderDengan({ status: 'masuk', email: 'baru@contoh.id', peran: null, keluar }, '/input')
    expect(screen.getByRole('heading', { name: 'Akun belum terdaftar' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Input harga harian' })).not.toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Keluar' }))
    expect(keluar).toHaveBeenCalled()
  })

  it('menampilkan error kalau profil gagal dimuat', () => {
    renderDengan({ status: 'masuk', galatProfil: 'Gagal memuat profil: timeout' }, '/input')
    expect(screen.getByRole('alert')).toHaveTextContent('Gagal memuat profil: timeout')
  })

  it('petugas bisa membuka /input tetapi tidak /kelola', () => {
    const { unmount } = renderDengan({ status: 'masuk', peran: 'petugas' }, '/input')
    expect(screen.getByRole('heading', { name: 'Input harga harian' })).toBeInTheDocument()
    unmount()

    renderDengan({ status: 'masuk', peran: 'petugas' }, '/kelola')
    expect(screen.getByRole('heading', { name: 'Khusus admin' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Menu utama' })
    expect(within(nav).queryByRole('link', { name: 'Kelola' })).not.toBeInTheDocument()
  })

  it('admin bisa membuka /kelola dan melihat menu Kelola', () => {
    renderDengan({ status: 'masuk', peran: 'admin' }, '/kelola')
    expect(screen.getByRole('heading', { name: 'Kelola Komoditas dan Pasar' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Menu utama' })
    expect(within(nav).getByRole('link', { name: 'Kelola' })).toHaveAttribute('href', '/kelola')
  })
})

describe('halaman login', () => {
  it('menampilkan pesan error dari login', async () => {
    renderDengan({ masuk: async () => 'Email atau kata sandi salah.' }, '/login')
    isiLogin('petugas@contoh.id', 'salah')
    expect(await screen.findByRole('alert')).toHaveTextContent('Email atau kata sandi salah.')
    expect(screen.getByRole('heading', { name: 'Masuk petugas' })).toBeInTheDocument()
  })

  it('tombol Masuk nonaktif selama email atau kata sandi kosong', () => {
    renderDengan({}, '/login')
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeDisabled()
  })

  it('menjelaskan kalau Supabase belum diatur, tanpa menampilkan form', () => {
    renderDengan({ tersedia: false }, '/login')
    expect(screen.getByRole('alert')).toHaveTextContent(PESAN_TANPA_SUPABASE)
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })

  it('langsung diarahkan ke /input kalau sudah masuk', () => {
    renderDengan({ status: 'masuk', peran: 'petugas' }, '/login')
    expect(screen.getByRole('heading', { name: 'Input harga harian' })).toBeInTheDocument()
  })
})

describe('navbar', () => {
  it('menampilkan tautan Masuk saat belum login', async () => {
    renderDengan({}, '/')
    expect(screen.getByRole('link', { name: 'Masuk' })).toHaveAttribute('href', '/login')
    await screen.findByRole('heading', { name: 'Harga hari ini' })
  })

  it('menampilkan nama dan tombol Keluar saat login', async () => {
    const keluar = vi.fn(async () => {})
    renderDengan({ status: 'masuk', peran: 'petugas', nama: 'Petugas Bali', keluar }, '/')
    expect(screen.getByText('Petugas Bali')).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Harga hari ini' })
    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }))
    expect(keluar).toHaveBeenCalled()
  })
})

describe('pesanErrorLogin', () => {
  it('menerjemahkan error Supabase ke pesan yang bisa ditindaklanjuti', () => {
    expect(pesanErrorLogin({ message: 'Invalid login credentials', code: 'invalid_credentials' })).toBe(
      'Email atau kata sandi salah.',
    )
    expect(pesanErrorLogin({ message: 'Email not confirmed', code: 'email_not_confirmed' })).toMatch(/belum dikonfirmasi/)
    expect(pesanErrorLogin({ message: 'Failed to fetch' })).toMatch(/tidak bisa dihubungi/)
    expect(pesanErrorLogin({ message: 'Rate limit' })).toBe('Login gagal: Rate limit')
  })
})

describe('AuthProvider', () => {
  function klienPalsu(profil: { nama: string; peran: string } | null) {
    let kirim: (event: string, sesi: Session | null) => void = () => {}
    const client = {
      auth: {
        onAuthStateChange: (cb: typeof kirim) => {
          kirim = cb
          return { data: { subscription: { unsubscribe: vi.fn() } } }
        },
        signInWithPassword: vi.fn(async () => ({
          error: { message: 'Invalid login credentials', code: 'invalid_credentials' },
        })),
        signOut: vi.fn(async () => ({ error: null as { message: string } | null })),
      },
      from: vi.fn(() => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profil, error: null }) }) }),
      })),
    }
    const sesi = (id: string) => ({ user: { id, email: `${id}@contoh.id` } }) as unknown as Session
    return {
      client,
      kirimSesi: (s: Session | null) => act(() => kirim(s ? 'SIGNED_IN' : 'SIGNED_OUT', s)),
      sesi,
    }
  }

  const tangkapan: { auth: Auth } = { auth: authKeluar }
  function Pengintip() {
    const auth = useAuth()
    useEffect(() => {
      tangkapan.auth = auth
    }, [auth])
    return <p>{`${auth.status}|${auth.peran ?? '-'}|${auth.email ?? '-'}`}</p>
  }

  it('tanpa client Supabase langsung berstatus keluar dan tidak tersedia', () => {
    render(
      <AuthProvider client={null}>
        <Pengintip />
      </AuthProvider>,
    )
    expect(screen.getByText('keluar|-|-')).toBeInTheDocument()
    expect(tangkapan.auth.tersedia).toBe(false)
  })

  it('memuat sesi dan peran dari tabel profil', async () => {
    const palsu = klienPalsu({ nama: 'Admin', peran: 'admin' })
    render(
      <AuthProvider client={palsu.client as unknown as SupabaseClient}>
        <Pengintip />
      </AuthProvider>,
    )
    expect(screen.getByText('memuat|-|-')).toBeInTheDocument()

    palsu.kirimSesi(null)
    expect(screen.getByText('keluar|-|-')).toBeInTheDocument()

    palsu.kirimSesi(palsu.sesi('u1'))
    expect(await screen.findByText('masuk|admin|u1@contoh.id')).toBeInTheDocument()
    expect(palsu.client.from).toHaveBeenCalledWith('profil')
  })

  it('masuk() mengembalikan pesan yang sudah diterjemahkan, keluar() memanggil signOut', async () => {
    const palsu = klienPalsu(null)
    render(
      <AuthProvider client={palsu.client as unknown as SupabaseClient}>
        <Pengintip />
      </AuthProvider>,
    )
    await expect(tangkapan.auth.masuk('a@contoh.id', 'x')).resolves.toBe('Email atau kata sandi salah.')
    await tangkapan.auth.keluar()
    expect(palsu.client.auth.signOut).toHaveBeenCalled()
  })

  it('membersihkan peran saat logout supaya login ulang tidak memakai peran lama', async () => {
    // Profil dimuat lewat promise yang bisa ditahan, supaya state "memuat" bisa diamati.
    let kirim: (event: string, sesi: Session | null) => void = () => {}
    let lepaskan: (() => void) | null = null
    const client = {
      auth: {
        onAuthStateChange: (cb: typeof kirim) => {
          kirim = cb
          return { data: { subscription: { unsubscribe: vi.fn() } } }
        },
        signInWithPassword: vi.fn(),
        signOut: vi.fn(async () => ({ error: null })),
      },
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            maybeSingle: () =>
              new Promise((resolve) => {
                lepaskan = () => resolve({ data: { nama: 'Admin', peran: 'admin' }, error: null })
              }),
          }),
        }),
      })),
    }
    const sesi = { user: { id: 'u1', email: 'u1@contoh.id' } } as unknown as Session
    render(
      <AuthProvider client={client as unknown as SupabaseClient}>
        <Pengintip />
      </AuthProvider>,
    )

    act(() => kirim('SIGNED_IN', sesi))
    act(() => lepaskan?.())
    expect(await screen.findByText('masuk|admin|u1@contoh.id')).toBeInTheDocument()

    act(() => kirim('SIGNED_OUT', null))
    expect(screen.getByText('keluar|-|-')).toBeInTheDocument()

    // Login ulang akun yang sama: sebelum profil baru tiba, tidak boleh ada peran lama.
    act(() => kirim('SIGNED_IN', sesi))
    expect(screen.getByText('memuat|-|u1@contoh.id')).toBeInTheDocument()
    act(() => lepaskan?.())
    expect(await screen.findByText('masuk|admin|u1@contoh.id')).toBeInTheDocument()
  })

  it('keluar() membersihkan sesi lokal kalau signOut gagal', async () => {
    const palsu = klienPalsu(null)
    palsu.client.auth.signOut
      .mockResolvedValueOnce({ error: { message: 'Failed to fetch' } })
      .mockResolvedValueOnce({ error: null })
    render(
      <AuthProvider client={palsu.client as unknown as SupabaseClient}>
        <Pengintip />
      </AuthProvider>,
    )
    await tangkapan.auth.keluar()
    expect(palsu.client.auth.signOut).toHaveBeenCalledTimes(2)
    expect(palsu.client.auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' })
  })
})
