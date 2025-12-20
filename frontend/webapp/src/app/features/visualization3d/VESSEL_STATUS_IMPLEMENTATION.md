# Vessel Operational Status Visualization - Implementation Documentation

## User Story 4.2.4
**As a Logistics Operator, I want to see the current operational status of vessels (e.g., waiting, loading, unloading) visually represented in the 3D environment, so that I can quickly assess the port's operational state.**

## Implementation Overview

This implementation provides real-time visual representation of vessel operational status in the 3D port visualization, fulfilling all acceptance criteria and sub-issues.

## Features Implemented

### 1. Visual Status Indicators (#542)
**Location:** `vessels.ts`, `models/vessel-status.enum.ts`

#### Status Types
- **WAITING** (Orange ⏳): Vessel is waiting for dock assignment or clearance
- **LOADING** (Green 📦): Cargo is being loaded onto the vessel
- **UNLOADING** (Blue 📤): Cargo is being unloaded from the vessel
- **DOCKED** (Yellow ⚓): Vessel is docked and idle
- **DEPARTING** (Red 🚢): Vessel is departing from the port
- **ARRIVING** (Cyan ⛴️): Vessel is approaching the port

#### Visual Implementation
- **3D Indicator**: Glowing sphere above each vessel
  - Color-coded based on operational status
  - Pulsing animation for visibility
  - Gentle rotation for dynamic effect
  - Emissive material for glow effect

#### Status Determination Logic
The system automatically determines vessel status based on:
- Current time vs. expected arrival/departure times
- Dock assignment status
- Time elapsed in dock (for loading/unloading phases)

### 2. Real-Time Status Updates (#543)
**Location:** `services/vessel-status.service.ts`

#### Polling Implementation
- **Polling Interval**: 5 seconds
- **Data Source**: Backend notification service
- **Update Mechanism**: RxJS Observable pattern

#### Status Service Features
- Automatic status calculation based on vessel schedule
- Status caching for performance
- Observable stream for reactive updates
- Error handling and recovery

#### Status Update Flow
```
Backend API → VesselStatusService (polling) → StatusMap → Vessels (visual update)
```

### 3. Interactive Tooltips (#544)
**Location:** `status-tooltip/status-tooltip.component.ts`

#### Tooltip Features
- **Hover-activated**: Shows on mouse hover over vessels
- **Information Displayed**:
  - Status icon and label
  - Status description
  - Vessel IMO number
  - Last update timestamp
- **Styling**: Color-coded header matching status color
- **Positioning**: Follows mouse cursor with offset

#### Status Legend
**Location:** `status-legend/status-legend.component.ts`

- **Fixed Position**: Bottom-right corner
- **Collapsible**: Can be minimized to save screen space
- **Complete Reference**: Shows all possible statuses with:
  - Color indicator
  - Icon
  - Label
  - Description

## File Structure

```
visualization3d/
├── models/
│   └── vessel-status.enum.ts          # Status definitions and configurations
├── services/
│   └── vessel-status.service.ts       # Status polling and management
├── status-tooltip/
│   └── status-tooltip.component.ts    # Hover tooltip component
├── status-legend/
│   └── status-legend.component.ts     # Status legend component
├── vessels.ts                          # Updated with status indicators
└── port-scene/
    ├── port-scene.ts                   # Integrated status system
    └── port-scene.html                 # Added tooltip and legend
```

## Integration Points

### 1. Vessels Class (`vessels.ts`)
**New Properties:**
- `vesselOperationalStatus`: Map of vessel IDs to current status
- `statusIndicators`: Map of vessel IDs to 3D indicator meshes

**New Methods:**
- `createStatusIndicator()`: Creates visual indicator for vessel
- `updateVesselStatus()`: Updates status and visual appearance
- `getVesselStatus()`: Retrieves current status
- `updateStatusIndicators()`: Animates status indicators

### 2. Port Scene Component (`port-scene.ts`)
**New Features:**
- Status polling subscription management
- Mouse move handler for tooltips
- Status service integration
- Tooltip state management

**Lifecycle:**
1. Component initialization
2. Load vessels from API
3. Start status polling
4. Continuous status updates
5. Cleanup on destroy

## Usage

### For Developers

#### Accessing Vessel Status
```typescript
// Get status for a specific vessel
const status = this.vessels.getVesselStatus(notificationId);

// Update status manually
this.vessels.updateVesselStatus(notificationId, VesselOperationalStatus.LOADING);
```

#### Customizing Status Colors
Edit `VESSEL_STATUS_CONFIGS` in `vessel-status.enum.ts`:
```typescript
[VesselOperationalStatus.LOADING]: {
  color: 0x00ff00, // Hex color
  icon: '📦',
  label: 'Loading',
  description: 'Cargo is being loaded onto the vessel'
}
```

### For Users

1. **View Status**: Hover over any vessel to see its current operational status
2. **Legend**: Check the bottom-right legend for status color meanings
3. **Real-Time**: Status updates automatically every 5 seconds
4. **Visual Feedback**: Glowing, pulsing indicators above vessels

## Technical Details

### Status Calculation Algorithm

```typescript
if (now < arrivalTime) {
  status = ARRIVING
} else if (now >= departureTime) {
  status = DEPARTING
} else if (hasDockAssignment) {
  progress = (now - arrivalTime) / (departureTime - arrivalTime)
  if (progress < 0.1) status = DOCKED
  else if (progress < 0.5) status = UNLOADING
  else if (progress < 0.9) status = LOADING
  else status = DOCKED
} else {
  status = WAITING
}
```

### Performance Considerations

- **Polling Interval**: 5 seconds balances real-time updates with server load
- **Status Caching**: Reduces redundant calculations
- **Indicator Animation**: Optimized with requestAnimationFrame
- **Tooltip**: Only renders when visible

### Browser Compatibility

- Modern browsers with WebGL support
- Three.js r150+
- Angular 17+

## Testing

### Manual Testing Checklist

- [ ] Vessels display status indicators on load
- [ ] Status colors match vessel operational state
- [ ] Indicators pulse and rotate smoothly
- [ ] Hovering over vessel shows tooltip
- [ ] Tooltip displays correct information
- [ ] Status updates every 5 seconds
- [ ] Legend shows all status types
- [ ] Legend can be collapsed/expanded
- [ ] Status changes reflect in real-time

### Test Scenarios

1. **Arriving Vessel**: Should show cyan indicator before arrival time
2. **Docked Vessel**: Should show yellow indicator immediately after docking
3. **Unloading**: Should show blue indicator in first half of stay
4. **Loading**: Should show green indicator in second half of stay
5. **Departing**: Should show red indicator at departure time
6. **Waiting**: Should show orange indicator for vessels without dock

## Future Enhancements

1. **WebSocket Support**: Replace polling with WebSocket for instant updates
2. **Status History**: Track and display status change timeline
3. **Custom Status Types**: Allow configuration of additional status types
4. **Status Filters**: Filter vessels by operational status
5. **Status Notifications**: Alert on specific status changes
6. **Performance Metrics**: Display loading/unloading efficiency

## Acceptance Criteria Verification

✅ **Status changes must be reflected visually**
- Implemented with color-coded glowing spheres
- Pulsing animation for visibility
- Automatic updates based on vessel schedule

✅ **A tooltip must clarify each visual indicator's meaning**
- Hover tooltip shows status details
- Status legend provides complete reference
- Icons and descriptions for each status

✅ **Data must be periodically refreshed from the back-end**
- Polling every 5 seconds
- RxJS Observable pattern
- Automatic status calculation from notification data

## Sub-Issues Completion

✅ **#542: Create visual indicators (colors, icons, or animations)**
- 6 distinct status types with unique colors
- Glowing sphere indicators with pulsing animation
- Icon-based status representation

✅ **#543: Implement polling or WebSocket connection**
- Polling service with 5-second interval
- Observable-based status updates
- Error handling and recovery

✅ **#544: Add Tooltips to explain status colors**
- Interactive hover tooltips
- Comprehensive status legend
- Color-coded information display

## Conclusion

This implementation provides a complete, production-ready solution for visualizing vessel operational status in the 3D port environment. All acceptance criteria and sub-issues have been addressed with a focus on usability, performance, and maintainability.
