import { useCallback, useEffect, useState } from 'react'
import { lerRota, ROTAS } from '../lib/rota'

// Telas pelo hash da URL (#/ e #/biblioteca), sem react-router: o botão Voltar
// do navegador funciona e não há dependência nova para duas telas.
export function useRota() {
  const [estado, setEstado] = useState(() => ({
    rota: lerRota(window.location.hash) ?? 'indicacoes',
    navegou: false,
  }))

  useEffect(() => {
    function aoMudarHash() {
      const rota = lerRota(window.location.hash)

      // Âncoras (#pilha, #topo) só rolam a página: a tela continua a mesma.
      if (!rota) return

      setEstado((atual) => (atual.rota === rota ? atual : { rota, navegou: true }))
    }

    window.addEventListener('hashchange', aoMudarHash)
    return () => window.removeEventListener('hashchange', aoMudarHash)
  }, [])

  // Tela nova começa do topo.
  useEffect(() => {
    if (estado.navegou) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [estado.rota, estado.navegou])

  const irPara = useCallback((destino) => {
    const hash = ROTAS[destino]

    if (lerRota(window.location.hash) === destino) {
      // Já está na tela: só volta ao topo (e normaliza o hash, sem novo histórico).
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    window.location.hash = hash
  }, [])

  return { rota: estado.rota, navegou: estado.navegou, irPara }
}
