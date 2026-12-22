import { describe, expect, it } from 'vitest'
import {
  CHAVE_CARRINHO_ANTIGO,
  CHAVE_PILHA,
  formatoNaPilha,
  lerPilha,
  salvarPilha,
} from './pilha'

// Armazenamento em memória com a mesma interface do localStorage.
function armazenamento(inicial = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  }
}

describe('lerPilha / salvarPilha', () => {
  it('lê e grava só os ids', () => {
    const arm = armazenamento()
    salvarPilha(arm, [3, 7, 9])
    expect(arm.getItem(CHAVE_PILHA)).toBe('[3,7,9]')
    expect(lerPilha(arm)).toEqual([3, 7, 9])
  })

  it('migra o carrinho antigo uma vez: um exemplar por título, ids válidos, chave antiga apagada', () => {
    const arm = armazenamento({
      [CHAVE_CARRINHO_ANTIGO]: JSON.stringify([
        { id: 3, quantidade: 2, preco: 1 },
        { id: '7', quantidade: 1 },
        { id: 3, quantidade: 1 },
        { id: 'x' },
        { id: -1 },
        null,
      ]),
    })

    expect(lerPilha(arm)).toEqual([3, 7])
    expect(arm.dados.has(CHAVE_CARRINHO_ANTIGO)).toBe(false)
    expect(arm.getItem(CHAVE_PILHA)).toBe('[3,7]')
  })

  it('se a pilha já existe, não mexe no carrinho antigo', () => {
    const arm = armazenamento({
      [CHAVE_PILHA]: '[1]',
      [CHAVE_CARRINHO_ANTIGO]: '[{"id":2}]',
    })
    expect(lerPilha(arm)).toEqual([1])
    expect(arm.dados.has(CHAVE_CARRINHO_ANTIGO)).toBe(true)
  })

  it.each([
    ['JSON quebrado', { [CHAVE_PILHA]: '{quebrado' }],
    ['objeto no lugar de lista', { [CHAVE_PILHA]: '{"id":1}' }],
    ['nada salvo', {}],
  ])('dado inválido (%s) vira pilha vazia', (_, inicial) => {
    expect(lerPilha(armazenamento(inicial))).toEqual([])
  })

  it('sem armazenamento (aba anônima bloqueada) não quebra', () => {
    expect(lerPilha(null)).toEqual([])
    expect(() => salvarPilha(null, [1])).not.toThrow()
  })

  it('armazenamento cheio não quebra a leitura nem a gravação', () => {
    const cheio = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {},
    }
    expect(lerPilha(cheio)).toEqual([])
    expect(() => salvarPilha(cheio, [1])).not.toThrow()
  })
})

describe('formatoNaPilha', () => {
  it('é determinístico e nunca passa da largura (1.000 ids)', () => {
    for (let id = 1; id <= 1000; id++) {
      const { largura, recuo } = formatoNaPilha(id)
      expect(largura + recuo).toBeLessThanOrEqual(100)
      expect(largura).toBeGreaterThanOrEqual(86)
      expect(formatoNaPilha(id)).toEqual({ largura, recuo })
    }
  })
})
