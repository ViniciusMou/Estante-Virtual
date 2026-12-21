
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const livrosRoutes = require("./routes/livrosRoutes");
const pedidosRoutes = require("./routes/pedidosRoutes");

const { validarConfiguracaoAdmin } = require("./middlewares/autenticacao");
const { rotaNaoEncontrada, tratarErros } = require("./middlewares/erros");

// Impede a inicialização com uma chave administrativa ausente ou inválida.
validarConfiguracaoAdmin();

const PORTA = 3000;

const origensPermitidas = (
    process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173"
)
    .split(",")
    .map((origem) => origem.trim())
    .filter(Boolean);

const app = express();

// Cabeçalhos de segurança.
app.use(helmet());

// Configuração opcional para ambientes atrás de proxy.
if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

// Controle de origens permitidas.
app.use(cors({
    origin(origem, callback) {
        callback(null, !origem || origensPermitidas.includes(origem));
    },
   methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// Limitação global de requisições.
app.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        mensagem: "Muitas requisições. Tente novamente em instantes."
    }
}));

// Limite de tamanho do corpo das requisições.
app.use(express.json({ limit: "100kb" }));

// Rotas da aplicação.
app.use("/livros", livrosRoutes);
app.use("/pedidos", pedidosRoutes);

// Tratamento de rotas inexistentes e erros.
app.use(rotaNaoEncontrada);
app.use(tratarErros);

// Permite importar o app nos testes sem abrir a porta.
if (require.main === module) {
    app.listen(PORTA, function() {
        console.log(`Servidor rodando na porta ${PORTA}`);
    });
}

module.exports = app;
