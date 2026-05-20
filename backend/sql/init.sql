CREATE DATABASE IF NOT EXISTS `brava_beer`;
USE `brava_beer`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('ADMIN','USER','INVENTORY_MANAGER') NOT NULL DEFAULT 'USER',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `beers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `type` VARCHAR(60) NOT NULL,
  `abv` DECIMAL(4,2) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  `stock` INT UNSIGNED NOT NULL DEFAULT 0,
  `image` VARCHAR(255) NOT NULL,
  `available` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `inventory_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `beer_id` INT UNSIGNED NOT NULL,
  `action_type` VARCHAR(20) NOT NULL DEFAULT 'UPDATE',
  `action` VARCHAR(80) NOT NULL,
  `change_amount` INT NOT NULL,
  `previous_stock` INT NULL,
  `new_stock` INT NULL,
  `quantity_sold` INT NULL,
  `note` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_log_beer` FOREIGN KEY (`beer_id`) REFERENCES `beers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `modules` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `module_inventory` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `module_id` INT UNSIGNED NOT NULL,
  `beer_id` INT UNSIGNED NOT NULL,
  `stock` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_module_beer` (`module_id`,`beer_id`),
  CONSTRAINT `fk_module_inventory_module` FOREIGN KEY (`module_id`) REFERENCES `modules`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_module_inventory_beer` FOREIGN KEY (`beer_id`) REFERENCES `beers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `inventory_transfers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `from_module` INT UNSIGNED DEFAULT NULL,
  `to_module` INT UNSIGNED DEFAULT NULL,
  `beer_id` INT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `transfer_type` ENUM('INCOMING','TRANSFER','SALE','LOSS','RESTOCK') NOT NULL,
  `note` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_transfer_from_module` FOREIGN KEY (`from_module`) REFERENCES `modules`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfer_to_module` FOREIGN KEY (`to_module`) REFERENCES `modules`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfer_beer` FOREIGN KEY (`beer_id`) REFERENCES `beers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT UNSIGNED NOT NULL,
  `module_id` INT UNSIGNED NULL,
  `total` DECIMAL(10,2) NOT NULL,
  `tax_amount` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `status` ENUM('PENDING','PAID','VERIFIED') NOT NULL DEFAULT 'PENDING',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_order_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_module` FOREIGN KEY (`module_id`) REFERENCES `modules`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `beer_id` INT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_order_item_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_item_beer` FOREIGN KEY (`beer_id`) REFERENCES `beers`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `proof_image` VARCHAR(255) DEFAULT NULL,
  `payment_status` ENUM('PENDING','APPROVED') NOT NULL DEFAULT 'PENDING',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_payment_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO `users` (`name`,`email`,`password`,`role`) VALUES
('Brava Admin','admin@bravabeer.com','$2a$10$YFEmcGg8cqiI2q5.xp6gYO8poT7vNOcXWdLJoN6A/N7EMIYDi9l5e','ADMIN'),
('Brava Inventario','inventory@bravabeer.com','$2a$10$YFEmcGg8cqiI2q5.xp6gYO8poT7vNOcXWdLJoN6A/N7EMIYDi9l5e','INVENTORY_MANAGER');

INSERT IGNORE INTO `modules` (`name`) VALUES
('Bodega principal'),
('Barra principal'),
('Terraza'),
('Zona VIP'),
('Punto de venta');

INSERT IGNORE INTO `beers` (`name`,`description`,`type`,`abv`,`price`,`stock`,`image`,`available`) VALUES
('Golden Lager','Cerveza ligera con notas maltosas y final seco. Perfecta para disfrutar en cualquier ocasión.','Lager',4.8,4.90,24,'https://images.unsplash.com/photo-1556197522-0d0afc9abf31?auto=format&fit=crop&w=800&q=80',1),
('Brava IPA','IPA intensa con aromas cítricos y amargos de lúpulo fresco. Ideal para los fans de sabores potentes.','IPA',6.8,6.50,12,'https://images.unsplash.com/photo-1514516870923-146029aeeca3?auto=format&fit=crop&w=800&q=80',1),
('Stout Noche','Stout cremosa con cacao oscuro, café tostado y cuerpo aterciopelado. Elegante y persistente.','Stout',7.2,7.20,8,'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',1),
('Amber Ale','Robusta y balanceada con toques de caramelo y frutos secos. Cálida y sofisticada.','Ale',5.5,5.20,18,'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',1),
('Sour Sunset','Refrescante sour con acidez frutal y un acabado limpio. Perfecta para verano.','Sour',5.0,5.80,14,'https://images.unsplash.com/photo-1527169402691-a12357d051a3?auto=format&fit=crop&w=800&q=80',1),
('Pilsner Oro','Clásica pilsner con final crujiente y notas florales de lúpulo noble.','Pilsner',5.2,4.70,20,'https://images.unsplash.com/photo-1558198635-6b688cc4ce71?auto=format&fit=crop&w=800&q=80',1),
('Porter Brava','Porter suave con maltas tostadas, chocolate y un cuerpo redondo.','Porter',6.1,6.00,10,'https://images.unsplash.com/photo-1511407397940-d57f68e81203?auto=format&fit=crop&w=800&q=80',1),
('Hazy Nectar','New England IPA jugosa con mango y cítricos, sedosa y aromática.','NE IPA',6.5,6.70,16,'https://images.unsplash.com/photo-1549492426-3a2d1f9b6c47?auto=format&fit=crop&w=800&q=80',1),
('Session Blonde','Blonde ale ligera, floral y fácil de beber. Diseñada para largas jornadas.','Blonde Ale',4.3,4.30,30,'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=800&q=80',1),
('Barley Wine','Cerveza de barril robusta con notas de frutos secos y miel tostada.','Barley Wine',10.0,8.50,6,'https://images.unsplash.com/photo-1555050279-150cee0e2fb5?auto=format&fit=crop&w=800&q=80',1);

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 24
FROM `modules` m
JOIN `beers` b ON b.name = 'Golden Lager'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 12
FROM `modules` m
JOIN `beers` b ON b.name = 'Brava IPA'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 8
FROM `modules` m
JOIN `beers` b ON b.name = 'Stout Noche'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 18
FROM `modules` m
JOIN `beers` b ON b.name = 'Amber Ale'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 14
FROM `modules` m
JOIN `beers` b ON b.name = 'Sour Sunset'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 20
FROM `modules` m
JOIN `beers` b ON b.name = 'Pilsner Oro'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 10
FROM `modules` m
JOIN `beers` b ON b.name = 'Porter Brava'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 16
FROM `modules` m
JOIN `beers` b ON b.name = 'Hazy Nectar'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 30
FROM `modules` m
JOIN `beers` b ON b.name = 'Session Blonde'
WHERE m.name = 'Punto de venta';

INSERT IGNORE INTO `module_inventory` (`module_id`,`beer_id`,`stock`)
SELECT m.id, b.id, 6
FROM `modules` m
JOIN `beers` b ON b.name = 'Barley Wine'
WHERE m.name = 'Punto de venta';

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 24, 0, 24, 24, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Golden Lager'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 12, 0, 12, 12, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Brava IPA'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 8, 0, 8, 8, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Stout Noche'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 18, 0, 18, 18, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Amber Ale'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 14, 0, 14, 14, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Sour Sunset'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 20, 0, 20, 20, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Pilsner Oro'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 10, 0, 10, 10, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Porter Brava'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 16, 0, 16, 16, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Hazy Nectar'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 30, 0, 30, 30, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Session Blonde'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );

INSERT INTO `inventory_logs` (`beer_id`,`action_type`,`action`,`change_amount`,`previous_stock`,`new_stock`,`quantity_sold`,`note`)
SELECT b.id, 'RESTOCK', 'Inicialización de stock', 6, 0, 6, 6, 'Carga inicial de cervezas'
FROM `beers` b
WHERE b.name = 'Barley Wine'
  AND NOT EXISTS (
    SELECT 1 FROM `inventory_logs` il WHERE il.beer_id = b.id AND il.action = 'Inicialización de stock' AND il.action_type = 'RESTOCK'
  );
