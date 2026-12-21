
const conexao = require("../conexao");

async function criarPedido(clienteNome, clienteEmail, itens) {
    const banco = conexao.promise();

    try {
        await banco.beginTransaction();

        let valorTotal = 0;
        const itensProcessados = [];

        for (const item of itens) {
            const [livros] = await banco.query(
                `SELECT id, titulo, preco, quantidade
                 FROM livros
                 WHERE id = ?
                 FOR UPDATE`,
                [item.livroId]
            );

            const livro = livros[0];

            if (!livro) {
                throw new Error(`LIVRO_NAO_ENCONTRADO:${item.livroId}`);
            }

            if (livro.quantidade < item.quantidade) {
                throw new Error(`ESTOQUE_INSUFICIENTE:${livro.id}`);
            }

            const precoUnitario = Math.round(Number(livro.preco) * 100);
            const subtotal = precoUnitario * item.quantidade;

            valorTotal += subtotal;

            itensProcessados.push({
                livroId: livro.id,
                titulo: livro.titulo,
                quantidade: item.quantidade,
                precoUnitario,
                subtotal
            });
        }

        const [pedido] = await banco.query(
            `INSERT INTO pedidos
             (cliente_nome, cliente_email, valor_total)
             VALUES (?, ?, ?)`,
            [clienteNome, clienteEmail, valorTotal / 100]
        );

        const pedidoId = pedido.insertId;

        for (const item of itensProcessados) {
            await banco.query(
                `UPDATE livros
                 SET quantidade = quantidade - ?,
                     vendidos = vendidos + ?
                 WHERE id = ?`,
                [item.quantidade, item.quantidade, item.livroId]
            );

            await banco.query(
                `INSERT INTO pedido_itens
                 (pedido_id, livro_id, titulo_livro, quantidade,
                  preco_unitario, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    pedidoId,
                    item.livroId,
                    item.titulo,
                    item.quantidade,
                    item.precoUnitario / 100,
                    item.subtotal / 100
                ]
            );
        }

        await banco.commit();

        return {
            pedidoId,
            valorTotal: valorTotal / 100
        };

    } catch (erro) {
        await banco.rollback();
        throw erro;
    }
}

async function listarPedidos() {
    const banco = conexao.promise();

    const [pedidos] = await banco.query(
        `SELECT
            id,
            cliente_nome AS clienteNome,
            cliente_email AS clienteEmail,
            valor_total AS valorTotal,
            status,
            criado_em AS criadoEm
         FROM pedidos
         ORDER BY criado_em DESC`
    );

    return pedidos;
}

async function buscarPedidoPorId(id) {
    const banco = conexao.promise();

    const [pedidos] = await banco.query(
        `SELECT
            id,
            cliente_nome AS clienteNome,
            cliente_email AS clienteEmail,
            valor_total AS valorTotal,
            status,
            criado_em AS criadoEm
         FROM pedidos
         WHERE id = ?`,
        [id]
    );

    if (pedidos.length === 0) {
        return null;
    }

    const pedido = pedidos[0];

    const [itens] = await banco.query(
        `SELECT
            id,
            livro_id AS livroId,
            titulo_livro AS titulo,
            quantidade,
            preco_unitario AS precoUnitario,
            subtotal
         FROM pedido_itens
         WHERE pedido_id = ?`,
        [id]
    );

    pedido.itens = itens;

    return pedido;
}

async function atualizarStatusPedido(id, novoStatus) {
    const banco = conexao.promise();

    try {
        await banco.beginTransaction();

        const [pedidos] = await banco.query(
            `SELECT id, status
             FROM pedidos
             WHERE id = ?
             FOR UPDATE`,
            [id]
        );

        if (pedidos.length === 0) {
            await banco.commit();
            return null;
        }

        const pedido = pedidos[0];

        if (pedido.status === novoStatus) {
            await banco.commit();

            return {
                id: pedido.id,
                status: pedido.status
            };
        }

        if (pedido.status === "enviado" || pedido.status === "cancelado") {
            throw new Error("TRANSICAO_STATUS_INVALIDA");
        }

        if (
            pedido.status === "pendente" &&
            novoStatus !== "pago" &&
            novoStatus !== "cancelado"
        ) {
            throw new Error("TRANSICAO_STATUS_INVALIDA");
        }

        if (
            pedido.status === "pago" &&
            novoStatus !== "enviado" &&
            novoStatus !== "cancelado"
        ) {
            throw new Error("TRANSICAO_STATUS_INVALIDA");
        }

        if (novoStatus === "cancelado") {
            const [itens] = await banco.query(
                `SELECT livro_id, quantidade
                 FROM pedido_itens
                 WHERE pedido_id = ?`,
                [id]
            );

            for (const item of itens) {
                await banco.query(
                    `UPDATE livros
                     SET quantidade = quantidade + ?,
                         vendidos = GREATEST(vendidos - ?, 0)
                     WHERE id = ?`,
                    [item.quantidade, item.quantidade, item.livro_id]
                );
            }
        }

        await banco.query(
            `UPDATE pedidos
             SET status = ?
             WHERE id = ?`,
            [novoStatus, id]
        );

        await banco.commit();

        return {
            id: pedido.id,
            status: novoStatus
        };

    } catch (erro) {
        await banco.rollback();
        throw erro;
    }
}

module.exports = {
    criarPedido,
    listarPedidos,
    buscarPedidoPorId,
    atualizarStatusPedido
};
