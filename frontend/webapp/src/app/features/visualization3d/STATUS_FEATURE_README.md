# Vessel Operational Status Visualization

## Quick Start

### Overview
Real-time visual representation of vessel operational status in the 3D port environment.

### Status Types
| Status | Color | Icon | Description |
|--------|-------|------|-------------|
| WAITING | 🟠 Orange | ⏳ | Waiting for dock assignment |
| LOADING | 🟢 Green | 📦 | Cargo being loaded |
| UNLOADING | 🔵 Blue | 📤 | Cargo being unloaded |
| DOCKED | 🟡 Yellow | ⚓ | Docked and idle |
| DEPARTING | 🔴 Red | 🚢 | Departing from port |
| ARRIVING | 🔵 Cyan | ⛴️ | Approaching port |

### Features
- ✅ **Visual Indicators**: Glowing, pulsing spheres above vessels
- ✅ **Real-Time Updates**: Automatic polling every 5 seconds
- ✅ **Interactive Tooltips**: Hover over vessels for details
- ✅ **Status Legend**: Complete reference in bottom-right corner

### Usage

#### For End Users
1. Open the 3D visualization
2. Observe colored indicators above vessels
3. Hover over vessels to see detailed status
4. Check the legend for status meanings

#### For Developers

**Import the service:**
```typescript
import { VesselStatusService } from './services/vessel-status.service';
```

**Get vessel status:**
```typescript
const status = this.vesselStatusService.getVesselStatus(notificationId);
```

**Update status manually:**
```typescript
this.vessels.updateVesselStatus(notificationId, VesselOperationalStatus.LOADING);
```

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Port Scene Component                  │
│  ┌────────────────────────────────────────────────────┐ │
│  │              Vessel Status Service                  │ │
│  │  • Polls backend every 5 seconds                   │ │
│  │  • Calculates operational status                   │ │
│  │  • Emits status updates via Observable             │ │
│  └────────────────────────────────────────────────────┘ │
│                           ↓                              │
│  ┌────────────────────────────────────────────────────┐ │
│  │                 Vessels Class                       │ │
│  │  • Updates 3D status indicators                    │ │
│  │  • Manages indicator animations                    │ │
│  │  • Stores current status per vessel                │ │
│  └────────────────────────────────────────────────────┘ │
│                           ↓                              │
│  ┌────────────────────────────────────────────────────┐ │
│  │              Visual Components                      │ │
│  │  • Status Tooltip (hover)                          │ │
│  │  • Status Legend (reference)                       │ │
│  │  • 3D Indicators (spheres)                         │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Files Created/Modified

**New Files:**
- `models/vessel-status.enum.ts` - Status definitions
- `services/vessel-status.service.ts` - Status polling service
- `status-tooltip/status-tooltip.component.ts` - Hover tooltip
- `status-legend/status-legend.component.ts` - Status legend
- `VESSEL_STATUS_IMPLEMENTATION.md` - Full documentation
- `STATUS_FEATURE_README.md` - This file

**Modified Files:**
- `vessels.ts` - Added status indicators
- `port-scene/port-scene.ts` - Integrated status system
- `port-scene/port-scene.html` - Added UI components
- `models/index.ts` - Export status enum
- `services/index.ts` - Export status service

### Configuration

**Polling Interval:**
```typescript
// In vessel-status.service.ts
private readonly POLL_INTERVAL = 5000; // 5 seconds
```

**Status Colors:**
```typescript
// In vessel-status.enum.ts
export const VESSEL_STATUS_CONFIGS = {
  [VesselOperationalStatus.LOADING]: {
    color: 0x00ff00, // Green
    icon: '📦',
    label: 'Loading',
    description: 'Cargo is being loaded onto the vessel'
  },
  // ... other statuses
};
```

### Testing

**Run E2E tests:**
```bash
npm run cypress:open
```

**Test file:**
```
cypress/e2e/vessel-status-visualization.cy.ts
```

### Troubleshooting

**Issue: Status not updating**
- Check browser console for errors
- Verify backend API is accessible
- Check polling subscription is active

**Issue: Indicators not visible**
- Zoom in closer to vessels
- Check WebGL is enabled in browser
- Verify vessels are loaded

**Issue: Tooltip not showing**
- Ensure mouse is over a vessel
- Check tooltip component is in DOM
- Verify status data is available

### Performance

- **Polling**: 5-second interval (configurable)
- **Indicators**: ~60 FPS animation
- **Memory**: Minimal overhead per vessel
- **Network**: One API call per 5 seconds

### Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Future Enhancements

- [ ] WebSocket support for instant updates
- [ ] Status change notifications
- [ ] Historical status tracking
- [ ] Custom status types
- [ ] Status-based filtering
- [ ] Performance analytics

### Support

For issues or questions:
1. Check `VESSEL_STATUS_IMPLEMENTATION.md` for detailed documentation
2. Review E2E tests for usage examples
3. Consult the team lead

---

**User Story:** 4.2.4  
**Implementation Date:** December 2025  
**Version:** 1.0.0
