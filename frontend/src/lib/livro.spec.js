import { describe, expect, it } from 'vitest'
import { livro } from '../testes/fabricas'
import { juntarSemRepetir, normalizarLivro, temEstoque } from './livro'

describe('normalizarLivro', () => {
  it('converte o formato da API (DECIMAL como texto, snake_case) para o do front', () => {
    expect(
      normalizarLivro({
        id: '9',
        titulo: 'Dom Casmurro',
        autor: 'Machado de Assis',
        preco: '32.50',
        quantidade: '3',
        vendidos: 12,
        capa_url: 'https://exemplo.com/c.jpg',
        isbn: '123',
      })
    ).toEqual({
      id: 9,
      titulo: 'Dom Casmurro',
      autor: 'Machado de Assis',
      preco: 32.5,
      quantidade: 3,
      vendidos: 12,
      capaUrl: 'https://exemplo.com/c.jpg',
      humores: null,
      motivo: null,
    })
  })

  it('estoque NULL ou negativo vira 0; textos ausentes viram vazio; capa vazia vira null', () => {
    const resultado = normalizarLivro({ id: 1, titulo: null, preco: 'x', quantidade: null, vendidos: -3, capa_url: '' })
    expect(resultado).toMatchObject({ titulo: '', autor: '', preco: 0, quantidade: 0, vendidos: 0, capaUrl: null })
  })

  it('já entende os campos da fase 2 quando a API os enviar', () => {
    const resultado = normalizarLivro({ id: 1, humores: ['rir'], motivo: 'Para rir alto.' })
    expect(resultado.humores).toEqual(['rir'])
    expect(resultado.motivo).toBe('Para rir alto.')
  })
})

describe('temEstoque', () => {
  it('só com quantidade maior que zero', () => {
    expect(temEstoque(livro(1, { quantidade: 1 }))).toBe(true)
    expect(temEstoque(livro(1, { quantidade: 0 }))).toBe(false)
  })
})

describe('juntarSemRepetir', () => {
  it('junta páginas sem duplicar e mantém a ordem', () => {
    const resultado = juntarSemRepetir([livro(1), livro(2)], [livro(2), livro(3)])
    expect(resultado.map((item) => item.id)).toEqual([1, 2, 3])
  })
})
