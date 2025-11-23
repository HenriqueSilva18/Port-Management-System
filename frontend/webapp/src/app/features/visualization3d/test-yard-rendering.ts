import { PortInfrastructure, ContainerYardData } from './port-infrastructure';
import { StorageAreaLayoutDto } from './models/port-layout.interface';

/**
 * Test function to verify container yard rendering with sample data
 * This function creates a container yard and verifies its geometry
 * Requirements: 2.3 - Render 3D models representing container yards in their specified positions
 */
export function testContainerYardRendering(): PortInfrastructure {
  console.log('=== Testing Container Yard Rendering ===');

  // Create PortInfrastructure instance
  const portInfrastructure = new PortInfrastructure();

  // Port ground is 500x500, so keep yards within bounds
  // Position at y=1 to be above the port ground surface
  // Create 5 yards: 3 in center, 2 on the sides
  const yardWidth = 50;
  const yardDepth = 60;
  const spacing = 10; // Space between yards

  // Reordered yards: F→A, D→B, A→C, B→D, C→E, E→F, G stays as G
  // Yard 1 - Was F (Extra Far Left)
  const yard1Data: ContainerYardData = {
    id: 'yard-test-1',
    name: 'Yard A',
    capacity: 200
  };

  const yard1Layout: StorageAreaLayoutDto = {
    id: 'yard-test-1',
    name: 'Yard A',
    position: { x: -165, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard1 = portInfrastructure.createContainerYard(yard1Data, yard1Layout);
  console.log('Yard 1 created:', yard1.name, 'at position:', yard1.position);

  // Yard 2 - Was D (Far Left)
  const yard2Data: ContainerYardData = {
    id: 'yard-test-2',
    name: 'Yard B',
    capacity: 200
  };

  const yard2Layout: StorageAreaLayoutDto = {
    id: 'yard-test-2',
    name: 'Yard B',
    position: { x: -110, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard2 = portInfrastructure.createContainerYard(yard2Data, yard2Layout);
  console.log('Yard 2 created:', yard2.name, 'at position:', yard2.position);

  // Yard 3 - Was A (Center Left)
  const yard3Data: ContainerYardData = {
    id: 'yard-test-3',
    name: 'Yard C',
    capacity: 200
  };

  const yard3Layout: StorageAreaLayoutDto = {
    id: 'yard-test-3',
    name: 'Yard C',
    position: { x: -55, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard3 = portInfrastructure.createContainerYard(yard3Data, yard3Layout);
  console.log('Yard 3 created:', yard3.name, 'at position:', yard3.position);

  // Yard 4 - Was B (Center Middle)
  const yard4Data: ContainerYardData = {
    id: 'yard-test-4',
    name: 'Yard D',
    capacity: 200
  };

  const yard4Layout: StorageAreaLayoutDto = {
    id: 'yard-test-4',
    name: 'Yard D',
    position: { x: 0, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard4 = portInfrastructure.createContainerYard(yard4Data, yard4Layout);
  console.log('Yard 4 created:', yard4.name, 'at position:', yard4.position);

  // Yard 5 - Was C (Center Right)
  const yard5Data: ContainerYardData = {
    id: 'yard-test-5',
    name: 'Yard E',
    capacity: 200
  };

  const yard5Layout: StorageAreaLayoutDto = {
    id: 'yard-test-5',
    name: 'Yard E',
    position: { x: 55, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard5 = portInfrastructure.createContainerYard(yard5Data, yard5Layout);
  console.log('Yard 5 created:', yard5.name, 'at position:', yard5.position);

  // Yard 6 - Was E (Far Right)
  const yard6Data: ContainerYardData = {
    id: 'yard-test-6',
    name: 'Yard F',
    capacity: 200
  };

  const yard6Layout: StorageAreaLayoutDto = {
    id: 'yard-test-6',
    name: 'Yard F',
    position: { x: 110, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard6 = portInfrastructure.createContainerYard(yard6Data, yard6Layout);
  console.log('Yard 6 created:', yard6.name, 'at position:', yard6.position);

  // Yard 7 - Was G (Extra Far Right) - stays as G
  const yard7Data: ContainerYardData = {
    id: 'yard-test-7',
    name: 'Yard G',
    capacity: 200
  };

  const yard7Layout: StorageAreaLayoutDto = {
    id: 'yard-test-7',
    name: 'Yard G',
    position: { x: 165, y: 1, z: 80 },
    dimensions: { width: yardWidth, height: 0.2, depth: yardDepth },
    type: 'container_yard'
  };

  const yard7 = portInfrastructure.createContainerYard(yard7Data, yard7Layout);
  console.log('Yard 7 created:', yard7.name, 'at position:', yard7.position);

  console.log('Total yards created:', portInfrastructure.containerYards.size);

  return portInfrastructure;
}

/**
 * Verify container yard geometry components
 */
export function verifyContainerYardGeometry(portInfrastructure: PortInfrastructure): void {
  console.log('=== Verifying Container Yard Geometry ===');

  const yardIds = ['yard-test-1', 'yard-test-2', 'yard-test-3', 'yard-test-4', 'yard-test-5', 'yard-test-6', 'yard-test-7'];
  
  yardIds.forEach((yardId, index) => {
    console.log(`\nChecking Yard ${index + 1} (${yardId})...`);
    
    const yard = portInfrastructure.getContainerYard(yardId);
    
    if (!yard) {
      console.error(`  [ERROR] Yard ${yardId} not found in map!`);
      return;
    }

    // Check for yard surface
    const surface = yard.children.find(child => child.name === 'YardSurface');
    console.log('  [OK] Yard surface found:', surface ? 'YES' : 'NO');

    // Check for grid lines
    const gridLinesX = yard.children.filter(child => child.name.startsWith('GridLineX_'));
    const gridLinesZ = yard.children.filter(child => child.name.startsWith('GridLineZ_'));
    console.log('  [OK] Grid lines (X-axis):', gridLinesX.length);
    console.log('  [OK] Grid lines (Z-axis):', gridLinesZ.length);

    // Check for label
    const label = yard.children.find(child => child.name === 'Label');
    console.log('  [OK] Label found:', label ? 'YES' : 'NO');
  });

  console.log('\n=== Container Yard Verification Complete ===');
  console.log(`Total yards verified: ${yardIds.length}`);
}
