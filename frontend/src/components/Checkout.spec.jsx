import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { livro } from '../testes/fabricas'
import Checkout from './Checkout'

const semNbsp = (texto) => texto.replace(/\s/g, ' ')

describe('Checkout', () => {
  const itens = [livro(1, { titulo: 'Iracema', preco: 19.9 }), livro(2, { titulo: 'Senhora', preco: 22 })]

  it('mostra os livros da pilha, o total e os campos do formulário atual', () => {
    render(<Checkout itens={itens} total={41.9} aoFechar={() => {}} />)
    const dialogo = screen.getByRole('dialog', { name: 'Levar a pilha' })

    expect(dialogo.textContent).toContain('Iracema')
    expect(dialogo.textContent).toContain('Senhora')
    expect(semNbsp(dialogo.textContent)).toContain('R$ 41,90')
    for (const rotulo of ['Nome completo', 'Telefone / WhatsApp', 'CEP', 'Endereço', 'Número e complemento']) {
      expect(screen.getByLabelText(rotulo).required).toBe(true)
    }
  })

  it('"Confirmar pedido" não envia nada nem recarrega a página: só avisa', () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    render(<Checkout itens={itens} total={41.9} aoFechar={() => {}} />)

    // fireEvent devolve false quando o evento foi cancelado (preventDefault):
    // é isso que impede o navegador de recarregar a página.
    const seguiuPadrao = fireEvent.submit(screen.getByRole('dialog').querySelector('form'))

    expect(seguiuPadrao).toBe(false)
    expect(fetch).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toContain('nenhum dado foi enviado')
  })

  it('pilha que ficou vazia (livros esgotaram) não deixa confirmar', () => {
    render(<Checkout itens={[]} total={0} aoFechar={() => {}} />)

    expect(screen.getByRole('dialog').textContent).toContain('Sua pilha ficou vazia')
    expect(screen.getByRole('button', { name: 'Confirmar pedido' }).disabled).toBe(true)
  })

  it('"Voltar à pilha" e Esc fecham', () => {
    const aoFechar = vi.fn()
    render(<Checkout itens={itens} total={41.9} aoFechar={aoFechar} />)

    fireEvent.click(screen.getByRole('button', { name: 'Voltar à pilha' }))
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(aoFechar).toHaveBeenCalledTimes(2)
  })
})
