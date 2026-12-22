import CartaoLivro from './CartaoLivro'
import estilos from './GradeLivros.module.css'

export default function GradeLivros({ livros, contem, aoAlternarPilha, aoAbrirDetalhe }) {
  return (
    <ul className={estilos.grade}>
      {livros.map((livro) => (
        <li key={livro.id}>
          <CartaoLivro
            livro={livro}
            naPilha={contem(livro.id)}
            aoAlternarPilha={aoAlternarPilha}
            aoAbrirDetalhe={aoAbrirDetalhe}
          />
        </li>
      ))}
    </ul>
  )
}
