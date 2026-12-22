import { useState } from 'react'
import { useAviso } from './hooks/useAviso'
import { useLivros } from './hooks/useLivros'
import { usePilha } from './hooks/usePilha'
import { useRota } from './hooks/useRota'
import { LIMITE_MAXIMO } from './services/api'
import Aviso from './components/Aviso'
import BarraPilha from './components/BarraPilha'
import Biblioteca from './components/Biblioteca'
import Cabecalho from './components/Cabecalho'
import Checkout from './components/Checkout'
import DetalheLivro from './components/DetalheLivro'
import Indicacoes from './components/Indicacoes'
import Pilha from './components/Pilha'
import Rodape from './components/Rodape'
import estilos from './App.module.css'

// O App só compõe as telas e liga os hooks. As regras moram em lib/ e nos hooks,
// e cada pedaço da interface no seu componente (antes era um App de 730 linhas
// com dados, carrinho, carrossel, modais e checkout juntos: God Component).
export default function App() {
  const { rota, navegou, irPara } = useRota()
  const { aviso, avisar } = useAviso()
  const pilha = usePilha()
  // Uma página grande (até 100 livros) alimenta o baralho e o total do acervo.
  const acervo = useLivros({ limite: LIMITE_MAXIMO })
  const [livroDetalhe, setLivroDetalhe] = useState(null)
  const [checkoutAberto, setCheckoutAberto] = useState(false)

  function porNaPilha(livro) {
    if (pilha.contem(livro.id)) return
    if (pilha.adicionar(livro)) avisar(`“${livro.titulo}” entrou na sua pilha`)
  }

  function tirarDaPilha(livro) {
    pilha.remover(livro.id)
    avisar(`“${livro.titulo}” saiu da sua pilha`)
  }

  function alternarNaPilha(livro) {
    if (pilha.contem(livro.id)) tirarDaPilha(livro)
    else porNaPilha(livro)
  }

  function levarPilha() {
    setCheckoutAberto(true)
    // O total do checkout precisa refletir preço e estoque de agora.
    pilha.revalidar()
  }

  const modalAberto = livroDetalhe !== null || checkoutAberto
  const mostrarBarra = pilha.quantidade > 0 && !modalAberto

  return (
    <>
      <div id="topo" />

      <Cabecalho
        rota={rota}
        quantidadeNaPilha={pilha.quantidade}
        aoIrInicio={() => irPara('indicacoes')}
        aoAlternarBiblioteca={() => irPara(rota === 'biblioteca' ? 'indicacoes' : 'biblioteca')}
      />

      <main className={estilos.principal}>
        {rota === 'biblioteca' ? (
          <Biblioteca
            totalAcervo={acervo.total}
            focarTitulo={navegou}
            contem={pilha.contem}
            aoAlternarPilha={alternarNaPilha}
            aoAbrirDetalhe={setLivroDetalhe}
          />
        ) : (
          <Indicacoes
            acervo={acervo}
            focarTitulo={navegou}
            idsNaPilha={pilha.ids}
            contem={pilha.contem}
            aoQuererLer={porNaPilha}
          />
        )}

        <Pilha
          itens={pilha.itens}
          total={pilha.total}
          retirados={pilha.retirados}
          aoDispensarRetirados={pilha.dispensarRetirados}
          aoTirar={tirarDaPilha}
          aoLevar={levarPilha}
        />
      </main>

      {/* Com a barra fixa visível, o rodapé ganha espaço para não ficar coberto. */}
      <div className={mostrarBarra ? estilos.espacoBarra : undefined}>
        <Rodape />
      </div>

      {mostrarBarra && <BarraPilha quantidade={pilha.quantidade} total={pilha.total} />}

      <Aviso aviso={aviso} />

      {livroDetalhe && (
        <DetalheLivro
          livro={livroDetalhe}
          naPilha={pilha.contem(livroDetalhe.id)}
          aoAlternarPilha={alternarNaPilha}
          aoFechar={() => setLivroDetalhe(null)}
        />
      )}

      {checkoutAberto && (
        <Checkout
          itens={pilha.itens}
          total={pilha.total}
          aoFechar={() => setCheckoutAberto(false)}
        />
      )}
    </>
  )
}
