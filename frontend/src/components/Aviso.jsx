import estilos from './Aviso.module.css'

// A região "status" fica sempre na página: leitores de tela só anunciam mudanças
// dentro de uma região viva que já existia antes do texto aparecer.
export default function Aviso({ aviso }) {
  return (
    <div className={estilos.regiao} role="status" aria-live="polite">
      {aviso && (
        <p key={aviso.id} className={estilos.aviso}>
          {aviso.texto}
        </p>
      )}
    </div>
  )
}
