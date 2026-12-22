// Livro já normalizado (como sai de lib/livro.js), com valores padrão
// que cada teste sobrescreve só no que importa para ele.
export function livro(id, extra = {}) {
  return {
    id,
    titulo: `Livro ${id}`,
    autor: `Autor ${id}`,
    preco: 10,
    quantidade: 5,
    vendidos: 0,
    capaUrl: null,
    humores: null,
    motivo: null,
    ...extra,
  }
}
