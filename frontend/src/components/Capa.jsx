import { useState } from 'react'
import { corDaCapa } from '../lib/capa'
import estilos from './Capa.module.css'

// Abaixo disso, a "imagem" é um pixel de rastreio ou placeholder em branco que
// alguns serviços devolvem no lugar de um 404: tratamos como capa ausente.
const LARGURA_MINIMA_REAL = 10

// A capa tipográfica (autor, título e três pontinhos, na cor do livro) fica sempre
// por baixo; a capa_url, quando existe, aparece por cima. Assim, enquanto a foto
// carrega (ou se ela falhar), nunca aparece um retângulo vazio.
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
      <div className={estilos.tipografica} aria-hidden="true">
        <span className={estilos.autor}>{livro.autor}</span>
        <span className={estilos.titulo}>{livro.titulo}</span>
        <span className={estilos.pontos}>
          <span />
          <span />
          <span />
        </span>
      </div>

      {usarImagem && (
        <img
          className={estilos.imagem}
          src={livro.capaUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setUrlComFalha(livro.capaUrl)}
          onLoad={(evento) => {
            if (evento.currentTarget.naturalWidth < LARGURA_MINIMA_REAL) {
              setUrlComFalha(livro.capaUrl)
            }
          }}
        />
      )}
    </div>
  )
}
