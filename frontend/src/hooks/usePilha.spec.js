import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarLivro } from '../services/api'
import { livro } from '../testes/fabricas'
import { usePilha } from './usePilha'

vi.mock('../services/api', () => ({ buscarLivro: vi.fn() }))

describe('usePilha', () => {
  beforeEach(() => {
    vi.mocked(buscarLivro).mockReset()
  })

  it('adiciona um exemplar por título, salva só os ids e soma o total', () => {
    const { result } = renderHook(() => usePilha())

    act(() => {
      result.current.adicionar(livro(1, { preco: 20 }))
    })
    act(() => {
      result.current.adicionar(livro(1, { preco: 20 }))
    })
    act(() => {
      result.current.adicionar(livro(2, { preco: 15.5 }))
    })

    expect(result.current.ids).toEqual([1, 2])
    expect(result.current.quantidade).toBe(2)
    expect(result.current.total).toBe(35.5)
    expect(result.current.contem(1)).toBe(true)
    expect(localStorage.getItem('tracinha-pilha')).toBe('[1,2]')
    // Pilha começou vazia: não havia nada para conferir na API.
    expect(buscarLivro).not.toHaveBeenCalled()
  })

  it('não aceita livro esgotado', () => {
    const { result } = renderHook(() => usePilha())
    let aceitou

    act(() => {
      aceitou = result.current.adicionar(livro(1, { quantidade: 0 }))
    })

    expect(aceitou).toBe(false)
    expect(result.current.ids).toEqual([])
  })

  it('remover tira só aquele livro', () => {
    const { result } = renderHook(() => usePilha())

    act(() => {
      result.current.adicionar(livro(1))
      result.current.adicionar(livro(2))
    })
    act(() => result.current.remover(1))

    expect(result.current.ids).toEqual([2])
    expect(result.current.contem(1)).toBe(false)
  })

  it('ao abrir: migra o carrinho antigo, confere na API e retira esgotados e inexistentes', async () => {
    localStorage.setItem(
      'tracinha-carrinho',
      JSON.stringify([{ id: 1, preco: 1, quantidade: 3 }, { id: 2 }, { id: 3 }])
    )
    const naApi = {
      1: livro(1, { preco: 49.9 }),
      2: livro(2, { titulo: 'Esgotou', quantidade: 0 }),
      3: null,
    }
    buscarLivro.mockImplementation(async (id) => naApi[id])

    const { result } = renderHook(() => usePilha())

    await waitFor(() => expect(result.current.ids).toEqual([1]))
    // Preço atual da API, não o preço velho guardado no carrinho.
    expect(result.current.total).toBe(49.9)
    expect(result.current.retirados).toEqual(['Esgotou', null])
    expect(localStorage.getItem('tracinha-pilha')).toBe('[1]')
    expect(localStorage.getItem('tracinha-carrinho')).toBeNull()

    act(() => result.current.dispensarRetirados())
    expect(result.current.retirados).toEqual([])
  })

  it('falha de rede na conferência não faz o livro sumir da pilha', async () => {
    localStorage.setItem('tracinha-pilha', '[7]')
    buscarLivro.mockRejectedValue(new Error('offline'))

    const { result } = renderHook(() => usePilha())
    await waitFor(() => expect(buscarLivro).toHaveBeenCalled())
    await act(async () => {})

    expect(result.current.ids).toEqual([7])
    expect(result.current.retirados).toEqual([])
    expect(localStorage.getItem('tracinha-pilha')).toBe('[7]')
  })

  it('revalidar (ao abrir o checkout) traz o preço de agora', async () => {
    const { result } = renderHook(() => usePilha())
    act(() => {
      result.current.adicionar(livro(1, { preco: 10 }))
    })
    buscarLivro.mockResolvedValue(livro(1, { preco: 12 }))

    await act(() => result.current.revalidar())

    expect(result.current.total).toBe(12)
  })

  it('aguenta uma pilha grande (300 livros)', () => {
    const { result } = renderHook(() => usePilha())

    act(() => {
      for (let id = 1; id <= 300; id++) result.current.adicionar(livro(id, { preco: 1.1 }))
    })

    expect(result.current.quantidade).toBe(300)
    expect(result.current.total).toBeCloseTo(330, 6)
  })
})
