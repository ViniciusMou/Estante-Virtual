import { useCallback, useEffect, useMemo, useState } from 'react'
import { buscarLivro } from '../services/api'
import { lerPilha, salvarPilha } from '../lib/pilha'

function obterArmazenamento() {
  // Em algumas abas anônimas, só acessar localStorage já lança erro.
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Consulta a API para cada livro da pilha e classifica o resultado. Não mexe em
// estado: quem chama decide se aplica (a resposta pode chegar depois de cancelada).
async function consultarPilha(ids, signal) {
  const respostas = await Promise.all(
    ids.map((id) =>
      buscarLivro(id, { signal }).then(
        (livro) => ({ id, livro }),
        (erro) => ({ id, erro })
      )
    )
  )

  const atualizados = {}
  const sairam = new Set()
  const titulos = []

  for (const { id, livro, erro } of respostas) {
    // Falha de rede: o livro continua na pilha; a próxima revalidação resolve.
    if (erro) continue

    if (livro && livro.quantidade > 0) {
      atualizados[id] = livro
    } else {
      sairam.add(id)
      titulos.push(livro ? livro.titulo : null)
    }
  }

  return { atualizados, sairam, titulos }
}

// A pilha de leitura (substitui o carrinho): um exemplar por título.
// Persiste só os ids; preço e estoque vêm sempre da API, e livros esgotados ou
// que saíram do acervo são retirados na revalidação.
export function usePilha() {
  const [idsIniciais] = useState(() => lerPilha(obterArmazenamento()))
  const [ids, setIds] = useState(idsIniciais)
  const [dados, setDados] = useState({})
  // Livros retirados automaticamente na última revalidação (título, ou null se
  // o livro nem existe mais), para a pilha explicar o que aconteceu.
  const [retirados, setRetirados] = useState([])

  useEffect(() => {
    salvarPilha(obterArmazenamento(), ids)
  }, [ids])

  const aplicarConsulta = useCallback(({ atualizados, sairam, titulos }) => {
    setDados((atual) => ({ ...atual, ...atualizados }))

    if (sairam.size > 0) {
      setIds((atual) => atual.filter((id) => !sairam.has(id)))
      setRetirados(titulos)
    }
  }, [])

  // Ao abrir o site, confere preço e estoque atuais de tudo o que estava salvo.
  useEffect(() => {
    if (idsIniciais.length === 0) return

    const controle = new AbortController()

    consultarPilha(idsIniciais, controle.signal).then((resultado) => {
      if (!controle.signal.aborted) aplicarConsulta(resultado)
    })

    return () => controle.abort()
  }, [idsIniciais, aplicarConsulta])

  const naPilha = useMemo(() => new Set(ids), [ids])
  const itens = ids.map((id) => dados[id]).filter(Boolean)
  const total = itens.reduce((soma, livro) => soma + livro.preco, 0)

  const adicionar = useCallback((livro) => {
    if (livro.quantidade <= 0) return false

    setDados((atual) => ({ ...atual, [livro.id]: livro }))
    setIds((atual) => (atual.includes(livro.id) ? atual : [...atual, livro.id]))
    return true
  }, [])

  const remover = useCallback((id) => {
    setIds((atual) => atual.filter((item) => item !== id))
  }, [])

  return {
    ids,
    itens,
    total,
    quantidade: itens.length,
    contem: (id) => naPilha.has(id),
    adicionar,
    remover,
    // Usado ao abrir o checkout: o total mostrado precisa refletir o preço atual.
    revalidar: () => consultarPilha(ids).then(aplicarConsulta),
    retirados,
    dispensarRetirados: () => setRetirados([]),
  }
}
