import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PALETA_CAPAS } from '../lib/capa'
import { livro } from '../testes/fabricas'
import Capa from './Capa'

const imagem = (container) => container.querySelector('img')

// jsdom não baixa imagens: o teste define a largura que o navegador teria lido.
function carregar(img, largura) {
  Object.defineProperty(img, 'naturalWidth', { value: largura, configurable: true })
  fireEvent.load(img)
}

describe('Capa', () => {
  it('sem capa_url: desenha a capa tipográfica na cor do livro', () => {
    const { container } = render(
      <Capa livro={livro(13, { titulo: 'Senhora', autor: 'José de Alencar' })} />
    )

    expect(imagem(container)).toBeNull()
    expect(container.textContent).toContain('José de Alencar')
    expect(container.textContent).toContain('Senhora')
    expect(container.firstChild.style.getPropertyValue('--capa-fundo')).toBe(PALETA_CAPAS[1].fundo)
  })

  it('com capa_url: a foto vai por cima, e a tipográfica fica embaixo enquanto carrega', () => {
    const { container } = render(<Capa livro={livro(1, { capaUrl: 'https://exemplo.com/a.jpg' })} />)

    expect(imagem(container).getAttribute('src')).toBe('https://exemplo.com/a.jpg')
    expect(container.textContent).toContain('Livro 1')
  })

  it('se a foto falha, sobra só a capa tipográfica', () => {
    const { container } = render(<Capa livro={livro(1, { capaUrl: 'https://exemplo.com/quebrada.jpg' })} />)

    fireEvent.error(imagem(container))

    expect(imagem(container)).toBeNull()
    expect(container.textContent).toContain('Livro 1')
  })

  it('BUG ORIGINAL: depois que uma capa falha, a próxima na mesma instância mostra a foto', () => {
    const { container, rerender } = render(
      <Capa livro={livro(1, { capaUrl: 'https://exemplo.com/quebrada.jpg' })} />
    )
    fireEvent.error(imagem(container))

    rerender(<Capa livro={livro(2, { capaUrl: 'https://exemplo.com/valida.jpg' })} />)

    expect(imagem(container)?.getAttribute('src')).toBe('https://exemplo.com/valida.jpg')
  })

  it('imagem "de mentira" (pixel de 1px) conta como capa ausente', () => {
    const { container } = render(<Capa livro={livro(1, { capaUrl: 'https://exemplo.com/pixel.gif' })} />)

    carregar(imagem(container), 1)

    expect(imagem(container)).toBeNull()
  })

  it('imagem real permanece', () => {
    const { container } = render(<Capa livro={livro(1, { capaUrl: 'https://exemplo.com/capa.jpg' })} />)

    carregar(imagem(container), 720)

    expect(imagem(container)).not.toBeNull()
  })
})
