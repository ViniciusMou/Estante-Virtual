import { describe, expect, it } from 'vitest'
import { corDaCapa, PALETA_CAPAS } from './capa'

describe('corDaCapa', () => {
  it('a paleta tem as 12 cores da especificação', () => {
    expect(PALETA_CAPAS).toHaveLength(12)
  })

  it('escolhe a cor por id % 12', () => {
    expect(corDaCapa(1)).toBe(PALETA_CAPAS[1])
    expect(corDaCapa(12)).toBe(PALETA_CAPAS[0])
    expect(corDaCapa(13)).toBe(PALETA_CAPAS[1])
    expect(corDaCapa('7')).toBe(PALETA_CAPAS[7])
  })

  it('é estável: o mesmo livro tem sempre a mesma cor', () => {
    expect(corDaCapa(42)).toBe(corDaCapa(42))
  })

  it.each([undefined, null, 'x', -5, 3.9])('não quebra com id estranho (%s)', (id) => {
    expect(PALETA_CAPAS).toContain(corDaCapa(id))
  })
})
