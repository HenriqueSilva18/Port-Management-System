-- Script para criar a tabela Texture e inserir dados iniciais
-- Execute este script manualmente na base de dados Dev

CREATE TABLE IF NOT EXISTS `Texture` (
    `Id` int NOT NULL AUTO_INCREMENT,
    `ObjectType` varchar(50) CHARACTER SET utf8mb4 NOT NULL,
    `ObjectId` varchar(100) CHARACTER SET utf8mb4 NULL,
    `ColorMap` varchar(500) CHARACTER SET utf8mb4 NOT NULL,
    `RoughnessMap` varchar(500) CHARACTER SET utf8mb4 NULL,
    `BumpMap` varchar(500) CHARACTER SET utf8mb4 NULL,
    `NormalMap` varchar(500) CHARACTER SET utf8mb4 NULL,
    `RepeatU` double NOT NULL,
    `RepeatV` double NOT NULL,
    `BaseColor` varchar(20) CHARACTER SET utf8mb4 NOT NULL,
    `Metalness` double NULL,
    `Roughness` double NULL,
    PRIMARY KEY (`Id`),
    INDEX `IX_Texture_ObjectType_ObjectId` (`ObjectType`, `ObjectId`)
) CHARACTER SET=utf8mb4;

-- Inserir texturas padrão
INSERT INTO `Texture` (`ObjectType`, `ObjectId`, `ColorMap`, `RoughnessMap`, `NormalMap`, `RepeatU`, `RepeatV`, `BaseColor`, `Metalness`, `Roughness`)
VALUES 
('dock', NULL, 'https://threejs.org/examples/textures/brick_diffuse.jpg', NULL, 'https://threejs.org/examples/textures/brick_normal.jpg', 2.0, 2.0, '#8B7355', 0.1, 0.8),
('container_yard', NULL, 'https://threejs.org/examples/textures/hardwood2_diffuse.jpg', NULL, NULL, 3.0, 3.0, '#95A5A6', 0.0, 0.9),
('warehouse', NULL, 'https://threejs.org/examples/textures/terrain/grasslight-big.jpg', NULL, NULL, 2.0, 2.0, '#BDC3C7', 0.0, 0.8),
('crane', NULL, 'https://threejs.org/examples/textures/metal_plate_diffuse.jpg', NULL, NULL, 1.0, 1.0, '#FFAA00', 0.4, 0.6),
('vessel', NULL, 'https://threejs.org/examples/textures/metal_plate_diffuse.jpg', NULL, NULL, 1.5, 1.5, '#34495E', 0.2, 0.7);
