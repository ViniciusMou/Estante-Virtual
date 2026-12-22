import { describe, expect, it } from 'vitest'
import { livro } from '../testes/fabricas'
import { montarBaralho, TAMANHO_BARALHO } from './baralho'

const ids = (lista) => lista.map((item) => item.id)

describe('montarBaralho', () => {
  const acervo = [
    livro(1, { vendidos: 1 }),
    livro(2, { vendidos: 8, quantidade: 0 }),
    livro(3, { vendidos: 5 }),
    livro(4, { vendidos: 5 }),
    livro(5, { vendidos: 9 }),
  ]

  it('mais vendidos primeiro, empate pelo id, sem esgotados', () => {
    expect(ids(montarBaralho(acervo, []))).toEqual([5, 3, 4, 1])
  })

  it('não indica o que já está na pilha', () => {
    expect(ids(montarBaralho(acervo, [5, 3]))).toEqual([4, 1])
  })

  it('respeita o limite (padrão de 5)', () => {
    expect(TAMANHO_BARALHO).toBe(5)
    expect(ids(montarBaralho(acervo, [], { limite: 2 }))).toEqual([5, 3])
  })

  it('com humor, só entram livros daquele humor (fase 2)', () => {
    const comHumores = [
      livro(1, { humores: ['rir'] }),
      livro(2, { humores: ['amor', 'rir'] }),
      livro(3, { humores: ['amor'] }),
      livro(4, { humores: null }),
    ]
    expect(ids(montarBaralho(comHumores, [], { humor: 'rir' }))).toEqual([1, 2])
    expect(ids(montarBaralho(comHumores, [], { humor: 'arrepio' }))).toEqual([])
  })

  it('acervo vazio, tudo esgotado ou tudo na pilha: baralho vazio', () => {
    expect(montarBaralho([], [])).toEqual([])
    expect(montarBaralho([livro(1, { quantidade: 0 })], [])).toEqual([])
    expect(montarBaralho([livro(1)], [1])).toEqual([])
  })

  it('com 10 mil livros e pilha grande, continua certo e rápido', () => {
    const muitos = Array.from({ length: 10_000 }, (_, i) => livro(i + 1, { vendidos: i % 100 }))
    const pilha = muitos.filter((item) => item.vendidos === 99).slice(0, 50).map((item) => item.id)

    const inicio = performance.now()
    const baralho = montarBaralho(muitos, pilha)
    const duracao = performance.now() - inicio

    expect(baralho).toHaveLength(5)
    expect(baralho.every((item) => item.vendidos === 99 && !pilha.includes(item.id))).toBe(true)
    expect(duracao).toBeLessThan(200)
  })
})
