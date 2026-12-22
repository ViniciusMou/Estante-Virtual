const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatarMoeda(valor) {
  return MOEDA.format(Number(valor) || 0)
}

export function contar(quantidade, singular, plural) {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

export function textoLeitores(vendidos) {
  if (vendidos <= 0) return 'seja o primeiro a levar'
  if (vendidos === 1) return '1 leitor já levou'

  return `${vendidos} leitores já levaram`
}
