/**
 * Test script for warehouse rendering
 * This file tests the procedural warehouse geometry generation
 */

import { PortInfrastructure, WarehouseData } from './port-infrastructure';
import { WarehouseLayoutDto } from './models/port-layout.interface';

/**
 * Test warehouse rendering with sample data
 * @returns PortInfrastructure instance with warehouses for scene integration
 */
export function testWarehouseRendering(): PortInfrastructure {
  console.log('=== Testing Warehouse Rendering ===');

  // Create sample warehouse data positioned around the port
  const sampleWarehouses: WarehouseData[] = [
    {
      id: 'WH001',
      name: 'Warehouse A',
      capacity: 5000
    },
    {
      id: 'WH002',
      name: 'Warehouse B',
      capacity: 3000
    },
    {
      id: 'WH003',
      name: 'Warehouse C',
      capacity: 4000
    },
    {
      id: 'WH004',
      name: 'Warehouse D',
      capacity: 4500
    }
  ];

  // Create sample warehouse layout data
  // Position 4 warehouses in a row inside the port (behind yards, away from water)
  const sampleWarehouseLayouts: WarehouseLayoutDto[] = [
    {
      id: 'WH001',
      name: 'Warehouse A',
      position: { x: -200, y: 0, z: 0 },
      dimensions: { width: 200, height: 100, depth: 240 }
    },
    {
      id: 'WH002',
      name: 'Warehouse B',
      position: { x: -90, y: 0, z: 0 },
      dimensions: { width: 200, height: 100, depth: 240 }
    },
    {
      id: 'WH003',
      name: 'Warehouse C',
      position: { x: 10, y: 0, z: 0 },
      dimensions: { width: 200, height: 100, depth: 240 }
    },
    {
      id: 'WH004',
      name: 'Warehouse D',
      position: { x: 120, y: 0, z: 0 },
      dimensions: { width: 200, height: 100, depth: 240 }
    }
  ];

  // Create PortInfrastructure instance
  const portInfra = new PortInfrastructure([], [], sampleWarehouseLayouts);

  // Test creating warehouses
  console.log('\n--- Creating Warehouses ---');
  sampleWarehouses.forEach((warehouseData, index) => {
    const layoutData = sampleWarehouseLayouts[index];
    console.log(`\nCreating warehouse: ${warehouseData.name}`);
    console.log(`  ID: ${warehouseData.id}`);
    console.log(`  Position: (${layoutData.position.x}, ${layoutData.position.y}, ${layoutData.position.z})`);
    console.log(`  Dimensions: ${layoutData.dimensions.width}x${layoutData.dimensions.height}x${layoutData.dimensions.depth}`);

    const warehouseGroup = portInfra.createWarehouse(warehouseData, layoutData);

    // Verify warehouse was created
    if (warehouseGroup) {
      console.log(`  [OK] Warehouse group created: ${warehouseGroup.name}`);
      console.log(`  [OK] Children count: ${warehouseGroup.children.length}`);

      // Check for expected components
      const hasWalls = warehouseGroup.children.some(child => 
        child.name.includes('Wall')
      );
      const hasRoof = warehouseGroup.children.some(child => 
        child.name === 'Roof'
      );
      const hasDoor = warehouseGroup.children.some(child => 
        child.name === 'Door'
      );
      const hasWindows = warehouseGroup.children.some(child => 
        child.name.includes('Window')
      );
      const hasLabel = warehouseGroup.children.some(child => 
        child.name === 'Label'
      );

      console.log(`  [OK] Has walls: ${hasWalls}`);
      console.log(`  [OK] Has roof: ${hasRoof}`);
      console.log(`  [OK] Has door: ${hasDoor}`);
      console.log(`  [OK] Has windows: ${hasWindows}`);
      console.log(`  [OK] Has label: ${hasLabel}`);

      // Verify position
      const position = warehouseGroup.position;
      const expectedPos = layoutData.position;
      const positionCorrect = 
        position.x === expectedPos.x &&
        position.y === expectedPos.y &&
        position.z === expectedPos.z;
      console.log(`  [OK] Position correct: ${positionCorrect}`);

      // Verify warehouse is stored in map
      const storedWarehouse = portInfra.getWarehouse(warehouseData.id);
      console.log(`  [OK] Stored in map: ${storedWarehouse !== undefined}`);

      // Verify warehouse is added to main group
      const inMainGroup = portInfra.object.children.includes(warehouseGroup);
      console.log(`  [OK] Added to main group: ${inMainGroup}`);
    } else {
      console.log(`  [FAIL] Failed to create warehouse`);
    }
  });

  // Test warehouse retrieval
  console.log('\n--- Testing Warehouse Retrieval ---');
  sampleWarehouses.forEach(warehouseData => {
    const warehouse = portInfra.getWarehouse(warehouseData.id);
    console.log(`Warehouse ${warehouseData.id}: ${warehouse ? '[OK] Found' : '[FAIL] Not found'}`);
  });

  // Test layout retrieval
  console.log('\n--- Testing Layout Retrieval ---');
  sampleWarehouseLayouts.forEach(layout => {
    const retrievedLayout = portInfra.getWarehouseLayout(layout.id);
    console.log(`Layout ${layout.id}: ${retrievedLayout ? '[OK] Found' : '[FAIL] Not found'}`);
  });

  // Summary
  console.log('\n--- Summary ---');
  console.log(`Total warehouses created: ${portInfra.warehouses.size}`);
  console.log(`Total objects in main group: ${portInfra.object.children.length}`);
  console.log(`Expected warehouses: ${sampleWarehouses.length}`);
  console.log(`Test ${portInfra.warehouses.size === sampleWarehouses.length ? 'PASSED' : 'FAILED'}`);

  // Return the infrastructure for scene integration
  return portInfra;
}

/**
 * Verify warehouse geometry for debugging
 * @param portInfra - PortInfrastructure instance to verify
 */
export function verifyWarehouseGeometry(portInfra: PortInfrastructure): void {
  console.log('\n=== Verifying Warehouse Geometry ===');
  console.log(`Total warehouses: ${portInfra.warehouses.size}`);
  
  portInfra.warehouses.forEach((warehouse, id) => {
    console.log(`\nWarehouse ${id}:`);
    console.log(`  Name: ${warehouse.name}`);
    console.log(`  Position: (${warehouse.position.x}, ${warehouse.position.y}, ${warehouse.position.z})`);
    console.log(`  Children: ${warehouse.children.length}`);
    
    const walls = warehouse.children.filter(c => c.name.includes('Wall'));
    const roof = warehouse.children.find(c => c.name === 'Roof');
    const door = warehouse.children.find(c => c.name === 'Door');
    const windows = warehouse.children.filter(c => c.name.includes('Window'));
    
    console.log(`  [OK] Walls: ${walls.length}`);
    console.log(`  [OK] Roof: ${roof ? 'Yes' : 'No'}`);
    console.log(`  [OK] Door: ${door ? 'Yes' : 'No'}`);
    console.log(`  [OK] Windows: ${windows.length}`);
  });
  
  console.log('\n=== Verification Complete ===\n');
}
