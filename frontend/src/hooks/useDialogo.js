import { useEffect, useEffectEvent, useRef } from 'react'

const FOCAVEIS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// Comportamento de janela modal acessível: foco inicial dentro da janela, Tab e
// Shift+Tab presos nela, Esc fecha, o fundo não rola e, ao fechar, o foco volta
// para o elemento que abriu a janela (ex.: a capa que foi tocada).
export function useDialogo(aoFechar) {
  const refJanela = useRef(null)
  // useEffectEvent: o efeito usa sempre o aoFechar mais recente sem precisar
  // reinstalar os listeners (e perder o elemento de origem do foco) a cada render.
  const fechar = useEffectEvent(() => aoFechar())

  useEffect(() => {
    const janela = refJanela.current
    const origem = document.activeElement
    const focaveis = () =>
      [...janela.querySelectorAll(FOCAVEIS)].filter(
        (elemento) => elemento.getClientRects().length > 0
      )

    const inicial = janela.querySelector('[data-foco-inicial]') ?? focaveis()[0] ?? janela
    inicial.focus()

    function aoTeclar(evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        fechar()
        return
      }

      if (evento.key !== 'Tab') return

      const lista = focaveis()

      if (lista.length === 0) {
        evento.preventDefault()
        return
      }

      const primeiro = lista[0]
      const ultimo = lista[lista.length - 1]

      if (!janela.contains(document.activeElement)) {
        evento.preventDefault()
        primeiro.focus()
      } else if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    const rolagemAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', aoTeclar)

    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = rolagemAnterior

      if (origem instanceof HTMLElement && document.contains(origem)) {
        origem.focus({ preventScroll: true })
      }
    }
  }, [])

  return refJanela
}
