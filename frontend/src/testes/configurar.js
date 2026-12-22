import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Sem globals do Vitest, a Testing Library não desmonta sozinha entre testes.
// Cada teste começa com a tela, o armazenamento e os mocks limpos.
afterEach(() => {
  cleanup()
  localStorage.clear()
  window.location.hash = ''
  vi.restoreAllMocks()
})
