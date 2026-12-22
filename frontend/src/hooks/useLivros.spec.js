import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarLivros } from '../services/api'
import { livro } from '../testes/fabricas'
import { useLivros } from './useLivros'

vi.mock('../services/api', () => ({ LIMITE_PADRAO: 24, listarLivros: vi.fn() }))

// Promessa que o teste resolve na hora que quiser (para simular a rede lenta).
function adiado() {
  let resolver
  let rejeitar
  const promessa = new Promise((resolve, reject) => {
    resolver = resolve
    rejeitar = reject
  })
  return { promessa, resolver, rejeitar }
}

const ids = (lista) => lista.map((item) => item.id)

describe('useLivros', () => {
  beforeEach(() => {
    vi.mocked(listarLivros).mockReset()
  })

  it('carrega a 1ª página: "carregando" enquanto espera, depois livros, total e "tem mais"', async () => {
    const resposta = adiado()
    listarLivros.mockReturnValueOnce(resposta.promessa)

    const { result } = renderHook(() => useLivros({ busca: 'machado', limite: 2 }))
    expect(result.current.carregando).toBe(true)

    await act(async () => resposta.resolver({ livros: [livro(1), livro(2)], total: 3 }))

    expect(result.current).toMatchObject({ carregando: false, total: 3, temMais: true, erro: null })
    expect(ids(result.current.livros)).toEqual([1, 2])
    expect(listarLivros).toHaveBeenCalledWith(
      expect.objectContaining({ busca: 'machado', limite: 2, pagina: 1 })
    )
  })

  it('"Carregar mais" traz a próxima página sem repetir livros', async () => {
    listarLivros
      .mockResolvedValueOnce({ livros: [livro(1), livro(2)], total: 3 })
      .mockResolvedValueOnce({ livros: [livro(2), livro(3)], total: 3 })

    const { result } = renderHook(() => useLivros({ limite: 2 }))
    await waitFor(() => expect(result.current.carregando).toBe(false))

    await act(() => result.current.carregarMais())

    expect(ids(result.current.livros)).toEqual([1, 2, 3])
    expect(result.current.temMais).toBe(false)
    expect(listarLivros).toHaveBeenLastCalledWith(expect.objectContaining({ pagina: 2 }))
  })

  it('resposta atrasada de uma busca antiga não sobrescreve a busca atual', async () => {
    const buscaA = adiado()
    const buscaB = adiado()
    listarLivros.mockImplementation(({ busca }) => (busca === 'a' ? buscaA.promessa : buscaB.promessa))

    const { result, rerender } = renderHook(({ busca }) => useLivros({ busca }), {
      initialProps: { busca: 'a' },
    })
    rerender({ busca: 'b' })

    await act(async () => buscaB.resolver({ livros: [livro(2)], total: 1 }))
    // A resposta da busca "a" chega por último (rede lenta) e precisa ser ignorada.
    await act(async () => buscaA.resolver({ livros: [livro(1)], total: 1 }))

    expect(result.current.carregando).toBe(false)
    expect(ids(result.current.livros)).toEqual([2])
  })

  it('erro da API vira estado de erro, e "recarregar" tenta de novo', async () => {
    listarLivros
      .mockRejectedValueOnce(new Error('O sebo respondeu com um erro (500).'))
      .mockResolvedValueOnce({ livros: [livro(1)], total: 1 })

    const { result } = renderHook(() => useLivros())
    await waitFor(() => expect(result.current.erro).not.toBeNull())
    expect(result.current.carregando).toBe(false)

    act(() => result.current.recarregar())
    await waitFor(() => expect(ids(result.current.livros)).toEqual([1]))
    expect(result.current.erro).toBeNull()
  })

  it('falha no "Carregar mais" avisa e mantém o que já estava na tela', async () => {
    listarLivros
      .mockResolvedValueOnce({ livros: [livro(1)], total: 2 })
      .mockRejectedValueOnce(new Error('offline'))

    const { result } = renderHook(() => useLivros({ limite: 1 }))
    await waitFor(() => expect(result.current.carregando).toBe(false))

    await act(() => result.current.carregarMais())

    expect(result.current.erroMais).not.toBeNull()
    expect(result.current.carregandoMais).toBe(false)
    expect(ids(result.current.livros)).toEqual([1])
  })
})
