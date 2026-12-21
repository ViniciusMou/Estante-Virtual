
const express = require("express");
const pedidosController = require("../controllers/pedidosController");
const { exigirAdmin } = require("../middlewares/autenticacao");

const router = express.Router();

// Checkout público: permite que clientes criem pedidos.
router.post("/", pedidosController.criarPedido);

// Rotas administrativas: exigem autenticação.
router.get("/", exigirAdmin, pedidosController.listarPedidos);
router.get("/:id", exigirAdmin, pedidosController.buscarPedidoPorId);
router.patch("/:id/status", exigirAdmin, pedidosController.atualizarStatusPedido);

module.exports = router;
