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
