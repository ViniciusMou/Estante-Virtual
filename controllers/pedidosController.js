
const pedidosService = require("../services/pedidosService");

async function criarPedido(req, res) {
    try {
        const resultado = await pedidosService.criarPedido(req.body);

        return res.status(201).json({
            mensagem: "Pedido criado com sucesso!",
            pedido: resultado
        });

    } catch (erro) {
        console.error("Erro ao criar pedido:", erro.message);

        const errosValidacao = {
            NOME_CLIENTE_INVALIDO: "Nome do cliente inválido.",
            EMAIL_CLIENTE_INVALIDO: "E-mail do cliente inválido.",
            ITENS_PEDIDO_INVALIDOS: "O pedido precisa ter pelo menos um item.",
            ITEM_PEDIDO_INVALIDO: "Um dos itens do pedido é inválido.",
            LIVRO_DUPLICADO_NO_PEDIDO: "O mesmo livro não pode aparecer duas vezes no pedido."
        };

        if (errosValidacao[erro.message]) {
            return res.status(400).json({
                erro: errosValidacao[erro.message]
            });
        }

        if (erro.message.startsWith("LIVRO_NAO_ENCONTRADO:")) {
            return res.status(404).json({
                erro: "Um dos livros não foi encontrado."
            });
        }

        if (erro.message.startsWith("ESTOQUE_INSUFICIENTE:")) {
            return res.status(409).json({
                erro: "Estoque insuficiente para um dos livros."
            });
        }

        return res.status(500).json({
            erro: "Erro interno ao criar pedido."
        });
    }
}

async function listarPedidos(req, res) {
    try {
        const pedidos = await pedidosService.listarPedidos();

        return res.status(200).json({
            total: pedidos.length,
            pedidos
        });

    } catch (erro) {
        console.error("Erro ao listar pedidos:", erro.message);

        return res.status(500).json({
            erro: "Erro interno ao listar pedidos."
        });
    }
}

async function buscarPedidoPorId(req, res) {
    try {
        const pedido = await pedidosService.buscarPedidoPorId(req.params.id);

        if (!pedido) {
            return res.status(404).json({
                erro: "Pedido não encontrado."
            });
        }

        return res.status(200).json({
            pedido
        });

    } catch (erro) {
        console.error("Erro ao buscar pedido:", erro.message);

        if (erro.message === "ID_PEDIDO_INVALIDO") {
            return res.status(400).json({
                erro: "ID do pedido inválido."
            });
        }

        return res.status(500).json({
            erro: "Erro interno ao buscar pedido."
        });
    }
}

async function atualizarStatusPedido(req, res) {
    try {
        const { status } = req.body;

        const pedido = await pedidosService.atualizarStatusPedido(
            req.params.id,
            status
        );

        if (!pedido) {
            return res.status(404).json({
                erro: "Pedido não encontrado."
            });
        }

        return res.status(200).json({
            mensagem: "Status do pedido atualizado com sucesso!",
            pedido
        });

    } catch (erro) {
        console.error("Erro ao atualizar status:", erro.message);

        if (erro.message === "ID_PEDIDO_INVALIDO") {
            return res.status(400).json({
                erro: "ID do pedido inválido."
            });
        }

        if (erro.message === "STATUS_PEDIDO_INVALIDO") {
            return res.status(400).json({
                erro: "Status inválido. Utilize: pendente, pago, enviado ou cancelado."
            });
        }

        if (erro.message === "TRANSICAO_STATUS_INVALIDA") {
            return res.status(409).json({
                erro: "Essa alteração de status não é permitida."
            });
        }

        return res.status(500).json({
            erro: "Erro interno ao atualizar status do pedido."
        });
    }
}

module.exports = {
    criarPedido,
    listarPedidos,
    buscarPedidoPorId,
    atualizarStatusPedido
};
