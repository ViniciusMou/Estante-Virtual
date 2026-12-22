# Tracinha de Óculos — Frontend

Vitrine do sebo, feita com **React 19** e **Vite 8**. Consome a API do projeto (pasta raiz).

Duas telas que dividem o cabeçalho e a **pilha de leitura**:

- **Indicações** (`#/`): a Tracinha mostra um baralho de livros; "Quero ler" põe na pilha.
- **Biblioteca** (`#/biblioteca`): o acervo todo, com busca, filtros e detalhe de cada livro.

## Como executar

```bash
cp .env.example .env    # no Windows: copy .env.example .env
npm install
npm run dev
```

O site abre em `http://localhost:5173`. A API precisa estar rodando (veja o README da raiz),
e o endereço do site precisa estar em `CORS_ORIGIN` da API (o padrão já aceita
`localhost:5173` e `127.0.0.1:5173`).

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `VITE_API_URL` | `http://127.0.0.1:3000` | Endereço base da API, sem `/livros` |

Tudo que começa com `VITE_` vai para o JavaScript público do site. **Nunca** coloque a
`ADMIN_API_KEY` (nem qualquer senha) aqui.

## Estrutura

```
src/
  App.jsx          compõe as telas e liga os hooks
  components/      um componente por arquivo, cada um com seu CSS Module
  hooks/           useLivros, usePilha, useIndicacoes, useRota, useDialogo...
  lib/             regras puras (selo de estoque, filtros, baralho, cor da capa, pilha)
  services/api.js  chamadas à API e normalização dos dados
  estilos/         tokens de design, botões e base das janelas modais
public/fonts/      Nunito hospedada no projeto (licença OFL)
```

A pilha fica no `localStorage` (`tracinha-pilha`) só com os ids; preço e estoque são sempre
conferidos na API. O carrinho antigo (`tracinha-carrinho`) é migrado uma vez.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente |
| `npm run lint` | Verifica o código com ESLint |
| `npm test` | Roda os testes uma vez (Vitest) |
| `npm run test:watch` | Roda os testes de novo a cada alteração |

## Testes

Vitest + Testing Library, com jsdom simulando o navegador (exige Node 24.15 ou mais).
Os testes ficam ao lado do código, com o sufixo `.spec.js`/`.spec.jsx`. O sufixo `.spec` é de
propósito: o `npm test` da raiz usa `node --test`, que descobre sozinho todo `*.test.js` do
repositório e tentaria rodar estes também.

- `lib/*.spec.js`: regras puras (selo, filtros, baralho, pilha, rotas, normalização).
- `hooks/*.spec.js`: pilha (migração e revalidação), baralho, rotas e listagem da API.
- `components/*.spec.jsx`: capa (inclui o bug das capas), modal acessível, checkout e indicações.
