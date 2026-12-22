import { describe, expect, it } from 'vitest'
import { livro } from '../testes/fabricas'
import { aplicarFiltro, FILTROS } from './filtros'

const ids = (lista) => lista.map((item) => item.id)

const acervo = [
  livro(1, { preco: 25, quantidade: 1, vendidos: 3 }),
  livro(2, { preco: 25.01, quantidade: 2, vendidos: 9 }),
  livro(3, { preco: 10, quantidade: 3, vendidos: 0 }),
  livro(4, { preco: 40, quantidade: 0, vendidos: 9 }),
]

describe('aplicarFiltro', () => {
  it('oferece os quatro filtros da especificação', () => {
    expect(FILTROS.map((filtro) => filtro.rotulo)).toEqual([
      'Tudo',
      'Até R$ 25',
      'Últimas unidades',
      'Mais vendidos',
    ])
  })

  it('"Tudo" devolve a lista como está', () => {
    expect(aplicarFiltro(acervo, 'tudo')).toBe(acervo)
  })

  it('"Até R$ 25" inclui exatamente R$ 25,00 e exclui R$ 25,01', () => {
    expect(ids(aplicarFiltro(acervo, 'ate-25'))).toEqual([1, 3])
  })

  it('"Últimas unidades" pega estoque 1 ou 2, nunca esgotado', () => {
    expect(ids(aplicarFiltro(acervo, 'ultimas'))).toEqual([1, 2])
  })

  it('"Mais vendidos" ordena do maior para o menor, desempata por id e esconde quem tem 0', () => {
    expect(ids(aplicarFiltro(acervo, 'mais-vendidos'))).toEqual([2, 4, 1])
  })

  it('não altera a lista original (a grade não pode mudar de ordem sozinha)', () => {
    const copia = structuredClone(acervo)
    aplicarFiltro(acervo, 'mais-vendidos')
    expect(acervo).toEqual(copia)
  })

  it('filtro desconhecido se comporta como "Tudo"', () => {
    expect(aplicarFiltro(acervo, 'qualquer')).toBe(acervo)
  })

  it('lista vazia não quebra nenhum filtro', () => {
    for (const { id } of FILTROS) expect(aplicarFiltro([], id)).toEqual([])
  })
})
