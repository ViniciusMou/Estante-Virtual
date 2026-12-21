const express = require("express");
const livrosController = require("../controllers/livrosController");
const { exigirAdmin } = require("../middlewares/autenticacao");

const router = express.Router();

// Públicas: vitrine da loja.
router.get("/", livrosController.listar);
router.get("/:id", livrosController.buscarPorId);

// Administrativas: alteram catálogo e estoque, exigem a chave de administrador.
router.post("/", exigirAdmin, livrosController.cadastrar);
router.put("/:id", exigirAdmin, livrosController.atualizar);
router.delete("/:id", exigirAdmin, livrosController.remover);
router.post("/:id/vender", exigirAdmin, livrosController.vender);
router.post("/:id/entrada-estoque", exigirAdmin, livrosController.entradaEstoque);

module.exports = router;
