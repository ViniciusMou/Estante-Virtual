import { describe, expect, it } from 'vitest'
import { lerRota, ROTAS } from './rota'

describe('lerRota', () => {
  it.each([
    ['', 'indicacoes'],
    ['#', 'indicacoes'],
    ['#/', 'indicacoes'],
    ['#/biblioteca', 'biblioteca'],
    ['#/rota-que-nao-existe', 'indicacoes'],
  ])('"%s" -> %s', (hash, rota) => {
    expect(lerRota(hash)).toBe(rota)
  })

  it.each(['#pilha', '#topo'])('âncora "%s" não é tela (mantém a atual)', (hash) => {
    expect(lerRota(hash)).toBeNull()
  })

  it('as rotas geradas são lidas de volta como a mesma tela', () => {
    for (const [nome, hash] of Object.entries(ROTAS)) expect(lerRota(hash)).toBe(nome)
  })
})
