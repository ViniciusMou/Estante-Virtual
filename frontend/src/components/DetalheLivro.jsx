import { createPortal } from 'react-dom'
import { useDialogo } from '../hooks/useDialogo'
import { formatarMoeda, textoLeitores } from '../lib/texto'
import Capa from './Capa'
import Selo from './Selo'
import { IconeMais } from './Icones'
import botoes from '../estilos/botoes.module.css'
import modal from '../estilos/modal.module.css'
import estilos from './DetalheLivro.module.css'

export default function DetalheLivro({ livro, naPilha, aoAlternarPilha, aoFechar }) {
  const refJanela = useDialogo(aoFechar)
  const esgotado = livro.quantidade <= 0

  // Portal no <body>: a janela fica fora do cabeçalho fixo e de qualquer
  // overflow da página, e o fundo escurecido cobre tudo.
  return createPortal(
    <div
      className={modal.fundo}
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar()
      }}
    >
      <section
        ref={refJanela}
        className={`${modal.janela} ${estilos.janela}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalhe-titulo"
        tabIndex={-1}
      >
        <div className={estilos.capa}>
          <Capa livro={livro} />
        </div>

        <div className={estilos.conteudo}>
          {/* Sem a frase da Tracinha (fase 2), o rótulo não promete uma opinião. */}
          <p className={modal.olho}>{livro.motivo ? 'A TRACINHA DIZ' : 'NO ACERVO DO SEBO'}</p>
          <h2 id="detalhe-titulo" className={estilos.titulo}>
            {livro.titulo}
          </h2>
          <p className={estilos.autor}>
            {livro.autor} · {textoLeitores(livro.vendidos)}
          </p>

          {livro.motivo && <p className={estilos.motivo}>“{livro.motivo}”</p>}

          <div className={estilos.preco}>
            <span>{formatarMoeda(livro.preco)}</span>
            <Selo quantidade={livro.quantidade} />
          </div>

          <div className={estilos.botoes}>
            <button type="button" className={botoes.contorno} onClick={aoFechar}>
              Fechar
            </button>

            {naPilha ? (
              <button type="button" className={botoes.roxo} onClick={() => aoAlternarPilha(livro)}>
                Tirar da pilha
              </button>
            ) : (
              <button
                type="button"
                className={botoes.verde}
                disabled={esgotado}
                onClick={() => aoAlternarPilha(livro)}
              >
                {esgotado ? (
                  'Esgotado'
                ) : (
                  <>
                    <IconeMais tamanho={20} />
                    Quero ler
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>,
    document.body
  )
}
