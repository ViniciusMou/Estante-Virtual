import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { livro } from '../testes/fabricas'
import DetalheLivro from './DetalheLivro'

const hobbit = livro(2, { titulo: 'O Hobbit', autor: 'J. R. R. Tolkien', vendidos: 5, preco: 49.9 })

// Simula a grade: um botão abre o detalhe e deve receber o foco de volta.
function Cenario({ livroDoTeste = hobbit, naPilha = false, aoAlternarPilha = () => {} }) {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        Abrir detalhe
      </button>
      {aberto && (
        <DetalheLivro
          livro={livroDoTeste}
          naPilha={naPilha}
          aoAlternarPilha={aoAlternarPilha}
          aoFechar={() => setAberto(false)}
        />
      )}
    </>
  )
}

function abrir() {
  const botao = screen.getByRole('button', { name: 'Abrir detalhe' })
  botao.focus()
  fireEvent.click(botao)
  return botao
}

describe('DetalheLivro', () => {
  beforeEach(() => {
    // jsdom não calcula layout; o modal só considera focáveis os elementos visíveis.
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}])
  })

  it('abre como diálogo modal com título, autor e "N leitores já levaram"', () => {
    render(<Cenario />)
    abrir()

    const dialogo = screen.getByRole('dialog', { name: 'O Hobbit' })
    expect(dialogo.getAttribute('aria-modal')).toBe('true')
    expect(dialogo.textContent).toContain('J. R. R. Tolkien · 5 leitores já levaram')
    // Sem a frase da Tracinha (fase 1), o rótulo não promete opinião.
    expect(dialogo.textContent).toContain('NO ACERVO DO SEBO')
  })

  it('com a frase da Tracinha (fase 2), mostra "A TRACINHA DIZ" e o motivo', () => {
    render(<Cenario livroDoTeste={{ ...hobbit, motivo: 'Uma aventura para ler de uma vez.' }} />)
    abrir()

    const dialogo = screen.getByRole('dialog')
    expect(dialogo.textContent).toContain('A TRACINHA DIZ')
    expect(dialogo.textContent).toContain('“Uma aventura para ler de uma vez.”')
  })

  it('foco entra no modal, o fundo não rola, e Esc fecha devolvendo o foco a quem abriu', () => {
    render(<Cenario />)
    const origem = abrir()

    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(origem)
    expect(document.body.style.overflow).toBe('')
  })

  it('Tab e Shift+Tab ficam presos dentro do modal', () => {
    render(<Cenario />)
    abrir()
    const fechar = screen.getByRole('button', { name: 'Fechar' })
    const quero = screen.getByRole('button', { name: 'Quero ler' })

    quero.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(fechar)

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(quero)
  })

  it('clique no fundo fecha; clique dentro da janela não', () => {
    render(<Cenario />)
    abrir()
    const dialogo = screen.getByRole('dialog')

    fireEvent.mouseDown(dialogo)
    expect(screen.queryByRole('dialog')).not.toBeNull()

    fireEvent.mouseDown(dialogo.parentElement)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('"Quero ler" chama a pilha; esgotado fica desabilitado; na pilha vira "Tirar da pilha"', () => {
    const aoAlternarPilha = vi.fn()
    const { unmount } = render(<Cenario aoAlternarPilha={aoAlternarPilha} />)
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Quero ler' }))
    expect(aoAlternarPilha).toHaveBeenCalledWith(hobbit)
    unmount()

    const segundo = render(<Cenario livroDoTeste={{ ...hobbit, quantidade: 0 }} />)
    abrir()
    expect(screen.getByRole('button', { name: 'Esgotado' }).disabled).toBe(true)
    segundo.unmount()

    render(<Cenario naPilha />)
    abrir()
    expect(screen.getByRole('button', { name: 'Tirar da pilha' })).not.toBeNull()
  })
})
