
const pedidosRepository = require("../repositories/pedidosRepository");

async function criarPedido(dados) {
    const { clienteNome, clienteEmail, itens } = dados;

    if (!clienteNome || typeof clienteNome !== "string" || !clienteNome.trim()) {
        throw new Error("NOME_CLIENTE_INVALIDO");
    }

    if (clienteEmail && typeof clienteEmail !== "string") {
        throw new Error("EMAIL_CLIENTE_INVALIDO");
    }

    if (!Array.isArray(itens) || itens.length === 0) {
        throw new Error("ITENS_PEDIDO_INVALIDOS");
    }

    const itensValidados = [];
    const livrosAdicionados = new Set();

    for (const item of itens) {
        const livroId = Number(item.livroId);
        const quantidade = Number(item.quantidade);

        if (
            !Number.isInteger(livroId) ||
            livroId <= 0 ||
            !Number.isInteger(quantidade) ||
            quantidade <= 0
        ) {
            throw new Error("ITEM_PEDIDO_INVALIDO");
        }

        if (livrosAdicionados.has(livroId)) {
            throw new Error("LIVRO_DUPLICADO_NO_PEDIDO");
        }

        livrosAdicionados.add(livroId);

        itensValidados.push({
            livroId,
            quantidade
        });
    }

    return await pedidosRepository.criarPedido(
        clienteNome.trim(),
        clienteEmail ? clienteEmail.trim() : null,
        itensValidados
    );
}

async function listarPedidos() {
    return await pedidosRepository.listarPedidos();
}

async function buscarPedidoPorId(id) {
    const pedidoId = Number(id);

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        throw new Error("ID_PEDIDO_INVALIDO");
    }

    return await pedidosRepository.buscarPedidoPorId(pedidoId);
}

async function atualizarStatusPedido(id, status) {
    const pedidoId = Number(id);

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        throw new Error("ID_PEDIDO_INVALIDO");
    }

    const statusPermitidos = [
        "pendente",
        "pago",
        "enviado",
        "cancelado"
    ];

    if (!statusPermitidos.includes(status)) {
        throw new Error("STATUS_PEDIDO_INVALIDO");
    }

    return await pedidosRepository.atualizarStatusPedido(
        pedidoId,
        status
    );
}

module.exports = {
    criarPedido,
    listarPedidos,
    buscarPedidoPorId,
    atualizarStatusPedido
};
