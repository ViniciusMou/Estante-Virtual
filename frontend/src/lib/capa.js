// Paleta das capas tipográficas [fundo, texto]. A cor sai do id do livro
// (id % 12), então o mesmo livro tem sempre a mesma cor na grade, no baralho e na pilha.
export const PALETA_CAPAS = [
  { fundo: '#654476', texto: '#f6efe3' },
  { fundo: '#2f5d50', texto: '#f6efe3' },
  { fundo: '#c9a66b', texto: '#2b2230' },
  { fundo: '#8c3b2e', texto: '#f6efe3' },
  { fundo: '#3f6e8c', texto: '#fdf8ef' },
  { fundo: '#e7d6c0', texto: '#3a2c25' },
  { fundo: '#9a5530', texto: '#fff8ee' },
  { fundo: '#d9b8c4', texto: '#3a2430' },
  { fundo: '#2b3a2f', texto: '#e8e2c8' },
  { fundo: '#3b2a3f', texto: '#f0e4d4' },
  { fundo: '#7a6a3a', texto: '#fbf6e9' },
  { fundo: '#f0c987', texto: '#3b2a1e' },
]

export function corDaCapa(id) {
  const indice = Math.abs(Math.trunc(Number(id) || 0)) % PALETA_CAPAS.length
  return PALETA_CAPAS[indice]
}
