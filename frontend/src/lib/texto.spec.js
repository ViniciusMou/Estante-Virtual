import { describe, expect, it } from 'vitest'
import { contar, formatarMoeda, textoLeitores } from './texto'

// O Intl usa espaço não separável depois do "R$".
const semNbsp = (texto) => texto.replace(/\s/g, ' ')

describe('texto', () => {
  it('formata em reais e trata valor inválido como zero', () => {
    expect(semNbsp(formatarMoeda(32.5))).toBe('R$ 32,50')
    expect(semNbsp(formatarMoeda('49.90'))).toBe('R$ 49,90')
    expect(semNbsp(formatarMoeda(1234.5))).toBe('R$ 1.234,50')
    expect(semNbsp(formatarMoeda('abc'))).toBe('R$ 0,00')
  })

  it('plural', () => {
    expect(contar(1, 'livro', 'livros')).toBe('1 livro')
    expect(contar(0, 'livro', 'livros')).toBe('0 livros')
    expect(contar(12, 'título', 'títulos')).toBe('12 títulos')
  })

  it('"N leitores já levaram" sem frase estranha para 0 e 1', () => {
    expect(textoLeitores(0)).toBe('seja o primeiro a levar')
    expect(textoLeitores(1)).toBe('1 leitor já levou')
    expect(textoLeitores(4)).toBe('4 leitores já levaram')
  })
})
