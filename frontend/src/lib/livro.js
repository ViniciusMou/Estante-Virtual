// Normaliza um livro vindo da API na fronteira do front: o MySQL devolve DECIMAL
// como texto ("32.50") e o estoque pode vir NULL. Daqui para dentro, os componentes
// recebem números de verdade e não precisam repetir Number(...) em todo lugar.
export function normalizarLivro(livro) {
  return {
    id: Number(livro.id),
    titulo: String(livro.titulo ?? ''),
    autor: String(livro.autor ?? ''),
    preco: Number(livro.preco) || 0,
    quantidade: Math.max(0, Number(livro.quantidade) || 0),
    vendidos: Math.max(0, Number(livro.vendidos) || 0),
    capaUrl: livro.capa_url || null,
    // Campos da fase 2 (indicações por humor). Enquanto a API não os envia,
    // ficam null e a interface esconde o que depende deles.
    humores: Array.isArray(livro.humores) ? livro.humores : null,
    motivo: livro.motivo ? String(livro.motivo) : null,
  }
}

export function temEstoque(livro) {
  return livro.quantidade > 0
}

// Junta páginas da API sem repetir livros: com paginação por OFFSET, um cadastro
// feito entre duas páginas pode empurrar um livro já recebido para a página seguinte.
export function juntarSemRepetir(atuais, novos) {
  const vistos = new Set(atuais.map((livro) => livro.id))
  return [...atuais, ...novos.filter((livro) => !vistos.has(livro.id))]
}
