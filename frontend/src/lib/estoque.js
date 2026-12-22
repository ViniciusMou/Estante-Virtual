// Regra única do selo de estoque. No App.jsx antigo, "tem estoque?" aparecia
// em 8 lugares diferentes (Shotgun Surgery): mudar a regra exigia caçar todos.
export function seloEstoque(quantidade) {
  const unidades = Math.max(0, Number(quantidade) || 0)

  if (unidades === 0) return { tipo: 'esgotado', texto: 'Esgotado' }
  if (unidades === 1) return { tipo: 'ultimas', texto: 'Última unidade' }
  if (unidades === 2) return { tipo: 'ultimas', texto: 'Últimas 2' }

  return { tipo: 'disponivel', texto: `${unidades} em estoque` }
}
