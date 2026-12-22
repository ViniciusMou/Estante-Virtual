import { useEffect, useRef, useState } from 'react'
import { useIndicacoes } from '../hooks/useIndicacoes'
import { HUMORES } from '../lib/baralho'
import CartaoIndicacao from './CartaoIndicacao'
import botoes from '../estilos/botoes.module.css'
import estilos from './Indicacoes.module.css'

export default function Indicacoes({ acervo, focarTitulo, idsNaPilha, contem, aoQuererLer }) {
  // Fase 1: a API ainda não manda humores. Os chips só aparecem quando ela mandar,
  // sem precisar mexer neste componente.
  const temHumores = acervo.livros.some((livro) => livro.humores !== null)
  const [humorEscolhido, setHumorEscolhido] = useState(HUMORES[0].id)
  const humor = temHumores ? humorEscolhido : null
  const indicacoes = useIndicacoes(acervo.livros, idsNaPilha, humor)
  const refTitulo = useRef(null)

  useEffect(() => {
    if (focarTitulo) refTitulo.current?.focus({ preventScroll: true })
  }, [focarTitulo])

  function escolherHumor(id) {
    setHumorEscolhido(id)
    indicacoes.reiniciar()
  }

  function quererLer(livro) {
    aoQuererLer(livro)
    indicacoes.avancar()
  }

  let baralho

  if (acervo.carregando && acervo.livros.length === 0) {
    baralho = <div className={estilos.estado}>A Tracinha está escolhendo…</div>
  } else if (acervo.erro) {
    baralho = (
      <div className={estilos.estado} role="alert">
        <p>Não consegui buscar as indicações agora.</p>
        <button type="button" className={botoes.contorno} onClick={acervo.recarregar}>
          Tentar de novo
        </button>
      </div>
    )
  } else if (indicacoes.acabou) {
    const nadaParaIndicar = !indicacoes.interagiu && indicacoes.total === 0

    baralho = (
      <div className={estilos.estado}>
        <p className={estilos.fimTexto}>
          {nadaParaIndicar
            ? 'A Tracinha não tem indicações em estoque agora.'
            : humor
              ? 'Acabaram as indicações para esse humor.'
              : 'Acabaram as indicações por agora.'}
        </p>
        <div className={estilos.fimBotoes}>
          {!nadaParaIndicar && (
            // autoFocus: os botões do cartão somem; o foco não pode se perder.
            <button
              type="button"
              className={botoes.contorno}
              onClick={indicacoes.reiniciar}
              autoFocus={indicacoes.interagiu}
            >
              Ver de novo
            </button>
          )}
          <a className={botoes.verde} href="#/biblioteca">
            Abrir a biblioteca
          </a>
        </div>
      </div>
    )
  } else {
    const livro = indicacoes.atual

    baralho = (
      <CartaoIndicacao
        livro={livro}
        posicao={indicacoes.posicao + 1}
        total={indicacoes.total}
        naPilha={contem(livro.id)}
        aoPular={indicacoes.avancar}
        aoQuererLer={() => quererLer(livro)}
      />
    )
  }

  return (
    <section className={estilos.indicacoes} aria-labelledby="indicacoes-titulo">
      <div className={estilos.conversa}>
        <h1 id="indicacoes-titulo" ref={refTitulo} tabIndex={-1} className={estilos.titulo}>
          Não sabe o que ler? <span className={estilos.destaque}>A Tracinha indica.</span>
        </h1>

        <div className={estilos.mascote}>
          <img src="/mascote.png" alt="" width="140" height="223" />
          <p className={estilos.balao}>
            {temHumores
              ? 'Oi! Me conta: como você quer se sentir na próxima leitura?'
              : 'Oi! Separei os mais queridos do sebo pra você.'}
          </p>
        </div>

        {temHumores && (
          <div
            className={estilos.chips}
            role="group"
            aria-label="Como você quer se sentir na próxima leitura"
          >
            {HUMORES.map(({ id, rotulo }) => (
              <button
                key={id}
                type="button"
                className={botoes.chip}
                aria-pressed={humor === id}
                onClick={() => escolherHumor(id)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        )}

        <p className={estilos.sozinho}>
          Prefere escolher sozinho?{' '}
          <a className={botoes.link} href="#/biblioteca">
            Abra a biblioteca
          </a>
        </p>
      </div>

      <div className={estilos.baralho}>{baralho}</div>
    </section>
  )
}
