# Estante Virtual / Tracinha de Óculos: registro de mudanças (segurança, capas e limpeza)

Este documento registra o que foi alterado e adicionado, e por quê. Inclui os trechos de código e as decisões de arquitetura (ADRs).

| | |
|---|---|
| **Escopo** | 1) Segurança da API. 2) Bug das capas. 3) Remoção de código de template e de teste. |
| **Fora do escopo (por decisão do Vini)** | Lógica de pedidos, estoque e vendas. O botão "salvar" do checkout. |
| **Versões** | Node v24.16.0, MySQL 8.0.46, Express 5, React 19, Vite 8. |
| **Base** | Estas mudanças partem do commit `5071023` do `main`. Veja [Como reverter](#10-como-reverter). |

---

## 1. Resumo

| # | Área | Problema antes | Depois |
|---|---|---|---|
| 1 | Segurança | Qualquer pessoa podia cadastrar, editar, apagar livros, vender e alterar estoque, sem autenticação. CORS aberto para qualquer site. Sem limite de requisições. | As 5 rotas de escrita exigem chave de administrador. CORS restrito, limite de requisições, cabeçalhos do helmet, corpo limitado a 100 kb, erros em JSON sem stack trace. |
| 2 | Dependências | 4 vulnerabilidades (uma crítica, em `proxy-addr`). | 0 vulnerabilidades (`npm audit fix`). |
| 3 | Capas | Se uma capa falhasse, as seguintes também mostravam o placeholder. | Cada capa falha de forma independente. |
| 4 | Limpeza | CSS, assets e README do template do Vite. `console.log` de debug. | Removidos ou reduzidos ao que o site realmente usa. |
| 5 | Infra | Sem `.env.example`, sem testes, sem DDL do banco, sem script `start`. | Adicionados. |

**Impacto para quem consome a API:** as rotas de leitura (`GET /livros`, `GET /livros/:id`) continuam públicas. O frontend atual só faz `GET`, então **não foi afetado**. Qualquer cliente novo que chame as rotas de escrita precisa enviar `Authorization: Bearer <ADMIN_API_KEY>`.

---

## 2. Arquivos alterados e adicionados

### Backend

| Arquivo | Tipo | O que mudou |
|---|---|---|
| `middlewares/autenticacao.js` | **novo** | Autenticação por chave de administrador e limitador de tentativas. |
| `middlewares/erros.js` | **novo** | Handler de 404 e de erros, em JSON. |
| `server.js` | reescrito | Helmet, CORS restrito, rate limit, limite do body, handlers de erro, validação da config. |
| `routes/livrosRoutes.js` | alterado | `exigirAdmin` nas 5 rotas de escrita. |
| `controllers/livrosController.js` | alterado | Só 3 `console.log` de debug removidos. Nenhuma lógica alterada. |
| `package.json` / `package-lock.json` | alterado | Scripts `start` e `test`, `main`, novas dependências, lockfile corrigido. |
| `.env.example` | **novo** | Modelo de configuração. |
| `tests/seguranca.test.js` | **novo** | 13 testes automatizados. |
| `database/schema.sql` | **novo** | DDL de `livros`, `pedidos` e `pedido_itens`, sem dados. |
| `README.md` | alterado | Variáveis de ambiente, segurança, testes. |

### Frontend

| Arquivo | Tipo | O que mudou |
|---|---|---|
| `frontend/src/App.jsx` | alterado | Correção do `CapaLivro`. |
| `frontend/src/index.css` | reduzido | Só as regras que o layout usa. |
| `frontend/index.html` | alterado | `lang="pt-BR"` e meta description. |
| `frontend/README.md` | substituído | README real no lugar do template do Vite. |
| `frontend/src/assets/hero.png`, `react.svg`, `vite.svg` | **removidos** | Não eram usados. |
| `frontend/public/icons.svg` | **removido** | Não era usado. |

### Não tocados (de propósito)

`services/*`, `repositories/*`, `conexao.js`, a lógica de `vender`, `entradaEstoque`, `cadastrar`, `atualizar` e `remover`, e o formulário de checkout.

---

## 3. Segurança da API

### 3.1 Autenticação: `middlewares/autenticacao.js` (novo)

```js
const crypto = require("crypto");
const { rateLimit } = require("express-rate-limit");

const TAMANHO_MINIMO_CHAVE = 32;

function sha256(valor) {
    return crypto.createHash("sha256").update(valor).digest();
}

// Falha na inicialização (fail closed): é preferível não subir a API a deixar
// as rotas administrativas abertas por causa de um .env incompleto.
function validarConfiguracaoAdmin() {
    const chave = process.env.ADMIN_API_KEY;

    if (!chave || chave.length < TAMANHO_MINIMO_CHAVE) {
        throw new Error(
            `ADMIN_API_KEY ausente ou curta demais (mínimo de ${TAMANHO_MINIMO_CHAVE} caracteres). ` +
            "Gere uma com: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
        );
    }
}

function extrairToken(req) {
    const [esquema, token] = (req.get("authorization") || "").split(" ");

    if (!esquema || esquema.toLowerCase() !== "bearer" || !token) {
        return null;
    }

    return token;
}

function autenticarAdmin(req, res, next) {
    const token = extrairToken(req);

    // Compara os hashes (tamanho fixo) com timingSafeEqual: evita tanto o
    // vazamento por tempo de resposta quanto o erro de tamanhos diferentes.
    const valido =
        token !== null &&
        crypto.timingSafeEqual(
            sha256(token),
            sha256(process.env.ADMIN_API_KEY)
        );

    if (!valido) {
        res.set("WWW-Authenticate", "Bearer");

        return res.status(401).json({
            mensagem: "Não autorizado."
        });
    }

    return next();
}

// Conta apenas as respostas 401. Erros de validação (400) ou 404 de um
// administrador legítimo não podem bloqueá-lo.
const limitadorTentativasAdmin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
    message: {
        mensagem: "Muitas tentativas inválidas. Tente novamente mais tarde."
    }
});

// Use nas rotas que alteram dados: o limitador vem antes da autenticação.
const exigirAdmin = [limitadorTentativasAdmin, autenticarAdmin];

module.exports = {
    validarConfiguracaoAdmin,
    autenticarAdmin,
    exigirAdmin
};
```

**Pontos de projeto:**

- **Comparação por hash.** `timingSafeEqual` lança erro se os buffers tiverem tamanhos diferentes. Comparar o SHA-256 de ambos (sempre 32 bytes) elimina esse caso e o vazamento por tempo de resposta.
- **Fail closed.** `validarConfiguracaoAdmin()` é chamada na subida do servidor. Sem chave ou com chave curta, a API não inicia.
- **Limitador só conta 401.** Um administrador legítimo que receba 400 (validação) ou 404 não é bloqueado. Um atacante que erra a chave 10 vezes em 15 minutos recebe 429.

### 3.2 Erros: `middlewares/erros.js` (novo)

```js
const MENSAGENS_HTTP = {
    400: "Requisição inválida.",
    413: "O corpo da requisição é grande demais.",
    415: "Tipo de conteúdo não suportado."
};

function rotaNaoEncontrada(req, res) {
    res.status(404).json({
        mensagem: "Rota não encontrada."
    });
}

// Sem este handler o Express responde com uma página HTML que, fora de
// produção, inclui o stack trace (caminhos e detalhes internos).
// eslint-disable-next-line no-unused-vars -- o Express identifica o handler de erro pela aridade (4 parâmetros)
function tratarErros(erro, req, res, next) {
    const status = erro.status || erro.statusCode;

    // Erros do cliente (JSON malformado, payload grande): mensagem genérica.
    if (status >= 400 && status < 500) {
        return res.status(status).json({
            mensagem: MENSAGENS_HTTP[status] || MENSAGENS_HTTP[400]
        });
    }

    console.error(erro);

    return res.status(500).json({
        mensagem: "Erro interno do servidor."
    });
}

module.exports = {
    rotaNaoEncontrada,
    tratarErros
};
```

### 3.3 Servidor: `server.js`

**Antes (15 linhas):**

```js
const express = require("express");
const cors = require("cors");
const livrosRoutes = require("./routes/livrosRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/livros", livrosRoutes);

app.listen(3000, function() {
    console.log("Servidor rodando na porta 3000");
});
```

**Depois:**

```js
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const livrosRoutes = require("./routes/livrosRoutes");
const { validarConfiguracaoAdmin } = require("./middlewares/autenticacao");
const { rotaNaoEncontrada, tratarErros } = require("./middlewares/erros");

validarConfiguracaoAdmin();

const PORTA = 3000;

// Origens do frontend, separadas por vírgula. O padrão cobre apenas o Vite local.
const origensPermitidas = (
    process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173"
)
    .split(",")
    .map((origem) => origem.trim())
    .filter(Boolean);

const app = express();

// Esconde o header X-Powered-By e adiciona os cabeçalhos de segurança padrão.
app.use(helmet());

// Atrás de proxy/load balancer, sem isto todos os clientes parecem ter o mesmo
// IP e o limitador de requisições bloquearia todo mundo junto.
if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

app.use(cors({
    origin(origem, callback) {
        // Sem Origin: chamadas servidor a servidor, curl e Postman (não são navegadores).
        callback(null, !origem || origensPermitidas.includes(origem));
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        mensagem: "Muitas requisições. Tente novamente em instantes."
    }
}));

app.use(express.json({ limit: "100kb" }));

app.use("/livros", livrosRoutes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

// Permite importar o app nos testes sem abrir a porta.
if (require.main === module) {
    app.listen(PORTA, function() {
        console.log(`Servidor rodando na porta ${PORTA}`);
    });
}

module.exports = app;
```

| Mudança | Motivo |
|---|---|
| `helmet()` | Cabeçalhos de segurança padrão e remoção do `X-Powered-By`. |
| CORS com lista de origens | `cors()` sem opções aceitava qualquer site. |
| Rate limit de 120 req/min por IP | Mitiga abuso e varredura. |
| `express.json({ limit: "100kb" })` | O padrão é 100 kb no Express, mas agora está explícito e coberto por teste (413). |
| `TRUST_PROXY` | Atrás de proxy, todos os clientes pareceriam o mesmo IP. |
| `module.exports = app` e `require.main` | Permite testar sem abrir a porta. |

### 3.4 Rotas: `routes/livrosRoutes.js`

```diff
 const express = require("express");
 const livrosController = require("../controllers/livrosController");
+const { exigirAdmin } = require("../middlewares/autenticacao");

 const router = express.Router();

-router.get("/", livrosController.listar);
-router.get("/:id", livrosController.buscarPorId);
-router.post("/", livrosController.cadastrar);
-router.put("/:id", livrosController.atualizar);
-router.delete("/:id", livrosController.remover);
-router.post("/:id/vender", livrosController.vender);
-router.post("/:id/entrada-estoque", livrosController.entradaEstoque);
+// Públicas: vitrine da loja.
+router.get("/", livrosController.listar);
+router.get("/:id", livrosController.buscarPorId);
+
+// Administrativas: alteram catálogo e estoque, exigem a chave de administrador.
+router.post("/", exigirAdmin, livrosController.cadastrar);
+router.put("/:id", exigirAdmin, livrosController.atualizar);
+router.delete("/:id", exigirAdmin, livrosController.remover);
+router.post("/:id/vender", exigirAdmin, livrosController.vender);
+router.post("/:id/entrada-estoque", exigirAdmin, livrosController.entradaEstoque);
```

### 3.5 Controller: `controllers/livrosController.js`

Apenas a remoção de logs de debug em `atualizar`. Eles imprimiam o corpo da requisição no console, o que expõe dados em logs.

```diff
-console.log("BODY:", req.body);
-console.log("CONTENT-TYPE:", req.headers["content-type"]);
-
-
    const { titulo, autor, preco, isbn, capa_url } = req.body;
-    console.log("DADOS RECEBIDOS:", req.body);
     const erroValidacao = validarDadosAtualizacao(
```

### 3.6 Configuração: `.env.example` (novo)

```ini
# Copie para .env e preencha. O .env nunca deve ser versionado.

DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=sua_senha
DB_DATABASE=estante_virtual
DB_PORT=3306

# Chave das rotas administrativas (cadastrar, editar, remover, vender, estoque).
# Mínimo de 32 caracteres. Gere com:
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ADMIN_API_KEY=

# Origens do frontend autorizadas a chamar a API, separadas por vírgula.
# Padrão (se vazio): http://localhost:5173,http://127.0.0.1:5173
CORS_ORIGIN=

# Só defina se a API estiver atrás de proxy/load balancer:
# número de proxies entre o cliente e a API (normalmente 1).
TRUST_PROXY=
```

### 3.7 `package.json`

```diff
-  "main": "app.js",
+  "main": "server.js",
   "scripts": {
-    "test": "echo \"Error: no test specified\" && exit 1"
+    "start": "node server.js",
+    "test": "node --test"
   },
   "dependencies": {
     "cors": "^2.8.6",
     "dotenv": "^17.4.2",
     "express": "^5.2.1",
+    "express-rate-limit": "^8.7.6",
+    "helmet": "^9.0.0",
     "mysql2": "^3.22.5"
   }
```

O `main` apontava para um `app.js` que não existe; o ponto de entrada real é o `server.js`.

O `npm audit fix` atualizou apenas o `package-lock.json` (dependências transitivas: `body-parser`, `mysql2`, `proxy-addr`, `qs`). Resultado: de 4 vulnerabilidades (uma crítica) para 0.

### 3.8 Testes: `tests/seguranca.test.js` (novo)

Rodam com `npm test`. O módulo `../conexao` é substituído por um stub, então **não precisam de MySQL**.

| # | Teste |
|---|---|
| 1 | Rotas de leitura são públicas. |
| 2 | Escrita sem credencial retorna 401. |
| 3 | Escrita com chave errada retorna 401. |
| 4 | Chave de tamanho diferente não derruba o servidor. |
| 5 | Esquema diferente de Bearer é recusado. |
| 6 | Com a chave correta, a requisição chega ao controller. |
| 7 | Todas as 5 rotas de escrita estão protegidas. |
| 8 | JSON malformado retorna 400 em JSON, sem stack trace. |
| 9 | Corpo acima de 100 kb retorna 413. |
| 10 | Rota inexistente retorna 404 em JSON. |
| 11 | CORS: origem autorizada recebe o header, origem desconhecida não. |
| 12 | Helmet remove `X-Powered-By` e adiciona cabeçalhos de segurança. |
| 13 | Após 10 tentativas inválidas, o IP recebe 429. |

O teste 13 precisa ser o **último** do arquivo, porque esgota o limitador do IP de teste.

### 3.9 Banco: `database/schema.sql` (novo)

DDL fiel ao dump do Vini (`livros`, `pedidos`, `pedido_itens`), com `CREATE DATABASE/TABLE IF NOT EXISTS` e sem dados. Foi aplicado duas vezes em um banco vazio, sem erros, e o `SHOW CREATE TABLE` ficou idêntico ao do dump. Serve para recriar o banco do zero.

---

## 4. Correção das capas: `frontend/src/App.jsx`

**Causa raiz.** O estado era um booleano (`imagemFalhou`). O carrossel **reaproveita a mesma instância** do componente ao trocar de livro. Quando uma capa falhava, o estado virava `true` e os livros seguintes também caíam no placeholder, mesmo com URL válida.

**Antes:**

```jsx
function CapaLivro({ livro, className = '' }) {
  const [imagemFalhou, setImagemFalhou] = useState(false)

  return (
    <div className={`imagem-capa ${className}`}>
      {livro?.capa_url && !imagemFalhou ? (
        <img
          src={livro.capa_url}
          alt={`Capa de ${livro.titulo}`}
          onError={() => setImagemFalhou(true)}
        />
```

**Depois:**

```jsx
function CapaLivro({ livro, className = '' }) {
  // Guarda a URL que falhou (e não um booleano): o carrossel reaproveita esta
  // instância ao trocar de livro, então a falha de uma capa não pode valer para as outras.
  const [urlComFalha, setUrlComFalha] = useState(null)
  const imagemFalhou = urlComFalha === livro?.capa_url

  return (
    <div className={`imagem-capa ${className}`}>
      {livro?.capa_url && !imagemFalhou ? (
        <img
          src={livro.capa_url}
          alt={`Capa de ${livro.titulo}`}
          onError={() => setUrlComFalha(livro.capa_url)}
        />
```

O estado passa a guardar **qual URL falhou**. A falha é derivada na renderização, sem efeito e sem reset manual.

**Verificação.** Num navegador real (Chrome via DevTools Protocol), com o livro 1 de URL quebrada e o livro 2 com URL válida:

| Código | Livro 2 |
|---|---|
| Antigo | Mostra o placeholder (**bug reproduzido**) |
| Novo | A imagem carrega (**corrigido**) |

---

## 5. Limpeza de template e código de teste

| Item | Ação |
|---|---|
| `frontend/src/index.css` | Reduzido do CSS do template do Vite às regras efetivas: tipografia base, `#root` (coluna de 1126px centralizada, com borda lateral), tamanhos de `h1` e `h2`, `p`. Removidos: variáveis de tema escuro, `code`, `.counter`, `#social`. |
| `frontend/src/assets/` (`hero.png`, `react.svg`, `vite.svg`) | Removidos (nenhum componente os importava). |
| `frontend/public/icons.svg` | Removido (não referenciado). |
| `frontend/index.html` | `lang="pt-BR"` e meta description. O `<title>` já estava correto. |
| `frontend/README.md` | Substituído pelo README real do projeto. |
| `console.log` de debug no controller | Removidos (seção 3.5). |

O layout em coluna de 1126px **foi mantido de propósito**. Removi o `index.css` por inteiro numa tentativa e o visual mudou (largura total, alinhamentos), então recriei o arquivo preservando o layout. As capturas de tela antes e depois mostram o mesmo layout.

Diferenças visuais restantes: o placeholder do card em destaque, que ficava com texto branco sobre fundo creme para quem usa o sistema em modo escuro, agora fica legível. A cor da borda lateral é sempre a clara.

---

## 6. Como configurar e usar

### 6.1 Primeira execução

```bash
npm install
cp .env.example .env        # no Windows: copy .env.example .env
# edite o .env: DB_USER, DB_PASSWORD e ADMIN_API_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # gera a chave
npm start
```

Se o `.env` estiver incompleto, a API **não sobe**, e a mensagem de erro explica o motivo.

### 6.2 Chamando uma rota administrativa

```bash
curl -X POST http://127.0.0.1:3000/livros \
  -H "Authorization: Bearer $ADMIN_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Exemplo","autor":"Autor","preco":39.9}'
```

Sem o header, ou com a chave errada, a resposta é `401 {"mensagem":"Não autorizado."}`.

### 6.3 Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE`, `DB_PORT` | sim | Conexão MySQL. |
| `ADMIN_API_KEY` | **sim** (mín. 32 caracteres) | Chave das rotas de escrita. |
| `CORS_ORIGIN` | não | Origens do frontend, separadas por vírgula. Padrão: `http://localhost:5173,http://127.0.0.1:5173`. **Em produção, defina o domínio real**, ou o navegador bloqueará o site. |
| `TRUST_PROXY` | não | Nº de proxies à frente da API. Defina atrás de proxy, senão o limitador trata todos os clientes como um só IP. |

### 6.4 Usuário de banco com privilégio mínimo

Um usuário de aplicação dedicado, com `SELECT, INSERT, UPDATE, DELETE` apenas em `estante_virtual.*`, foi testado com todas as operações da API e é suficiente. Ele não consegue `DROP TABLE` nem ver outros bancos. O `INSERT/UPDATE/DELETE` já cobre as tabelas `pedidos` e `pedido_itens` do módulo de pedidos. Para criar tabelas ou rodar migrações, use um usuário administrativo à parte.

---

## 7. Decisões de arquitetura (ADRs)

### ADR-001: Autenticação das rotas administrativas

**Contexto.** Cinco rotas alteravam catálogo e estoque sem nenhuma autenticação. Hoje há um único administrador (o Vini) e nenhum painel administrativo no frontend. Os clientes dessas rotas são scripts e ferramentas como curl e Postman.

| Alternativa | Complexidade | Escalabilidade | Testabilidade | Riscos |
|---|---|---|---|---|
| **A. Chave estática (Bearer) em variável de ambiente** *(escolhida)* | Baixa | Média: um único "usuário" | Alta | Sem identidade por pessoa e sem trilha de auditoria. A rotação exige reiniciar a API. Se vazar, vale para tudo. |
| B. Login com usuário e senha + JWT | Alta: tabela de usuários, hash de senha, emissão, expiração, refresh | Alta | Média | Mais superfície de ataque (login, recuperação de senha) e muito mais código para manter. |
| C. API Gateway / OAuth2 (Anypoint, Auth0, etc.) | Alta, com custo e dependência externa | Muito alta | Média | Excesso para uma loja com um administrador. |

**Decisão.** Alternativa A. Ela fecha a falha de segurança agora, com pouco código e sem alterar o modelo de dados que o Vini está desenhando.

**Consequências.** Quem tem a chave faz tudo, e não há registro de "quem fez". A chave deve ser tratada como senha.

**Quando deixa de valer.** Quando houver mais de um administrador, painel de gestão no frontend ou necessidade de auditoria por pessoa (por exemplo, relatórios de cancelamento). Nesse ponto, migrar para a alternativa B ou C. O middleware `exigirAdmin` isola a decisão: só ele muda.

### ADR-002: Falhar na inicialização sem a chave (fail closed)

**Alternativa descartada.** Subir a API com as rotas de escrita desabilitadas, ou abertas, se faltar a chave. Abertas reabre a falha de segurança por um erro de configuração. Desabilitadas esconde o erro e só é percebido quando alguém tenta usar.

**Decisão.** Lançar erro na subida. A falha é imediata, visível e impossível de ignorar.

### ADR-003: O limitador conta apenas respostas 401

**Problema.** Um limitador comum conta todas as requisições. Um administrador legítimo que erre validações (400) seria bloqueado, e o bloqueio por IP puniria quem não errou a chave.

**Decisão.** `requestWasSuccessful: res.statusCode !== 401` com `skipSuccessfulRequests`: só as respostas 401 consomem o limite de 10 em 15 minutos (mais as requisições em andamento, ver a Limitação 1). Há um limite geral separado de 120 req/min por IP.

**Limitação 1: requisições simultâneas contam.** O `express-rate-limit` incrementa o contador **antes** de a requisição ser processada e só devolve o crédito quando a resposta termina com sucesso. Na prática, um administrador legítimo pode ter no máximo `10 − (falhas recentes)` requisições **simultâneas**. Acima disso, o excedente recebe 429 temporariamente, e isso se resolve sozinho assim que as requisições em andamento terminam. Medido: 20 vendas simultâneas com a chave correta resultaram em 10 processadas (7 com 200 e 3 com 400 por estoque) e 10 com 429; logo depois, 5 simultâneas passaram todas. O estoque nunca foi vendido a mais. Isso afeta scripts de carga em massa (por exemplo, importar os 10 mil livros): limite a concorrência do script a cerca de 5 requisições, ou reveja o limite (ver a decisão em aberto no fim desta seção).

**Limitação 2.** O limite é por IP e fica **em memória**. Reiniciar a API zera os contadores. Com mais de uma instância, cada uma conta separado. Nessa situação, trocar o `store` por Redis ou similar.

**Decisão em aberto (Limitação 1).**

| Alternativa | Complexidade | Prós | Contras |
|---|---|---|---|
| A. Manter e limitar a concorrência do script de carga | Nenhuma | Sem mudança de código. | Quem esquecer o limite vê 429 intermitente. |
| B. Subir o limite de 10 para 30 | Mínima (uma linha, mais o teste nº 13) | Comporta cargas moderadas. 30 tentativas em 15 min contra uma chave de 256 bits continuam irrelevantes para força bruta. | O problema persiste acima de 30 simultâneas. |
| C. Contar só depois de a autenticação falhar | Média (reordenar os middlewares e testar) | Elimina a contagem de requisições em andamento. | Uma chave correta passa mesmo com o IP bloqueado. Aceitável com chave aleatória de 256 bits, mas muda a semântica do bloqueio. |

Recomendação: **B agora**, com **A** como orientação para o script de importação. A autenticação por chave estática será substituída quando houver mais de um administrador (ADR-001), então investir em C não compensa. Decisão pendente do time.

### ADR-004: Correção do `CapaLivro` guardando a URL que falhou

| Alternativa | Observação |
|---|---|
| **Guardar a URL que falhou** *(escolhida)* | Localizada no componente, não depende de quem o usa, sem efeitos colaterais. |
| `key={livro.id}` em cada uso do componente | Também resolve (remonta o componente), mas depende de todo ponto de uso lembrar da `key`. Fácil de regredir. |
| `useEffect` para resetar o estado ao trocar de livro | Renderiza um frame com o estado errado e é um padrão desencorajado pelo React para derivar estado. |

### ADR-005: Preservar o layout do `index.css`

A tarefa era remover código de template, não redesenhar. O `#root` de 1126px com borda lateral veio do template, mas o design atual foi construído sobre ele. Removê-lo muda o site inteiro, e essa é uma decisão de design do Vini. Mantido e documentado no próprio arquivo.

---

## 8. Verificação executada

Os testes rodaram contra uma instância **isolada** do MySQL 8.4.9 (porta 3307), com o dump do Vini importado. O MySQL local do desenvolvedor não foi alterado.

| Verificação | Resultado |
|---|---|
| `npm test` | 13 de 13 passam |
| `npm audit` | 0 vulnerabilidades (antes: 4, uma crítica) |
| Lint e `vite build` do frontend | Sem erros |
| Rotas públicas (listar, buscar, busca por texto, buscar por id) | OK |
| Rotas de escrita **sem chave** | 401 |
| Rotas de escrita **com chave errada** | 401 |
| Cadastro, edição, venda, entrada de estoque, remoção **com chave** | OK |
| Validações (preço negativo, quantidade 0, venda acima do estoque) | 400 |
| **Concorrência:** 10 vendas simultâneas de 2 unidades com 11 em estoque | 5 com 200, 5 com 400, estoque final 1, sem venda a mais |
| CORS | Origem permitida recebe o header, origem estranha não |
| API conectada com usuário de privilégio mínimo (sem `root`) | Todas as operações OK, `DROP TABLE` negado |
| Bug das capas | Reproduzido no código antigo, corrigido no novo (navegador real) |

**Não validado:**

- **Layout em celular.** As capturas do Chrome headless saíram cortadas, igual antes e depois das mudanças. Vale conferir num celular real ou no modo responsivo do navegador.
- **Conexão com o MySQL real do Vini.** Só foi replicado o usuário e as permissões no banco de teste.
- **Rate limit sob carga real e atrás de proxy.** Só foi testado de forma funcional.

---

## 9. Pendências e achados (não corrigidos, decisão do Vini)

Estão na lógica de negócio, que ficou fora do escopo.

| # | Achado | Impacto | Sugestão |
|---|---|---|---|
| 1 | `PUT /livros/:id` sem `isbn` ou `capa_url` **zera** esses campos (confirmado no livro 19). | Perda de dados por edição parcial. | Atualizar só os campos enviados, ou exigir o objeto completo. |
| 2 | `DELETE` de livro que já tem pedido retorna **500** (chave estrangeira `fk_item_livro`). | Erro genérico, e apagar o livro destruiria o histórico. | Exclusão lógica (coluna `ativo`) e resposta 409 clara. |
| 3 | `estoqueRestante` na resposta de `vender` vem de uma leitura anterior à venda. | Valor possivelmente defasado em vendas concorrentes. O estoque em si está protegido (o `UPDATE ... WHERE quantidade >= ?` é atômico). | Ler o valor dentro da transação do módulo de pedidos. |
| 4 | Sem `CHECK (quantidade >= 0)` na tabela `livros`. | Proteção só pela aplicação. | Adicionar a restrição como segunda camada. |
| 5 | O checkout coleta nome, telefone, CEP, endereço e complemento, mas `pedidos` guarda só `cliente_nome` e `cliente_email`. | Definir o que será armazenado, considerando a LGPD (finalidade e minimização). | Decidir os campos antes de construir o "salvar". |
| 6 | Sem índices em `titulo`/`autor` e em `pedidos.status`/`criado_em`. Sem data de cancelamento nem histórico de status. | Lentidão e falta de dados para os relatórios planejados. | Incluir no desenho do módulo de pedidos. |
| 7 | `conexao.js` usa `createConnection` (sem pool). | Uma conexão única que cai quando fica ociosa, e não suporta transações concorrentes. O módulo de pedidos com transações **precisa de pool** (`createPool` + `getConnection`). | Migrar antes de implementar as transações. |
| 8 | Dados de teste no banco: "Teste", "Livro Teste", "Livro Teste Backend", "Livro atualizado via teste", "Emily Linda", um "Harry Potter" a R$ 2,00 com foto de gato, "O Hobbit" duplicado (ids 2 e 8), ISBN sem restrição de unicidade. | Aparecem na vitrine. | Limpar antes de ir ao ar. |
| 9 | O frontend mostra só os 20 primeiros livros (ignora a paginação da API). O carrinho guarda preço e estoque desatualizados. O modal não trata foco nem tecla Esc. | Experiência e acessibilidade. | Itens do plano de melhoria do frontend. |

---

## 10. Como reverter

As mudanças chegam ao `main` por um Pull Request sobre o commit `5071023`. Para desfazê-las:

- **Antes do merge:** basta fechar o Pull Request. Nada muda no `main`.
- **Depois do merge:** use "Revert" na página do Pull Request no GitHub, ou `git revert -m 1 <commit-do-merge>`. O histórico é preservado.
- **Ver exatamente o que mudou:** `git diff 5071023..main` (ou a aba "Files changed" do Pull Request).

Mantenha as mudanças futuras (módulo de pedidos) em branches e Pull Requests. Isso dá revisão e permite reverter cada entrega separadamente.

---

## 11. Segurança operacional: pontos de atenção

- **A `ADMIN_API_KEY` é uma senha.** Não deve ir para o git, para o chat nem para o frontend.
- **Nunca coloque a chave em variável `VITE_*`.** Tudo com esse prefixo é embutido no JavaScript público do site e fica visível para qualquer visitante. Quando houver um painel administrativo, a chave deve ser digitada por quem administra, ou a autenticação deve migrar para login (ver ADR-001).
- **Credenciais compartilhadas por mensagem.** Troque qualquer senha ou chave que tenha sido enviada por chat ou e-mail antes de publicar o site.
- **Repositório público.** Nunca faça commit de `.env`, dumps do banco ou chaves. O `.gitignore` cobre `.env`, mas só o `.env.example` (sem valores reais) deve ser versionado.
- **HTTPS em produção.** A chave trafega no header `Authorization`. Sem HTTPS, ela pode ser interceptada. Coloque a API atrás de um proxy com TLS.
- **Porta e CORS.** A porta 3000 e a URL `http://127.0.0.1:3000/livros` do frontend (`API_URL` em `App.jsx`) estão fixas no código. Para produção, vale externalizar a porta e usar uma variável `VITE_API_URL` (esta sim pública, pois é só um endereço).
