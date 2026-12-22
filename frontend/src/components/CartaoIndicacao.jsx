import { formatarMoeda } from '../lib/texto'
import Capa from './Capa'
import Selo from './Selo'
import { IconeMais } from './Icones'
import botoes from '../estilos/botoes.module.css'
import estilos from './CartaoIndicacao.module.css'

export default function CartaoIndicacao({ livro, posicao, total, naPilha, aoPular, aoQuererLer }) {
  return (
    <div className={estilos.pilhaCartoes}>
      <article className={estilos.cartao} aria-labelledby="indicacao-titulo">
        <div className={estilos.corpo}>
          <div className={estilos.capa}>
            <Capa livro={livro} />
          </div>

          {/* Região viva: ao tocar em "Agora não", o leitor de tela anuncia a nova indicação. */}
          <div className={estilos.texto} aria-live="polite">
            <p className={estilos.contador}>
              Indicação {posicao} de {total}
            </p>
            <h2 id="indicacao-titulo" className={estilos.titulo}>
              {livro.titulo}
            </h2>
            <p className={estilos.autor}>{livro.autor}</p>
            {livro.motivo && <p className={estilos.motivo}>“{livro.motivo}”</p>}
            <div className={estilos.preco}>
              <span>{formatarMoeda(livro.preco)}</span>
              <Selo quantidade={livro.quantidade} />
            </div>
          </div>
        </div>

        <div className={estilos.botoes}>
          <button type="button" className={`${botoes.contorno} ${botoes.grande}`} onClick={aoPular}>
            Agora não
          </button>
          <button
            type="button"
            className={`${botoes.verde} ${botoes.grande}`}
            onClick={aoQuererLer}
            disabled={naPilha}
          >
            {naPilha ? (
              'Já está na pilha'
            ) : (
              <>
                <IconeMais tamanho={20} />
                Quero ler
              </>
            )}
          </button>
        </div>
      </article>
    </div>
  )
}
