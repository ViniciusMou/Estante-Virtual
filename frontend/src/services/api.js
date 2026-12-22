import { normalizarLivro } from '../lib/livro'

// Endereço base da API, sem "/livros". Vem do .env do front (VITE_API_URL).
// Tudo que começa com VITE_ é embutido no JavaScript público do site:
// aqui só entra endereço, nunca chave ou senha.
const URL_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '')

export const LIMITE_PADRAO = 24
export const LIMITE_MAXIMO = 100

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.name = 'ErroApi'
    this.status = status
  }
}

async function obterJson(caminho, { signal } = {}) {
  let resposta

  try {
    resposta = await fetch(`${URL_BASE}${caminho}`, {
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (erro) {
    // Cancelamento é intencional (o usuário mudou a busca): não vira mensagem de erro.
    if (erro.name === 'AbortError') throw erro
    throw new ErroApi('Não foi possível falar com o sebo. Confira sua conexão.', 0)
  }

  if (!resposta.ok) {
    throw new ErroApi(`O sebo respondeu com um erro (${resposta.status}).`, resposta.status)
  }

  return resposta.json()
}

// GET /livros?busca=&pagina=&limite= -> { livros, total }
export async function listarLivros({
  busca = '',
  pagina = 1,
  limite = LIMITE_PADRAO,
  signal,
} = {}) {
  const parametros = new URLSearchParams({
    pagina: String(pagina),
    limite: String(limite),
  })
  const termo = busca.trim()

  if (termo) parametros.set('busca', termo)

  const dados = await obterJson(`/livros?${parametros}`, { signal })

  return {
    livros: (dados.livros ?? []).map(normalizarLivro),
    total: Number(dados.total) || 0,
  }
}

// GET /livros/:id -> livro, ou null se ele não existe mais.
export async function buscarLivro(id, { signal } = {}) {
  try {
    const livro = await obterJson(`/livros/${encodeURIComponent(id)}`, { signal })
    return normalizarLivro(livro)
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null
    throw erro
  }
}
