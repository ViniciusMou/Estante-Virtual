import { useState } from 'react'
import { corDaCapa } from '../lib/capa'
import estilos from './Capa.module.css'

// Mostra a capa_url quando existe. Sem capa, ou se a imagem falhar, desenha uma
// capa tipográfica (autor, título e três pontinhos) na cor do livro.
export default function Capa({ livro, className = '' }) {
  // Guarda a URL que falhou, e não um booleano: a mesma instância pode passar a
  // mostrar outro livro (o baralho troca de livro sem remontar), e a falha de uma
  // capa não pode valer para as seguintes.
  const [urlComFalha, setUrlComFalha] = useState(null)
  const usarImagem = Boolean(livro.capaUrl) && livro.capaUrl !== urlComFalha
  const cor = corDaCapa(livro.id)

  return (
    <div
      className={`${estilos.capa} ${className}`}
      style={{ '--capa-fundo': cor.fundo, '--capa-texto': cor.texto }}
    >
      {usarImagem ? (
        <img
          className={estilos.imagem}
          src={livro.capaUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setUrlComFalha(livro.capaUrl)}
        />
      ) : (
        <div className={estilos.tipografica} aria-hidden="true">
          <span className={estilos.autor}>{livro.autor}</span>
          <span className={estilos.titulo}>{livro.titulo}</span>
          <span className={estilos.pontos}>
            <span />
            <span />
            <span />
          </span>
        </div>
      )}
    </div>
  )
}
