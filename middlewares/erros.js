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
