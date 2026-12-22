import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogo } from '../hooks/useDialogo'
import { contar, formatarMoeda } from '../lib/texto'
import botoes from '../estilos/botoes.module.css'
import modal from '../estilos/modal.module.css'
import estilos from './Checkout.module.css'

// Os mesmos campos do checkout atual. Os campos não são controlados nem
// guardados: o envio do pedido ainda não existe (pendência do PR #1), então
// nenhum dado pessoal sai do navegador.
const CAMPOS = [
  { nome: 'nome', rotulo: 'Nome completo', tipo: 'text', autoComplete: 'name', exemplo: 'Digite seu nome' },
  { nome: 'telefone', rotulo: 'Telefone / WhatsApp', tipo: 'tel', autoComplete: 'tel', exemplo: '(11) 99999-9999' },
  { nome: 'cep', rotulo: 'CEP', tipo: 'text', autoComplete: 'postal-code', exemplo: '00000-000', modo: 'numeric' },
  { nome: 'endereco', rotulo: 'Endereço', tipo: 'text', autoComplete: 'address-line1', exemplo: 'Rua, avenida...' },
  { nome: 'complemento', rotulo: 'Número e complemento', tipo: 'text', autoComplete: 'address-line2', exemplo: 'Número, apartamento...' },
]

export default function Checkout({ itens, total, aoFechar }) {
  const refJanela = useDialogo(aoFechar)
  const [tentouConfirmar, setTentouConfirmar] = useState(false)
  const vazia = itens.length === 0

  function confirmar(evento) {
    // Sem isso o <form> recarregava a página e perdia tudo (bug do checkout antigo).
    evento.preventDefault()
    setTentouConfirmar(true)
  }

  return createPortal(
    <div
      className={modal.fundo}
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar()
      }}
    >
      <section
        ref={refJanela}
        className={`${modal.janela} ${estilos.janela}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-titulo"
        tabIndex={-1}
      >
        <p className={modal.olho}>QUASE LÁ!</p>
        <h2 id="checkout-titulo" className={estilos.titulo}>
          Levar a pilha
        </h2>
        <p className={estilos.subtitulo}>Preencha seus dados para continuar.</p>

        {vazia ? (
          <p className={estilos.vazia}>Sua pilha ficou vazia. Escolha um livro e volte aqui.</p>
        ) : (
          <ul className={estilos.itens} aria-label="Livros da pilha">
            {itens.map((livro) => (
              <li key={livro.id}>
                <span>{livro.titulo}</span>
                <span>{formatarMoeda(livro.preco)}</span>
              </li>
            ))}
          </ul>
        )}

        <form className={estilos.formulario} onSubmit={confirmar}>
          {CAMPOS.map((campo) => (
            <label key={campo.nome} className={estilos.campo}>
              <span>{campo.rotulo}</span>
              <input
                name={campo.nome}
                type={campo.tipo}
                placeholder={campo.exemplo}
                autoComplete={campo.autoComplete}
                inputMode={campo.modo}
                required
              />
            </label>
          ))}

          <div className={estilos.total}>
            <span>Total ({contar(itens.length, 'livro', 'livros')})</span>
            <strong>{formatarMoeda(total)}</strong>
          </div>

          {tentouConfirmar && (
            <p className={estilos.aviso} role="alert">
              O envio do pedido ainda está sendo preparado: nenhum dado foi enviado. Em breve dá para
              concluir por aqui.
            </p>
          )}

          <div className={estilos.botoes}>
            <button type="button" className={botoes.contorno} onClick={aoFechar}>
              Voltar à pilha
            </button>
            <button type="submit" className={botoes.roxo} disabled={vazia}>
              Confirmar pedido
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body
  )
}
