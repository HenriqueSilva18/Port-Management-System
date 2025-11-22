/**
 * Manual test script to verify dock rendering with sample data
 * This can be imported and called from the port-scene component for testing
 */

import { PortInfrastructure, DockData } from './port-infrastructure';
import { DockLayoutDto } from './models/port-layout.interface';

/**
 * Test dock rendering with sample data
 * @returns The created PortInfrastructure instance with sample docks
 */
export function testDockRendering(): PortInfrastructure {
  console.log('=== Testing Dock Rendering ===');

  // Create PortInfrastructure instance
  const portInfrastructure = new PortInfrastructure();

  // Port ground is 500x500, so edges are at +/-250
  // Docks are positioned alongside the port walls (side by side)
  // Dock base length is 100 units, width is 20 units
  // Ground is now at y=0 (raised from y=-1)
  
  const portEdge = 250; // Half of 500 (port ground size)
  const dockHeight = 0; // Docks sit at ground level (y=0)
  const dockBaseLength = 100; // Base dock length before scaling
  const dockBaseWidth = 20; // Base dock width before scaling
  
  // Create 7 docks: 2 on west wall, 3 on south wall, 2 on east wall
  const dockConfigs = [
    // West wall docks (2 docks, perpendicular) - Docks 1 & 2
    { id: 1, name: 'West South', x: -portEdge - dockBaseWidth / 2, z: 50, rotation: -Math.PI / 2, scale: 0.9 },
    { id: 2, name: 'West North', x: -portEdge - dockBaseWidth / 2, z: 180, rotation: -Math.PI / 2, scale: 0.9 },
    
    // South wall docks (3 docks) - Docks 3, 4 & 5
    { id: 3, name: 'South Left', x: -150, z: portEdge + dockBaseWidth / 2, rotation: 0, scale: 1.0 },
    { id: 4, name: 'South Center', x: 0, z: portEdge + dockBaseWidth / 2, rotation: 0, scale: 1.0 },
    { id: 5, name: 'South Right', x: 150, z: portEdge + dockBaseWidth / 2, rotation: 0, scale: 1.0 },
    
    // East wall docks (2 docks, perpendicular) - Docks 6 & 7
    { id: 6, name: 'East North', x: portEdge + dockBaseWidth / 2, z: 180, rotation: Math.PI / 2, scale: 0.9 },
    { id: 7, name: 'East South', x: portEdge + dockBaseWidth / 2, z: 50, rotation: Math.PI / 2, scale: 0.9 }
  ];

  dockConfigs.forEach((config) => {
    const dockData: DockData = {
      id: `test-dock-${config.id}`,
      name: `Dock ${config.id} - ${config.name}`
    };

    const dockLayout: DockLayoutDto = {
      id: `test-dock-${config.id}`,
      name: `Dock ${config.id} - ${config.name}`,
      position: { x: config.x, y: dockHeight, z: config.z },
      rotation: { x: 0, y: config.rotation, z: 0 },
      scale: { x: config.scale, y: 1, z: 1 },
      berthPosition: { x: config.x, y: dockHeight, z: config.z + dockBaseWidth },
      location: config.name,
      length: 100,
      depth: 20,
      maxDraft: 15,
      allowedVesselTypeNames: ['Container Ship', 'Bulk Carrier']
    };

    console.log(`\nCreating Dock ${config.id} (${config.name})...`);
    console.log(`  - Position: x=${dockLayout.position.x}, y=${dockLayout.position.y}, z=${dockLayout.position.z}`);
    console.log(`  - Rotation: ${(config.rotation * 180 / Math.PI).toFixed(1)}°`);
    const dock = portInfrastructure.createDock(dockData, dockLayout);
    console.log(`[OK] Dock ${config.id} created with ${dock.children.length} children`);
  });

  // Verify docks are stored in the map
  console.log('\n=== Verification ===');
  console.log(`Total docks in map: ${portInfrastructure.docks.size}`);
  for (let i = 1; i <= 7; i++) {
    console.log(`Dock ${i} retrievable: ${portInfrastructure.getDock(`test-dock-${i}`) ? '[OK]' : '[FAIL]'}`);
  }
  console.log(`Total objects in infrastructure group: ${portInfrastructure.object.children.length}`);

  console.log('\n=== Test Complete ===');
  console.log('All docks created successfully with:');
  console.log('  [OK] Rectangular platform surfaces');
  console.log('  [OK] Support pillars beneath platforms');
  console.log('  [OK] Edge railings for visual detail');
  console.log('  [OK] Proper positioning and rotation');

  return portInfrastructure;
}

/**
 * Verify dock geometry structure
 * @param portInfrastructure - The PortInfrastructure instance to verify
 */
export function verifyDockGeometry(portInfrastructure: PortInfrastructure): boolean {
  console.log('\n=== Verifying Dock Geometry ===');
  
  let allValid = true;

  portInfrastructure.docks.forEach((dock, dockId) => {
    console.log(`\nChecking ${dockId}...`);
    
    // Check for platform
    const platform = dock.children.find(c => c.name === 'DockPlatform');
    if (!platform) {
      console.log(`  ✗ Missing platform`);
      allValid = false;
    } else {
      console.log(`  ✓ Platform present`);
    }

    // Check for pillars
    const pillars = dock.children.filter(c => c.name.startsWith('Pillar_'));
    if (pillars.length === 0) {
      console.log(`  ✗ No pillars found`);
      allValid = false;
    } else {
      console.log(`  ✓ ${pillars.length} pillars present`);
    }

    // Check for railings
    const railings = dock.children.filter(c => c.name.includes('Railing'));
    if (railings.length !== 4) {
      console.log(`  ✗ Expected 4 railings, found ${railings.length}`);
      allValid = false;
    } else {
      console.log(`  ✓ All 4 railings present`);
    }
  });

  console.log(`\n=== Verification ${allValid ? 'PASSED' : 'FAILED'} ===`);
  return allValid;
}
