-- Script to create ComplementaryTaskCategories table for US 4.1.14
-- Run this script in your MySQL database

CREATE TABLE IF NOT EXISTS `ComplementaryTaskCategories` (
    `Code` VARCHAR(10) NOT NULL,
    `Name` VARCHAR(100) NOT NULL,
    `Description` VARCHAR(500) NULL,
    `DefaultDurationMinutes` INT NULL,
    PRIMARY KEY (`Code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert seed data
INSERT INTO `ComplementaryTaskCategories` (`Code`, `Name`, `Description`, `DefaultDurationMinutes`) VALUES
('CTC001', 'Onboard Security Check', 'Security inspection of vessel and cargo areas', 60),
('CTC002', 'Customs Inspection', 'Official customs verification and documentation check', 120),
('CTC003', 'Hull Repair', 'Maintenance and repair of vessel hull', 240),
('CTC004', 'Equipment Calibration', 'Calibration of navigation and safety equipment', 90),
('CTC005', 'Deck Cleaning', 'Cleaning and maintenance of deck areas', 45),
('CTC006', 'Waste Removal', 'Collection and disposal of vessel waste', 30)
ON DUPLICATE KEY UPDATE `Name` = VALUES(`Name`);
