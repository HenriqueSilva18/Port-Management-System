-- Create VisitExecutions table in Dev database
USE `Dev`;
CREATE TABLE IF NOT EXISTS `VisitExecutions` (
    `Id` varchar(10) NOT NULL,
    `NotificationId` varchar(10) NOT NULL,
    `VesselIMO` varchar(10) NOT NULL,
    `ActualArrivalTime` datetime(6) NOT NULL,
    `CreatorId` varchar(20) NOT NULL,
    `Status` longtext NOT NULL,
    `CreatedAt` datetime(6) NOT NULL,
    PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Also create in piraeusport database
USE `piraeusport`;
CREATE TABLE IF NOT EXISTS `VisitExecutions` (
    `Id` varchar(10) NOT NULL,
    `NotificationId` varchar(10) NOT NULL,
    `VesselIMO` varchar(10) NOT NULL,
    `ActualArrivalTime` datetime(6) NOT NULL,
    `CreatorId` varchar(20) NOT NULL,
    `Status` longtext NOT NULL,
    `CreatedAt` datetime(6) NOT NULL,
    PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
