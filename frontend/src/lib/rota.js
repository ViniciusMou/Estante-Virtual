export const ROTAS = {
  indicacoes: '#/',
  biblioteca: '#/biblioteca',
}

// Só hashes que começam com "#/" são telas. Âncoras como #pilha e #topo apenas
// rolam a página: devolvem null, que significa "manter a tela atual". Sem isso,
// tocar em "Ver pilha" na Biblioteca levaria de volta para as Indicações.
export function lerRota(hash) {
  if (!hash || hash === '#') return 'indicacoes'
  if (!hash.startsWith('#/')) return null

  return hash.startsWith(ROTAS.biblioteca) ? 'biblioteca' : 'indicacoes'
}
