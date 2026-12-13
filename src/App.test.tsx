import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App'

describe('AppRoutes', () => {
  it('menampilkan halaman utama', () => {
    render(
      <MemoryRouter>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: /Monitoring Harga Pangan Nasional/ })).toBeInTheDocument()
  })
})
