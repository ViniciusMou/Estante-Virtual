import { contar } from '../lib/texto'
import { IconeLivros, IconePilha } from './Icones'
import botoes from '../estilos/botoes.module.css'
import estilos from './Cabecalho.module.css'

export default function Cabecalho({ rota, quantidadeNaPilha, aoIrInicio, aoAlternarBiblioteca }) {
  const naBiblioteca = rota === 'biblioteca'

  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.conteudo}>
        <a
          className={estilos.marca}
          href="#/"
          onClick={(evento) => {
            evento.preventDefault()
            aoIrInicio()
          }}
        >
          <img className={estilos.mascote} src="/mascote.png" alt="" width="48" height="48" />
          <span>Tracinha de Óculos</span>
        </a>

        <nav className={estilos.acoes} aria-label="Navegação principal">
          <button
            type="button"
            className={`${botoes.branco} ${estilos.botao}`}
            aria-pressed={naBiblioteca}
            onClick={aoAlternarBiblioteca}
          >
            <IconeLivros />
            Biblioteca
          </button>

          <a className={`${botoes.branco} ${estilos.botao}`} href="#pilha">
            <IconePilha />
            Minha pilha
            <span className={estilos.contador} aria-hidden="true">
              {quantidadeNaPilha}
            </span>
            <span className="visualmente-oculto">
              , {contar(quantidadeNaPilha, 'livro', 'livros')}
            </span>
          </a>
        </nav>
      </div>
    </header>
  )
}
