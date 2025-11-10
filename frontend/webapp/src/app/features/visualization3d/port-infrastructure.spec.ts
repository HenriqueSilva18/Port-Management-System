import { PortInfrastructure, DockData, ContainerYardData, WarehouseData } from './port-infrastructure';
import { DockLayoutDto, StorageAreaLayoutDto, WarehouseLayoutDto } from './models/port-layout.interface';
import * as THREE from 'three';

describe('PortInfrastructure', () => {
  let portInfrastructure: PortInfrastructure;

  beforeEach(() => {
    portInfrastructure = new PortInfrastructure();
  });

  afterEach(() => {
    portInfrastructure.dispose();
  });

  describe('createDock', () => {
    it('should create a dock with platform geometry', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-1',
        name: 'Test Dock 1'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-1',
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        berthPosition: { x: 0, y: 0, z: 10 }
      };

      // Act
      const dockGroup = portInfrastructure.createDock(dockData, layoutData);

      // Assert
      expect(dockGroup).toBeDefined();
      expect(dockGroup.name).toBe('Dock_dock-1');
      expect(dockGroup.children.length).toBeGreaterThan(0);
      
      // Check that platform exists
      const platform = dockGroup.children.find(child => child.name === 'DockPlatform');
      expect(platform).toBeDefined();
      expect(platform).toBeInstanceOf(THREE.Mesh);
    });

    it('should create dock with support pillars', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-2',
        name: 'Test Dock 2'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-2',
        position: { x: 50, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        berthPosition: { x: 50, y: 0, z: 10 }
      };

      // Act
      const dockGroup = portInfrastructure.createDock(dockData, layoutData);

      // Assert
      const pillars = dockGroup.children.filter(child => child.name.startsWith('Pillar_'));
      expect(pillars.length).toBeGreaterThan(0);
      
      // Verify pillars are meshes with cylinder geometry
      pillars.forEach(pillar => {
        expect(pillar).toBeInstanceOf(THREE.Mesh);
        const mesh = pillar as THREE.Mesh;
        expect(mesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
      });
    });

    it('should create dock with edge railings', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-3',
        name: 'Test Dock 3'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-3',
        position: { x: 100, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        berthPosition: { x: 100, y: 0, z: 10 }
      };

      // Act
      const dockGroup = portInfrastructure.createDock(dockData, layoutData);

      // Assert
      const frontRailing = dockGroup.children.find(child => child.name === 'FrontRailing');
      const backRailing = dockGroup.children.find(child => child.name === 'BackRailing');
      const leftRailing = dockGroup.children.find(child => child.name === 'LeftRailing');
      const rightRailing = dockGroup.children.find(child => child.name === 'RightRailing');

      expect(frontRailing).toBeDefined();
      expect(backRailing).toBeDefined();
      expect(leftRailing).toBeDefined();
      expect(rightRailing).toBeDefined();
    });

    it('should apply position from layout data', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-4',
        name: 'Test Dock 4'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-4',
        position: { x: 25, y: 5, z: -30 },
        rotation: { x: 0, y: Math.PI / 4, z: 0 },
        scale: { x: 1.5, y: 1, z: 1 },
        berthPosition: { x: 25, y: 0, z: -20 }
      };

      // Act
      const dockGroup = portInfrastructure.createDock(dockData, layoutData);

      // Assert
      expect(dockGroup.position.x).toBe(25);
      expect(dockGroup.position.y).toBe(5);
      expect(dockGroup.position.z).toBe(-30);
      expect(dockGroup.rotation.y).toBe(Math.PI / 4);
    });

    it('should store dock in the docks map', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-5',
        name: 'Test Dock 5'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-5',
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        berthPosition: { x: 0, y: 0, z: 10 }
      };

      // Act
      portInfrastructure.createDock(dockData, layoutData);

      // Assert
      const storedDock = portInfrastructure.getDock('dock-5');
      expect(storedDock).toBeDefined();
      expect(storedDock?.name).toBe('Dock_dock-5');
    });

    it('should add dock to main infrastructure group', () => {
      // Arrange
      const dockData: DockData = {
        id: 'dock-6',
        name: 'Test Dock 6'
      };

      const layoutData: DockLayoutDto = {
        id: 'dock-6',
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        berthPosition: { x: 0, y: 0, z: 10 }
      };

      const initialChildCount = portInfrastructure.object.children.length;

      // Act
      portInfrastructure.createDock(dockData, layoutData);

      // Assert
      expect(portInfrastructure.object.children.length).toBe(initialChildCount + 1);
    });
  });

  describe('createContainerYard', () => {
    it('should create a container yard with surface geometry', () => {
      // Arrange
      const yardData: ContainerYardData = {
        id: 'yard-1',
        name: 'Test Yard 1',
        capacity: 100
      };

      const layoutData: StorageAreaLayoutDto = {
        id: 'yard-1',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 50, height: 0.2, depth: 50 },
        type: 'container_yard'
      };

      // Act
      const yardGroup = portInfrastructure.createContainerYard(yardData, layoutData);

      // Assert
      expect(yardGroup).toBeDefined();
      expect(yardGroup.name).toBe('ContainerYard_yard-1');
      expect(yardGroup.children.length).toBeGreaterThan(0);
      
      // Check that surface exists
      const surface = yardGroup.children.find(child => child.name === 'YardSurface');
      expect(surface).toBeDefined();
      expect(surface).toBeInstanceOf(THREE.Mesh);
    });

    it('should create container yard with grid lines', () => {
      // Arrange
      const yardData: ContainerYardData = {
        id: 'yard-2',
        name: 'Test Yard 2',
        capacity: 200
      };

      const layoutData: StorageAreaLayoutDto = {
        id: 'yard-2',
        position: { x: 100, y: 0, z: 0 },
        dimensions: { width: 60, height: 0.2, depth: 60 },
        type: 'container_yard'
      };

      // Act
      const yardGroup = portInfrastructure.createContainerYard(yardData, layoutData);

      // Assert
      const gridLines = yardGroup.children.filter(child => 
        child.name.startsWith('GridLineX_') || child.name.startsWith('GridLineZ_')
      );
      expect(gridLines.length).toBeGreaterThan(0);
      
      // Verify grid lines are Line objects
      gridLines.forEach(line => {
        expect(line).toBeInstanceOf(THREE.Line);
      });
    });

    it('should apply position from layout data', () => {
      // Arrange
      const yardData: ContainerYardData = {
        id: 'yard-4',
        name: 'Test Yard 4',
        capacity: 120
      };

      const layoutData: StorageAreaLayoutDto = {
        id: 'yard-4',
        position: { x: 50, y: 2, z: -40 },
        dimensions: { width: 45, height: 0.2, depth: 45 },
        type: 'container_yard'
      };

      // Act
      const yardGroup = portInfrastructure.createContainerYard(yardData, layoutData);

      // Assert
      expect(yardGroup.position.x).toBe(50);
      expect(yardGroup.position.y).toBe(2);
      expect(yardGroup.position.z).toBe(-40);
    });

    it('should store yard in the containerYards map', () => {
      // Arrange
      const yardData: ContainerYardData = {
        id: 'yard-5',
        name: 'Test Yard 5',
        capacity: 180
      };

      const layoutData: StorageAreaLayoutDto = {
        id: 'yard-5',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 50, height: 0.2, depth: 50 },
        type: 'container_yard'
      };

      // Act
      portInfrastructure.createContainerYard(yardData, layoutData);

      // Assert
      const storedYard = portInfrastructure.getContainerYard('yard-5');
      expect(storedYard).toBeDefined();
      expect(storedYard?.name).toBe('ContainerYard_yard-5');
    });

    it('should add yard to main infrastructure group', () => {
      // Arrange
      const yardData: ContainerYardData = {
        id: 'yard-6',
        name: 'Test Yard 6',
        capacity: 160
      };

      const layoutData: StorageAreaLayoutDto = {
        id: 'yard-6',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 50, height: 0.2, depth: 50 },
        type: 'container_yard'
      };

      const initialChildCount = portInfrastructure.object.children.length;

      // Act
      portInfrastructure.createContainerYard(yardData, layoutData);

      // Assert
      expect(portInfrastructure.object.children.length).toBe(initialChildCount + 1);
    });
  });

  describe('createWarehouse', () => {
    it('should create a warehouse group', () => {
      // Arrange
      const warehouseData: WarehouseData = {
        id: 'wh-1',
        name: 'Test Warehouse 1',
        capacity: 5000
      };

      const layoutData: WarehouseLayoutDto = {
        id: 'wh-1',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 30, height: 15, depth: 40 }
      };

      // Act
      const warehouseGroup = portInfrastructure.createWarehouse(warehouseData, layoutData);

      // Assert
      expect(warehouseGroup).toBeDefined();
      expect(warehouseGroup.name).toBe('Warehouse_wh-1');
      // Note: Model loads asynchronously, so children may not be present immediately
    });

    it('should apply position from layout data', () => {
      // Arrange
      const warehouseData: WarehouseData = {
        id: 'wh-2',
        name: 'Test Warehouse 2',
        capacity: 7000
      };

      const layoutData: WarehouseLayoutDto = {
        id: 'wh-2',
        position: { x: 75, y: 3, z: -60 },
        dimensions: { width: 32, height: 16, depth: 42 }
      };

      // Act
      const warehouseGroup = portInfrastructure.createWarehouse(warehouseData, layoutData);

      // Assert
      expect(warehouseGroup.position.x).toBe(75);
      expect(warehouseGroup.position.y).toBe(3);
      expect(warehouseGroup.position.z).toBe(-60);
    });

    it('should store warehouse in the warehouses map', () => {
      // Arrange
      const warehouseData: WarehouseData = {
        id: 'wh-3',
        name: 'Test Warehouse 3',
        capacity: 5500
      };

      const layoutData: WarehouseLayoutDto = {
        id: 'wh-3',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 30, height: 15, depth: 40 }
      };

      // Act
      portInfrastructure.createWarehouse(warehouseData, layoutData);

      // Assert
      const storedWarehouse = portInfrastructure.getWarehouse('wh-3');
      expect(storedWarehouse).toBeDefined();
      expect(storedWarehouse?.name).toBe('Warehouse_wh-3');
    });

    it('should add warehouse to main infrastructure group', () => {
      // Arrange
      const warehouseData: WarehouseData = {
        id: 'wh-4',
        name: 'Test Warehouse 4',
        capacity: 4500
      };

      const layoutData: WarehouseLayoutDto = {
        id: 'wh-4',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 30, height: 15, depth: 40 }
      };

      const initialChildCount = portInfrastructure.object.children.length;

      // Act
      portInfrastructure.createWarehouse(warehouseData, layoutData);

      // Assert
      expect(portInfrastructure.object.children.length).toBe(initialChildCount + 1);
    });
  });
});
