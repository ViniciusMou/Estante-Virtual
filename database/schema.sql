-- Estrutura do banco da Estante Virtual (MySQL 8.0+).
--
-- Reflete o banco de desenvolvimento do projeto (dump de 15/12/2026), sem dados.
-- É idempotente: pode ser executado mais de uma vez sem apagar nada existente
-- (CREATE ... IF NOT EXISTS). Alterações em tabelas já criadas exigem migração.
--
-- Uso:
--   mysql -u <usuario> -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS `estante_virtual`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE `estante_virtual`;

CREATE TABLE IF NOT EXISTS `livros` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(255) NOT NULL,
  `autor` varchar(255) NOT NULL,
  `preco` decimal(10,2) NOT NULL,
  `quantidade` int DEFAULT '1',
  `vendidos` int DEFAULT '0',
  `isbn` varchar(20) DEFAULT NULL,
  `capa_url` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Criada antes de pedido_itens porque este tem chave estrangeira para ela.
CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `cliente_nome` varchar(255) NOT NULL,
  `cliente_email` varchar(255) DEFAULT NULL,
  `valor_total` decimal(10,2) NOT NULL,
  `status` enum('pendente','pago','enviado','cancelado') NOT NULL DEFAULT 'pendente',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- titulo_livro e preco_unitario guardam o valor no momento da compra:
-- mudar o livro depois não altera o histórico dos pedidos.
CREATE TABLE IF NOT EXISTS `pedido_itens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pedido_id` int NOT NULL,
  `livro_id` int NOT NULL,
  `titulo_livro` varchar(255) NOT NULL,
  `quantidade` int NOT NULL,
  `preco_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_item_pedido` (`pedido_id`),
  KEY `fk_item_livro` (`livro_id`),
  CONSTRAINT `fk_item_livro` FOREIGN KEY (`livro_id`) REFERENCES `livros` (`id`),
  CONSTRAINT `fk_item_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`),
  CONSTRAINT `chk_quantidade_item` CHECK ((`quantidade` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
