import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { livro } from '../testes/fabricas'
import Indicacoes from './Indicacoes'

function acervo(livros, extra = {}) {
  return { livros, carregando: false, erro: null, recarregar: vi.fn(), ...extra }
}

function renderizar(props = {}) {
  const aoQuererLer = vi.fn()
  const resultado = render(
    <Indicacoes
      acervo={acervo([livro(1, { vendidos: 9 }), livro(2, { vendidos: 3 })])}
      focarTitulo={false}
      idsNaPilha={[]}
      contem={() => false}
      aoQuererLer={aoQuererLer}
      {...props}
    />
  )
  return { ...resultado, aoQuererLer }
}

const tituloAtual = () => document.getElementById('indicacao-titulo')?.textContent

describe('Indicacoes', () => {
  it('fase 1 (API sem humores): sem chips, balão adaptado, começa pelo mais vendido', () => {
    renderizar()

    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.getByText('Oi! Separei os mais queridos do sebo pra você.')).not.toBeNull()
    expect(screen.getByText('Indicação 1 de 2')).not.toBeNull()
    expect(tituloAtual()).toBe('Livro 1')
  })

  it('"Agora não" pula; "Quero ler" põe na pilha e avança', () => {
    const { aoQuererLer } = renderizar({
      acervo: acervo([livro(1, { vendidos: 9 }), livro(2, { vendidos: 3 }), livro(3, { vendidos: 1 })]),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(tituloAtual()).toBe('Livro 2')

    fireEvent.click(screen.getByRole('button', { name: 'Quero ler' }))
    expect(aoQuererLer).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
    expect(screen.getByText('Indicação 3 de 3')).not.toBeNull()
  })

  it('no fim do baralho, oferece "Ver de novo" (com foco) e a biblioteca', () => {
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))

    expect(screen.getByText('Acabaram as indicações por agora.')).not.toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(screen.getByRole('link', { name: 'Abrir a biblioteca' }).getAttribute('href')).toBe('#/biblioteca')

    fireEvent.click(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(screen.getByText('Indicação 1 de 2')).not.toBeNull()
  })

  it('fase 2 (API com humores): chips aparecem, filtram o baralho e mostram o motivo', () => {
    renderizar({
      acervo: acervo([
        livro(1, { humores: ['rir'], motivo: 'Para rir alto.' }),
        livro(2, { humores: ['amor'], motivo: 'Para suspirar.' }),
      ]),
    })

    const chipRir = screen.getByRole('button', { name: 'Quero rir' })
    expect(chipRir.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('“Para rir alto.”')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Quero me apaixonar' }))

    expect(tituloAtual()).toBe('Livro 2')
    expect(screen.getByText('“Para suspirar.”')).not.toBeNull()
    expect(screen.getByText('Indicação 1 de 1')).not.toBeNull()
  })

  it('carregando, erro (com "Tentar de novo") e nada em estoque', () => {
    const { unmount } = renderizar({ acervo: acervo([], { carregando: true }) })
    expect(screen.getByText('A Tracinha está escolhendo…')).not.toBeNull()
    unmount()

    const comErro = acervo([], { erro: new Error('falhou') })
    const segundo = renderizar({ acervo: comErro })
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(comErro.recarregar).toHaveBeenCalled()
    segundo.unmount()

    renderizar({ acervo: acervo([livro(1, { quantidade: 0 })]) })
    expect(screen.getByText('A Tracinha não tem indicações em estoque agora.')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Ver de novo' })).toBeNull()
  })
})
