import { formatarMoeda } from '../lib/texto'
import Capa from './Capa'
import Selo from './Selo'
import { IconeCheck, IconeMais } from './Icones'
import estilos from './CartaoLivro.module.css'

// Botão redondo da grade: "+" põe na pilha, "✓" tira, cinza quando esgotado.
// O aria-label sempre descreve a ação, porque o botão só tem ícone.
function BotaoPilha({ livro, naPilha, aoAlternar }) {
  if (naPilha) {
    return (
      <button
        type="button"
        className={`${estilos.botao} ${estilos.naPilha}`}
        aria-label={`Tirar “${livro.titulo}” da pilha`}
        onClick={() => aoAlternar(livro)}
      >
        <IconeCheck />
      </button>
    )
  }

  const esgotado = livro.quantidade <= 0

  return (
    <button
      type="button"
      className={`${estilos.botao} ${estilos.adicionar}`}
      disabled={esgotado}
      aria-label={esgotado ? `“${livro.titulo}” está esgotado` : `Pôr “${livro.titulo}” na pilha`}
      onClick={() => aoAlternar(livro)}
    >
      <IconeMais />
    </button>
  )
}

export default function CartaoLivro({ livro, naPilha, aoAlternarPilha, aoAbrirDetalhe }) {
  return (
    <article className={estilos.cartao}>
      <button
        type="button"
        className={estilos.botaoCapa}
        aria-label={`Ver detalhes de “${livro.titulo}”`}
        onClick={() => aoAbrirDetalhe(livro)}
      >
        <Capa livro={livro} />
      </button>

      <div className={estilos.rodape}>
        <div className={estilos.info}>
          <h2 className={estilos.titulo}>{livro.titulo}</h2>
          <p className={estilos.preco}>{formatarMoeda(livro.preco)}</p>
          <Selo quantidade={livro.quantidade} />
        </div>

        <BotaoPilha livro={livro} naPilha={naPilha} aoAlternar={aoAlternarPilha} />
      </div>
    </article>
  )
}
