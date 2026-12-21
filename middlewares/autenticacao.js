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
