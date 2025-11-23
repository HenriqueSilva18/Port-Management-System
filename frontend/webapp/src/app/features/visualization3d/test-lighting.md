# Lighting Test Instructions

## How to Test Lighting in Browser

1. **Start the application**:
   ```bash
   cd frontend/webapp
   npm start
   ```

2. **Navigate to the 3D visualization** at `/visualization`

3. **Open Browser Console** (F12 or Ctrl+Shift+I)

4. **Access the component**:
   
   Option A - Using Angular DevTools (recommended):
   - Install Angular DevTools extension
   - Open DevTools
   - Select the `PortSceneComponent` in the component tree
   - In console, type: `$ng0` (or the variable shown in DevTools)

   Option B - Using global reference (if available):
   ```javascript
   // Get all Angular components
   const components = getAllAngularRootElements()[0];
   ```

5. **Run the automated tests**:
   ```javascript
   // Run comprehensive lighting tests
   $ng0.runLightingTests();
   
   // Or verify lighting setup with recommendations
   $ng0.verifyLightingSetup();
   ```

6. **Adjust lighting if needed**:
   ```javascript
   // Test different ambient light values
   $ng0.adjustAmbientLight(1.0);  // Darker
   $ng0.adjustAmbientLight(1.5);  // Default
   $ng0.adjustAmbientLight(2.0);  // Brighter
   
   // Test different directional light values
   $ng0.adjustDirectionalLight(0.7);  // Softer shadows
   $ng0.adjustDirectionalLight(1.0);  // Default
   $ng0.adjustDirectionalLight(1.5);  // Stronger shadows
   
   // Test different shadow bounds
   $ng0.adjustShadowBounds(300);  // Smaller area, better quality
   $ng0.adjustShadowBounds(350);  // Default
   $ng0.adjustShadowBounds(400);  // Larger area
   ```

## Manual Testing Checklist

### Visual Tests

1. **Zoom Levels**:
   - [ ] Zoom in close (mouse wheel forward) - objects clearly visible
   - [ ] Medium zoom - good overview with depth
   - [ ] Zoom out far (mouse wheel backward) - entire port visible

2. **Camera Angles**:
   - [ ] Top-down view - all objects visible
   - [ ] 45° angle - good depth perception
   - [ ] Low angle - dramatic shadows
   - [ ] Rotate 360° - consistent lighting

3. **Object Visibility**:
   - [ ] Docks clearly visible
   - [ ] Container yards clearly visible
   - [ ] Warehouses clearly visible
   - [ ] Vessels clearly visible (if present)
   - [ ] Cranes clearly visible (if present)

4. **Shadow Quality**:
   - [ ] Shadows visible on ground
   - [ ] Shadows not clipped at edges
   - [ ] No excessive shadow artifacts
   - [ ] Shadow edges reasonably soft

5. **Performance**:
   - [ ] FPS counter shows ≥60 FPS (idle)
   - [ ] FPS stays ≥30 during interaction
   - [ ] No stuttering or lag

## Expected Console Output

When running `runLightingTests()`, you should see:

```
=== AUTOMATED LIGHTING TESTS ===

Test 1: Current Lighting Configuration
  Ambient: 1.5 (Expected: 1.5) - ✓ PASS
  Directional: 1.0 (Expected: 1.0) - ✓ PASS

Test 2: Shadow Configuration
  Shadow Map Size: 2048x2048 - ✓ PASS
  Shadow Bounds: 700x700 - ✓ PASS
  Cast Shadow: ✓ ENABLED

Test 3: Object Visibility
  Visible meshes: [number]
  Shadow casters: [number]
  Shadow receivers: [number]
  ✓ Objects present in scene

Test 4: Camera and Lighting Relationship
  Camera position: (x, y, z)
  Light position: (50.0, 100.0, 50.0)
  ✓ Light positioned above scene

Test 5: Performance Check
  Render calls: [number]
  Triangles: [number]
  ✓ Good performance

=== TESTS COMPLETE ===

Recommendations:
1. Ambient light (1.5) provides adequate base visibility (Req 5.1, 5.3)
2. Directional light (1.0) enhances depth perception (Req 5.2, 5.4)
3. Shadow quality is optimized for performance (Req 5.5)
4. Lighting works consistently across viewing angles (Req 5.6)
```

## Troubleshooting

### Objects Too Dark
```javascript
$ng0.adjustAmbientLight(2.0);
```

### Scene Too Bright / Washed Out
```javascript
$ng0.adjustAmbientLight(1.0);
$ng0.adjustDirectionalLight(0.8);
```

### Shadows Too Harsh
```javascript
$ng0.adjustDirectionalLight(0.7);
```

### Shadows Clipped at Edges
```javascript
$ng0.adjustShadowBounds(400);
```

### Performance Issues
- Check FPS counter in top-left
- If FPS < 30, shadows may need optimization
- Consider reducing shadow map size (requires code change)

## Verification Complete

Once all tests pass and manual verification confirms:
- ✓ All objects visible at all zoom levels
- ✓ Good depth perception with shadows
- ✓ No performance issues
- ✓ Consistent lighting across viewing angles

The lighting setup is verified and meets all requirements (5.1-5.6).
