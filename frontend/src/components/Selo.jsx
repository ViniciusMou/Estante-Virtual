import { seloEstoque } from '../lib/estoque'
import estilos from './Selo.module.css'

export default function Selo({ quantidade }) {
  const { tipo, texto } = seloEstoque(quantidade)

  return <span className={`${estilos.selo} ${estilos[tipo]}`}>{texto}</span>
}
