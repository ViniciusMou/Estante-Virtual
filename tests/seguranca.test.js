
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const CHAVE = "k".repeat(40);
const ORIGEM_OK = "http://localhost:5173";

process.env.ADMIN_API_KEY = CHAVE;
process.env.CORS_ORIGIN = ORIGEM_OK;

// Substitui a conexão MySQL por um dublê.
// Os testes não dependem de um banco rodando.
const caminhoConexao = require.resolve("../conexao");

require.cache[caminhoConexao] = {
    id: caminhoConexao,
    filename: caminhoConexao,
    loaded: true,
    exports: {
        promise: () => ({
            query: async (sql) => {
                if (/COUNT\(\*\)/i.test(sql)) return [[{ total: 0 }]];
                if (/^\s*DELETE/i.test(sql)) return [{ affectedRows: 0 }];
                return [[]];
            }
        })
    }
};

const app = require(path.join(__dirname, "..", "server.js"));
// Permite simular IPs diferentes exclusivamente durante os testes.
app.set("trust proxy", "loopback");
let servidor;
let base;

before(async () => {
    await new Promise((resolve) => {
        servidor = app.listen(0, "127.0.0.1", resolve);
    });

    base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => servidor.close());

let contadorIps = 1;

const chamar = (rota, opcoes = {}, ip) => {
    const headers = new Headers(opcoes.headers || {});

    headers.set(
        "X-Forwarded-For",
        ip || `198.51.100.${contadorIps++}`
    );

    return fetch(`${base}${rota}`, {
        ...opcoes,
        headers
    });
};
const comChave = (chave) => ({
    Authorization: `Bearer ${chave}`
});

// ==========================================
// TESTES DE LEITURA E AUTENTICAÇÃO
// ==========================================

test("rotas públicas de leitura não exigem chave", async () => {
    const resposta = await chamar("/livros");

    assert.equal(resposta.status, 200);
});

test("rota de escrita sem credencial retorna 401", async () => {
    const resposta = await chamar("/livros/1", {
        method: "DELETE"
    });

    assert.equal(resposta.status, 401);
    assert.equal(resposta.headers.get("www-authenticate"), "Bearer");
});

test("rota de escrita com chave errada retorna 401", async () => {
    const resposta = await chamar("/livros/1", {
        method: "DELETE",
        headers: comChave("x".repeat(40))
    });

    assert.equal(resposta.status, 401);
});

test("chave de tamanho diferente não derruba o servidor", async () => {
    const resposta = await chamar("/livros/1", {
        method: "DELETE",
        headers: comChave("curta")
    });

    assert.equal(resposta.status, 401);
});

test("esquema de autenticação diferente de Bearer é recusado", async () => {
    const resposta = await chamar("/livros/1", {
        method: "DELETE",
        headers: {
            Authorization: `Basic ${CHAVE}`
        }
    });

    assert.equal(resposta.status, 401);
});

test("rota de escrita com a chave correta chega ao controller", async () => {
    const resposta = await chamar("/livros/1", {
        method: "DELETE",
        headers: comChave(CHAVE)
    });

    // 404 do controller: passou pela autenticação.
    assert.equal(resposta.status, 404);
});

// ==========================================
// TESTES DE PROTEÇÃO DAS ROTAS DE PEDIDOS
// ==========================================

test("listagem de pedidos exige autenticação", async () => {
    const resposta = await chamar("/pedidos");

    assert.equal(resposta.status, 401);
});

test("consulta individual de pedido exige autenticação", async () => {
    const resposta = await chamar("/pedidos/1");

    assert.equal(resposta.status, 401);
});

test("alteração de status de pedido exige autenticação", async () => {
    const resposta = await chamar("/pedidos/1/status", {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: "pago" })
    });

    assert.equal(resposta.status, 401);
});

test("criação de pedido continua pública e valida os dados", async () => {
    const resposta = await chamar("/pedidos", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({})
    });

    const corpo = await resposta.json();

    assert.equal(resposta.status, 400);
    assert.deepEqual(corpo, {
        erro: "Nome do cliente inválido."
    });
});

// ==========================================
// TESTES DE PROTEÇÃO DAS ROTAS DE LIVROS
// ==========================================

test("todas as rotas de escrita de livros estão protegidas", async () => {
    const rotas = [
        ["POST", "/livros"],
        ["PUT", "/livros/1"],
        ["DELETE", "/livros/1"],
        ["POST", "/livros/1/vender"],
        ["POST", "/livros/1/entrada-estoque"]
    ];

    for (const [metodo, rota] of rotas) {
        const resposta = await chamar(rota, {
            method: metodo
        });

        assert.equal(resposta.status, 401, `${metodo} ${rota}`);
    }
});

// ==========================================
// TESTES DE TRATAMENTO DE ERROS
// ==========================================

test("JSON malformado retorna 400 em JSON, sem stack trace", async () => {
    const resposta = await chamar("/livros", {
        method: "POST",
        headers: {
            ...comChave(CHAVE),
            "Content-Type": "application/json"
        },
        body: "{ invalido"
    });

    const corpo = await resposta.text();

    assert.equal(resposta.status, 400);
    assert.doesNotMatch(corpo, /SyntaxError|node_modules|at /);

    assert.deepEqual(JSON.parse(corpo), {
        mensagem: "Requisição inválida."
    });
});

test("corpo acima de 100kb retorna 413", async () => {
    const resposta = await chamar("/livros", {
        method: "POST",
        headers: {
            ...comChave(CHAVE),
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            titulo: "a".repeat(200 * 1024)
        })
    });

    assert.equal(resposta.status, 413);
});

test("rota inexistente retorna 404 em JSON", async () => {
    const resposta = await chamar("/nao-existe");

    assert.equal(resposta.status, 404);

    assert.deepEqual(await resposta.json(), {
        mensagem: "Rota não encontrada."
    });
});

// ==========================================
// TESTES DE CABEÇALHOS E CORS
// ==========================================

test("CORS: origem autorizada recebe o header, origem desconhecida não", async () => {
    const permitida = await chamar("/livros", {
        headers: {
            Origin: ORIGEM_OK
        }
    });

    const negada = await chamar("/livros", {
        headers: {
            Origin: "https://malicioso.example"
        }
    });

    assert.equal(
        permitida.headers.get("access-control-allow-origin"),
        ORIGEM_OK
    );

    assert.equal(
        negada.headers.get("access-control-allow-origin"),
        null
    );
});

test("helmet remove X-Powered-By e adiciona cabeçalhos de segurança", async () => {
    const resposta = await chamar("/livros");

    assert.equal(resposta.headers.get("x-powered-by"), null);
    assert.equal(resposta.headers.get("x-content-type-options"), "nosniff");
});

// ==========================================
// TESTE DE LIMITE DE TENTATIVAS
// Deve permanecer por último.
// ==========================================

test("após 10 tentativas inválidas o IP é bloqueado com 429", async () => {
    let ultimo;

    const ipTeste = "203.0.113.10";

    for (let i = 0; i < 12; i++) {
        ultimo = await chamar(
            "/livros/1",
            {
                method: "DELETE",
                headers: comChave("errada")
            },
            ipTeste
        );
    }

    assert.equal(ultimo.status, 429);

    const correta = await chamar(
        "/livros/1",
        {
            method: "DELETE",
            headers: comChave(CHAVE)
        },
        ipTeste
    );

    assert.equal(correta.status, 429);
});