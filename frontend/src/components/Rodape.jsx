import estilos from './Rodape.module.css'

export default function Rodape() {
  return (
    <footer className={estilos.rodape}>
      <div className={estilos.conteudo}>
        <p>Tracinha de Óculos · sebo de histórias</p>
        <a className={estilos.link} href="#topo">
          Voltar ao topo
        </a>
      </div>
    </footer>
  )
}
