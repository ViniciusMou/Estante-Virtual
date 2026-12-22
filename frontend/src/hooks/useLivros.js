import { useEffect, useState } from 'react'
import { LIMITE_PADRAO, listarLivros } from '../services/api'
import { juntarSemRepetir } from '../lib/livro'

const RESULTADO_VAZIO = { chave: null, livros: [], total: 0, pagina: 0, erro: null }

// Lista livros da API com busca no servidor e "Carregar mais" (paginação).
// O estado "carregando" é derivado (a resposta guardada é de outra busca?),
// em vez de ligado/desligado dentro do efeito: evita renderizações extras e
// respostas atrasadas de uma busca antiga sobrescrevendo a atual.
export function useLivros({ busca = '', limite = LIMITE_PADRAO } = {}) {
  const [tentativa, setTentativa] = useState(0)
  const [resultado, setResultado] = useState(RESULTADO_VAZIO)
  const [maisPaginas, setMaisPaginas] = useState({ carregando: false, erro: null })

  const chave = `${busca}\u0000${limite}\u0000${tentativa}`

  useEffect(() => {
    const controle = new AbortController()

    listarLivros({ busca, limite, pagina: 1, signal: controle.signal })
      .then(({ livros, total }) => {
        // O abort cancela o fetch pendente, mas não uma resposta que já chegou e
        // está sendo processada: sem esta checagem, uma busca antiga e lenta
        // sobrescreveria a atual.
        if (controle.signal.aborted) return
        setResultado({ chave, livros, total, pagina: 1, erro: null })
      })
      .catch((erro) => {
        if (controle.signal.aborted || erro.name === 'AbortError') return
        setResultado({ ...RESULTADO_VAZIO, chave, erro })
      })

    return () => controle.abort()
  }, [busca, limite, chave])

  const carregando = resultado.chave !== chave
  const temMais =
    !carregando && !resultado.erro && resultado.livros.length < resultado.total

  async function carregarMais() {
    if (!temMais || maisPaginas.carregando) return

    const chaveDaLista = resultado.chave
    setMaisPaginas({ carregando: true, erro: null })

    try {
      const { livros, total } = await listarLivros({
        busca,
        limite,
        pagina: resultado.pagina + 1,
      })

      // Se a busca mudou enquanto a página chegava, a página é descartada.
      setResultado((atual) =>
        atual.chave !== chaveDaLista
          ? atual
          : {
              ...atual,
              total,
              pagina: atual.pagina + 1,
              livros: juntarSemRepetir(atual.livros, livros),
            }
      )
      setMaisPaginas({ carregando: false, erro: null })
    } catch (erro) {
      setMaisPaginas({ carregando: false, erro })
    }
  }

  return {
    livros: resultado.livros,
    total: resultado.total,
    erro: carregando ? null : resultado.erro,
    carregando,
    temMais,
    carregandoMais: maisPaginas.carregando,
    erroMais: maisPaginas.erro,
    carregarMais,
    recarregar: () => setTentativa((atual) => atual + 1),
  }
}
