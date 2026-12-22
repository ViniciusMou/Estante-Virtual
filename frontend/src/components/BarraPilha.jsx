import { contar, formatarMoeda } from '../lib/texto'
import estilos from './BarraPilha.module.css'

export default function BarraPilha({ quantidade, total }) {
  return (
    <div className={estilos.barra}>
      <div className={estilos.pilula}>
        <p className={estilos.texto}>
          {contar(quantidade, 'livro', 'livros')} na pilha · {formatarMoeda(total)}
        </p>
        <a className={estilos.ver} href="#pilha">
          Ver pilha
        </a>
      </div>
    </div>
  )
}
