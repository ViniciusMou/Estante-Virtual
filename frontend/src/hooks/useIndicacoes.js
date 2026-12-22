import { useState } from 'react'
import { montarBaralho } from '../lib/baralho'

// Baralho de indicações. Antes da primeira interação ele é recalculado a cada
// renderização (se um livro entra na pilha pela Biblioteca, sai do baralho).
// Na primeira vez que a pessoa pula ou aceita, o baralho é congelado: assim pôr um
// livro na pilha não embaralha as posições nem muda o "Indicação X de N".
export function useIndicacoes(livros, idsNaPilha, humor = null) {
  const [congelado, setCongelado] = useState(null)
  const [posicao, setPosicao] = useState(0)

  let baralho = montarBaralho(livros, idsNaPilha, { humor })

  if (congelado) {
    const porId = new Map(livros.map((livro) => [livro.id, livro]))
    baralho = congelado.map((id) => porId.get(id)).filter(Boolean)
  }

  const atual = baralho[posicao] ?? null

  function avancar() {
    if (!congelado) setCongelado(baralho.map((livro) => livro.id))
    setPosicao((anterior) => anterior + 1)
  }

  function reiniciar() {
    setCongelado(null)
    setPosicao(0)
  }

  return {
    atual,
    posicao,
    total: baralho.length,
    acabou: atual === null,
    interagiu: congelado !== null,
    avancar,
    reiniciar,
  }
}
