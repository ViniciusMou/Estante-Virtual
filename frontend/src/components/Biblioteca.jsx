import { useEffect, useRef, useState } from 'react'
import { useLivros } from '../hooks/useLivros'
import { useValorAtrasado } from '../hooks/useValorAtrasado'
import { aplicarFiltro, FILTROS } from '../lib/filtros'
import { contar } from '../lib/texto'
import GradeLivros from './GradeLivros'
import { IconeLupa, IconeVoltar } from './Icones'
import botoes from '../estilos/botoes.module.css'
import estilos from './Biblioteca.module.css'

export default function Biblioteca({ totalAcervo, focarTitulo, contem, aoAlternarPilha, aoAbrirDetalhe }) {
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('tudo')
  const termo = useValorAtrasado(busca.trim())
  const catalogo = useLivros({ busca: termo })
  const visiveis = aplicarFiltro(catalogo.livros, filtro)
  const refTitulo = useRef(null)

  // Ao chegar pela navegação, o foco vai para o título: leitores de tela
  // anunciam a tela nova em vez de ficarem presos no botão clicado.
  useEffect(() => {
    if (focarTitulo) refTitulo.current?.focus({ preventScroll: true })
  }, [focarTitulo])

  const temMotivo = catalogo.livros.some((livro) => livro.motivo)
  const primeiraCarga = catalogo.carregando && catalogo.livros.length === 0
  const filtrando = filtro !== 'tudo'

  let contagem = 'Carregando…'
  if (!catalogo.carregando) {
    contagem = filtrando
      ? `${visiveis.length} de ${contar(catalogo.total, 'livro', 'livros')}`
      : contar(catalogo.total, 'livro', 'livros')
  }

  return (
    <section className={estilos.biblioteca} aria-labelledby="biblioteca-titulo">
      <a className={estilos.voltar} href="#/">
        <IconeVoltar />
        Voltar às indicações da Tracinha
      </a>

      <div className={estilos.topo}>
        <div className={estilos.apresentacao}>
          <h1 id="biblioteca-titulo" ref={refTitulo} tabIndex={-1} className={estilos.titulo}>
            Biblioteca
          </h1>
          <p className={estilos.descricao}>
            Todo o acervo do sebo
            {totalAcervo > 0 && `, ${contar(totalAcervo, 'título', 'títulos')}`}. Toque numa capa
            para ver {temMotivo ? 'o que a Tracinha acha do livro' : 'os detalhes do livro'}.
          </p>
        </div>

        <label className={estilos.busca}>
          <IconeLupa />
          <span className="visualmente-oculto">Buscar por título ou autor</span>
          <input
            type="search"
            placeholder="Título ou autor"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            autoComplete="off"
          />
        </label>
      </div>

      <div className={estilos.filtros}>
        <div className={estilos.chips} role="group" aria-label="Filtrar livros">
          {FILTROS.map(({ id, rotulo }) => (
            <button
              key={id}
              type="button"
              className={botoes.chip}
              aria-pressed={filtro === id}
              onClick={() => setFiltro(id)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <p className={estilos.contagem} aria-live="polite">
          {contagem}
        </p>
      </div>

      {filtrando && catalogo.temMais && (
        <p className={estilos.nota}>
          O filtro vale para os {catalogo.livros.length} livros já carregados. Carregue mais para
          filtrar o resto do acervo.
        </p>
      )}

      {primeiraCarga && <p className={estilos.estado}>Abrindo a biblioteca…</p>}

      {catalogo.erro && (
        <div className={estilos.estado} role="alert">
          <p>Não conseguimos abrir a biblioteca agora. {catalogo.erro.message}</p>
          <button type="button" className={botoes.contorno} onClick={catalogo.recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {!catalogo.carregando && !catalogo.erro && visiveis.length === 0 && (
        <div className={estilos.estado}>
          {termo ? (
            <>
              <p>Nenhum livro encontrado para “{termo}”.</p>
              <button type="button" className={botoes.contorno} onClick={() => setBusca('')}>
                Limpar busca
              </button>
            </>
          ) : (
            <p>
              Nenhum livro com esse filtro. Que tal{' '}
              <a className={botoes.link} href="#/">
                pedir uma indicação para a Tracinha
              </a>
              ?
            </p>
          )}
        </div>
      )}

      {visiveis.length > 0 && (
        <div className={estilos.resultados} aria-busy={catalogo.carregando}>
          <GradeLivros
            livros={visiveis}
            contem={contem}
            aoAlternarPilha={aoAlternarPilha}
            aoAbrirDetalhe={aoAbrirDetalhe}
          />
        </div>
      )}

      {catalogo.temMais && (
        <div className={estilos.mais}>
          <button
            type="button"
            className={botoes.contorno}
            onClick={catalogo.carregarMais}
            disabled={catalogo.carregandoMais}
          >
            {catalogo.carregandoMais ? 'Carregando…' : 'Carregar mais livros'}
          </button>
          {catalogo.erroMais && (
            <p role="alert">Não deu para carregar mais agora. Tente de novo.</p>
          )}
        </div>
      )}
    </section>
  )
}
