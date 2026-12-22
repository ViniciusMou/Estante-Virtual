export const TAMANHO_BARALHO = 5

// Humores da fase 2. Os ids são os que a API vai devolver em livro.humores.
export const HUMORES = [
  { id: 'rir', rotulo: 'Quero rir' },
  { id: 'amor', rotulo: 'Quero me apaixonar' },
  { id: 'arrepio', rotulo: 'Quero um arrepio' },
  { id: 'pensar', rotulo: 'Quero pensar na vida' },
  { id: 'inquietar', rotulo: 'Quero me indignar' },
]

// Monta o baralho de indicações: só livros com estoque, fora da pilha e, se houver
// humor escolhido, daquele humor; os mais vendidos primeiro. Na fase 1 a API ainda
// não manda humores, então o baralho é simplesmente "os mais queridos em estoque".
export function montarBaralho(livros, idsNaPilha, { humor = null, limite = TAMANHO_BARALHO } = {}) {
  const naPilha = new Set(idsNaPilha)

  return livros
    .filter((livro) => livro.quantidade > 0 && !naPilha.has(livro.id))
    .filter((livro) => !humor || (livro.humores ?? []).includes(humor))
    .sort((a, b) => b.vendidos - a.vendidos || a.id - b.id)
    .slice(0, limite)
}
