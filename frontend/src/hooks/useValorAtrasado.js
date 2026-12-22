import { useEffect, useState } from 'react'

// Debounce: devolve o valor só depois que ele parar de mudar por `atraso` ms.
// Usado na busca da Biblioteca para não disparar uma requisição por tecla.
export function useValorAtrasado(valor, atraso = 350) {
  const [atrasado, setAtrasado] = useState(valor)

  useEffect(() => {
    const temporizador = setTimeout(() => setAtrasado(valor), atraso)
    return () => clearTimeout(temporizador)
  }, [valor, atraso])

  return atrasado
}
