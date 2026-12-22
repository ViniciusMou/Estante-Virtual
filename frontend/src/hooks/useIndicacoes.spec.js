import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { livro } from '../testes/fabricas'
import { useIndicacoes } from './useIndicacoes'

const acervo = [
  livro(1, { vendidos: 9 }),
  livro(2, { vendidos: 5 }),
  livro(3, { vendidos: 3 }),
  livro(4, { vendidos: 1 }),
  livro(5, { vendidos: 0 }),
  livro(6, { vendidos: 0 }),
]

function montar(pilhaInicial = [], humor = null, livros = acervo) {
  return renderHook(({ pilha, humorAtual }) => useIndicacoes(livros, pilha, humorAtual), {
    initialProps: { pilha: pilhaInicial, humorAtual: humor },
  })
}

describe('useIndicacoes', () => {
  it('começa pelo mais vendido, com 5 indicações', () => {
    const { result } = montar()
    expect(result.current).toMatchObject({ posicao: 0, total: 5, acabou: false, interagiu: false })
    expect(result.current.atual.id).toBe(1)
  })

  it('antes de interagir, o baralho acompanha a pilha', () => {
    const { result, rerender } = montar()
    rerender({ pilha: [1], humorAtual: null })
    expect(result.current.atual.id).toBe(2)
  })

  it('depois da 1ª interação, o baralho congela: pôr um livro na pilha não embaralha as posições', () => {
    const { result, rerender } = montar()

    act(() => result.current.avancar())
    expect(result.current.atual.id).toBe(2)

    rerender({ pilha: [2], humorAtual: null })
    expect(result.current).toMatchObject({ posicao: 1, total: 5, interagiu: true })
    expect(result.current.atual.id).toBe(2)
  })

  it('acaba no fim, e "reiniciar" refaz o baralho sem o que foi para a pilha', () => {
    const { result, rerender } = montar()

    for (let i = 0; i < 5; i++) act(() => result.current.avancar())
    expect(result.current.acabou).toBe(true)
    expect(result.current.atual).toBeNull()

    rerender({ pilha: [1, 2], humorAtual: null })
    act(() => result.current.reiniciar())

    expect(result.current).toMatchObject({ posicao: 0, total: 4, acabou: false, interagiu: false })
    expect(result.current.atual.id).toBe(3)
  })

  it('com humor, o baralho só tem livros daquele humor (fase 2)', () => {
    const livros = [livro(1, { humores: ['rir'] }), livro(2, { humores: ['amor'] })]
    const { result } = montar([], 'amor', livros)
    expect(result.current.total).toBe(1)
    expect(result.current.atual.id).toBe(2)
  })

  it('sem livros, o baralho já começa acabado e sem interação', () => {
    const { result } = montar([], null, [])
    expect(result.current).toMatchObject({ acabou: true, interagiu: false, total: 0 })
  })
})
