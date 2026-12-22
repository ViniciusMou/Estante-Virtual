import { useCallback, useEffect, useState } from 'react'

const DURACAO_PADRAO = 2400

// Aviso passageiro ("“Título” entrou na sua pilha"). O id muda a cada aviso, para
// dois avisos iguais seguidos reiniciarem o tempo e serem anunciados de novo.
export function useAviso(duracao = DURACAO_PADRAO) {
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    if (!aviso) return

    const temporizador = setTimeout(() => setAviso(null), duracao)
    return () => clearTimeout(temporizador)
  }, [aviso, duracao])

  const avisar = useCallback((texto) => {
    setAviso((anterior) => ({ id: (anterior?.id ?? 0) + 1, texto }))
  }, [])

  return { aviso, avisar }
}
