// Filtros da Biblioteca. Rodam no cliente, sobre as páginas já carregadas:
// enquanto o acervo for pequeno isso cobre tudo; com o acervo grande, o ideal
// é levar esses filtros para a API (ver pontos em aberto).
export const FILTROS = [
  { id: 'tudo', rotulo: 'Tudo' },
  { id: 'ate-25', rotulo: 'Até R$ 25' },
  { id: 'ultimas', rotulo: 'Últimas unidades' },
  { id: 'mais-vendidos', rotulo: 'Mais vendidos' },
]

const PRECO_EM_CONTA = 25

export function aplicarFiltro(livros, filtro) {
  switch (filtro) {
    case 'ate-25':
      return livros.filter((livro) => livro.preco <= PRECO_EM_CONTA)
    case 'ultimas':
      return livros.filter((livro) => livro.quantidade >= 1 && livro.quantidade <= 2)
    case 'mais-vendidos':
      // filter devolve um array novo, então o sort não altera a lista original.
      return livros
        .filter((livro) => livro.vendidos > 0)
        .sort((a, b) => b.vendidos - a.vendidos || a.id - b.id)
    default:
      return livros
  }
}
