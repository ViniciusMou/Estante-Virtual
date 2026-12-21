
const crypto = require("crypto");
const { rateLimit } = require("express-rate-limit");

const TAMANHO_MINIMO_CHAVE = 32;

function sha256(valor) {
    return crypto.createHash("sha256").update(valor).digest();
}

// Impede a inicialização com uma chave administrativa ausente ou inválida.
function validarConfiguracaoAdmin() {
    const chave = process.env.ADMIN_API_KEY;

    if (!chave || chave.length < TAMANHO_MINIMO_CHAVE) {
        throw new Error(
            `ADMIN_API_KEY ausente ou curta demais (mínimo de ${TAMANHO_MINIMO_CHAVE} caracteres). ` +
            "Gere uma com: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
        );
    }
}

// Extrai somente um token no formato Bearer.
function extrairToken(req) {
    const autorizacao = req.get("authorization") || "";
    const partes = autorizacao.trim().split(/\s+/);

    if (
        partes.length !== 2 ||
        partes[0].toLowerCase() !== "bearer" ||
        !partes[1]
    ) {
        return null;
    }

    return partes[1];
}

function autenticarAdmin(req, res, next) {
    const token = extrairToken(req);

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

// Limita tentativas de autenticação inválidas.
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

// Aplica o limitador antes de autenticar.
const exigirAdmin = [limitadorTentativasAdmin, autenticarAdmin];

module.exports = {
    validarConfiguracaoAdmin,
    autenticarAdmin,
    exigirAdmin
};
