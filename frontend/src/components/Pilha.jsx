import { corDaCapa } from '../lib/capa'
import { formatoNaPilha } from '../lib/pilha'
import { contar, formatarMoeda } from '../lib/texto'
import { IconeFechar } from './Icones'
import botoes from '../estilos/botoes.module.css'
import estilos from './Pilha.module.css'

// Explica por que livros sumiram da pilha (esgotaram ou saíram do acervo
// desde a última visita), em vez de deixá-los desaparecer em silêncio.
function textoRetirados(titulos) {
  const conhecidos = titulos.filter(Boolean)
  const desconhecidos = titulos.length - conhecidos.length
  const partes = []

  if (conhecidos.length > 0) {
    const nomes = conhecidos.map((titulo) => `“${titulo}”`).join(', ')
    partes.push(
      `${nomes} ${conhecidos.length === 1 ? 'esgotou e saiu' : 'esgotaram e saíram'} da sua pilha.`
    )
  }

  if (desconhecidos > 0) {
    partes.push(
      desconhecidos === 1
        ? 'Um livro não está mais no acervo e saiu da sua pilha.'
        : `${desconhecidos} livros não estão mais no acervo e saíram da sua pilha.`
    )
  }

  return partes.join(' ')
}

export default function Pilha({ itens, total, retirados, aoDispensarRetirados, aoTirar, aoLevar }) {
  // O mais novo fica em cima, como numa pilha de verdade.
  const empilhados = [...itens].reverse()
  const quantidade = itens.length

  return (
    <section id="pilha" className={estilos.pilha} aria-labelledby="pilha-titulo">
      <div>
        <h2 id="pilha-titulo" className={estilos.titulo}>
          Minha pilha de leitura
        </h2>
        <p className={estilos.subtitulo}>
          Tudo o que você escolheu, nas indicações ou na biblioteca, fica empilhado aqui.
        </p>
      </div>

      {retirados.length > 0 && (
        <div className={estilos.retirados} role="status">
          <p>{textoRetirados(retirados)}</p>
          <button type="button" onClick={aoDispensarRetirados}>
            Entendi
          </button>
        </div>
      )}

      <div className={estilos.corpo}>
        {quantidade === 0 ? (
          <p className={estilos.vazia}>
            A pilha está vazia. Toque em “Quero ler” numa indicação ou no + de um livro da
            biblioteca.
          </p>
        ) : (
          <ol className={estilos.livros} aria-label="Livros na pilha, do mais recente ao mais antigo">
            {empilhados.map((livro) => {
              const cor = corDaCapa(livro.id)
              const { largura, recuo } = formatoNaPilha(livro.id)

              return (
                <li
                  key={livro.id}
                  className={estilos.livro}
                  style={{
                    '--fundo': cor.fundo,
                    '--texto': cor.texto,
                    '--largura': `${largura}%`,
                    '--recuo': `${recuo}%`,
                  }}
                >
                  <span className={estilos.nome}>
                    <strong>{livro.titulo}</strong>
                    <span>{livro.autor}</span>
                  </span>
                  <button
                    type="button"
                    className={estilos.tirar}
                    aria-label={`Tirar “${livro.titulo}” da pilha`}
                    onClick={() => aoTirar(livro)}
                  >
                    <IconeFechar />
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        <div className={estilos.resumo}>
          <p className={estilos.quantidade}>
            {quantidade === 0 ? 'Nenhum livro ainda' : `${contar(quantidade, 'livro', 'livros')} na pilha`}
          </p>
          <p className={estilos.total}>{formatarMoeda(total)}</p>
          <button
            type="button"
            className={`${botoes.roxo} ${botoes.grande} ${estilos.levar}`}
            disabled={quantidade === 0}
            onClick={aoLevar}
          >
            Levar a pilha
          </button>
        </div>
      </div>
    </section>
  )
}
