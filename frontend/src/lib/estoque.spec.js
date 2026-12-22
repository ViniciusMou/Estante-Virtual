import { describe, expect, it } from 'vitest'
import { seloEstoque } from './estoque'

describe('seloEstoque', () => {
  it.each([
    [15, 'disponivel', '15 em estoque'],
    [3, 'disponivel', '3 em estoque'],
    [2, 'ultimas', 'Últimas 2'],
    [1, 'ultimas', 'Última unidade'],
    [0, 'esgotado', 'Esgotado'],
  ])('%i unidade(s) -> %s', (quantidade, tipo, texto) => {
    expect(seloEstoque(quantidade)).toEqual({ tipo, texto })
  })

  it.each([-20, null, undefined, 'abc', Number.NaN])(
    'entrada inválida (%s) conta como esgotado, sem quebrar',
    (quantidade) => {
      expect(seloEstoque(quantidade).tipo).toBe('esgotado')
    }
  )

  it('aceita o estoque vindo como texto da API', () => {
    expect(seloEstoque('4').texto).toBe('4 em estoque')
  })
})
