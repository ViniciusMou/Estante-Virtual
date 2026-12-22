export const CHAVE_PILHA = 'tracinha-pilha'
export const CHAVE_CARRINHO_ANTIGO = 'tracinha-carrinho'

function idsValidos(lista) {
  if (!Array.isArray(lista)) return []

  const ids = lista
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)

  return [...new Set(ids)]
}

function lerJson(armazenamento, chave) {
  try {
    return JSON.parse(armazenamento.getItem(chave))
  } catch {
    return null
  }
}

// Lê a pilha salva (só os ids: preço e estoque sempre vêm da API, para não
// mostrar valores velhos como o carrinho antigo fazia). Na primeira vez, migra o
// carrinho antigo: cada título vira um exemplar e a chave antiga é apagada, para
// a migração não se repetir.
export function lerPilha(armazenamento) {
  if (!armazenamento) return []

  const salva = lerJson(armazenamento, CHAVE_PILHA)
  if (salva !== null) return idsValidos(salva)

  const carrinho = lerJson(armazenamento, CHAVE_CARRINHO_ANTIGO)
  const ids = idsValidos(Array.isArray(carrinho) ? carrinho.map((item) => item?.id) : [])

  try {
    armazenamento.setItem(CHAVE_PILHA, JSON.stringify(ids))
    armazenamento.removeItem(CHAVE_CARRINHO_ANTIGO)
  } catch {
    // Armazenamento cheio ou bloqueado (aba anônima): a pilha segue só em memória.
  }

  return ids
}

export function salvarPilha(armazenamento, ids) {
  if (!armazenamento) return

  try {
    armazenamento.setItem(CHAVE_PILHA, JSON.stringify(ids))
  } catch {
    // Mesmo caso acima: sem persistência, mas sem quebrar a página.
  }
}

// Largura e recuo de cada livro na pilha desenhada. Derivados do id (e não de
// Math.random) para a pilha não "tremer" a cada renderização.
export function formatoNaPilha(id) {
  const n = Math.abs(Math.trunc(Number(id) || 0))
  const recuo = (n * 7) % 9
  const largura = 100 - recuo - ((n * 3) % 6)

  return { largura, recuo }
}
