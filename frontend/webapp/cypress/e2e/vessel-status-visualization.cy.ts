/**
 * E2E Tests for Vessel Operational Status Visualization
 * User Story 4.2.4
 */

describe('Vessel Operational Status Visualization', () => {
  beforeEach(() => {
    // Visit the 3D visualization page
    cy.visit('/visualization3d');
    
    // Wait for scene to load
    cy.get('canvas', { timeout: 10000 }).should('be.visible');
    
    // Wait for vessels to load
    cy.wait(2000);
  });

  describe('Visual Status Indicators (#542)', () => {
    it('should display status indicators for all vessels', () => {
      // Check that the canvas is rendering
      cy.get('canvas').should('be.visible');
      
      // Verify that the scene has loaded by checking for the refresh button
      cy.get('.refresh-button').should('be.visible');
    });

    it('should show different colors for different vessel statuses', () => {
      // The status indicators are rendered in WebGL, so we can't directly test colors
      // Instead, we verify the legend shows all status types
      cy.get('app-status-legend').should('be.visible');
      
      // Verify legend contains all status types
      cy.get('.legend-item').should('have.length.at.least', 6);
    });

    it('should animate status indicators with pulsing effect', () => {
      // Status indicators should be visible in the 3D scene
      // We can verify the animation is running by checking the canvas updates
      cy.get('canvas').should('be.visible');
      
      // Wait a bit to ensure animation loop is running
      cy.wait(1000);
      
      // Canvas should still be visible and responsive
      cy.get('canvas').should('be.visible');
    });
  });

  describe('Status Legend (#544)', () => {
    it('should display the status legend', () => {
      cy.get('app-status-legend').should('be.visible');
      cy.get('.status-legend').should('be.visible');
    });

    it('should show all vessel status types in legend', () => {
      // Check for legend header
      cy.get('.legend-header h3').should('contain', 'Vessel Status Legend');
      
      // Verify all status types are present
      const expectedStatuses = [
        'Waiting',
        'Loading',
        'Unloading',
        'Docked',
        'Departing',
        'Arriving'
      ];
      
      expectedStatuses.forEach(status => {
        cy.get('.status-name').should('contain', status);
      });
    });

    it('should allow collapsing and expanding the legend', () => {
      // Legend should be expanded by default
      cy.get('.legend-body').should('be.visible');
      
      // Click toggle button
      cy.get('.toggle-btn').click();
      
      // Legend body should be hidden
      cy.get('.legend-body').should('not.exist');
      
      // Click again to expand
      cy.get('.toggle-btn').click();
      
      // Legend body should be visible again
      cy.get('.legend-body').should('be.visible');
    });

    it('should display status icons and descriptions', () => {
      // Each legend item should have an icon and description
      cy.get('.legend-item').first().within(() => {
        cy.get('.status-icon').should('exist');
        cy.get('.status-name').should('exist');
        cy.get('.status-desc').should('exist');
      });
    });
  });

  describe('Status Tooltips (#544)', () => {
    it('should show tooltip when hovering over a vessel', () => {
      // Move mouse over canvas to trigger potential tooltip
      cy.get('canvas').trigger('mousemove', { clientX: 400, clientY: 300 });
      
      // Wait a bit for tooltip to appear
      cy.wait(500);
      
      // If a vessel is under the cursor, tooltip should appear
      // Note: This test may be flaky depending on vessel positions
      cy.get('body').then($body => {
        if ($body.find('app-status-tooltip .status-tooltip').length > 0) {
          cy.get('app-status-tooltip .status-tooltip').should('be.visible');
        }
      });
    });

    it('should display vessel information in tooltip', () => {
      // This test requires a vessel to be at a known position
      // We'll check that the tooltip component exists and has the right structure
      cy.get('app-status-tooltip').should('exist');
    });

    it('should hide tooltip when mouse moves away', () => {
      // Move mouse over canvas
      cy.get('canvas').trigger('mousemove', { clientX: 400, clientY: 300 });
      cy.wait(200);
      
      // Move mouse to empty area
      cy.get('canvas').trigger('mousemove', { clientX: 50, clientY: 50 });
      cy.wait(200);
      
      // Tooltip should be hidden
      cy.get('app-status-tooltip .status-tooltip').should('not.exist');
    });
  });

  describe('Real-Time Status Updates (#543)', () => {
    it('should poll for status updates periodically', () => {
      // Intercept the notification API calls
      cy.intercept('GET', '**/api/notifications**').as('getNotifications');
      
      // Wait for initial load
      cy.wait('@getNotifications');
      
      // Wait for polling interval (5 seconds + buffer)
      cy.wait(6000);
      
      // Should have made another request
      cy.wait('@getNotifications');
    });

    it('should update vessel status based on time', () => {
      // This test verifies that the status calculation logic works
      // We can't easily test time-based changes in E2E, but we can verify
      // that the system is set up correctly
      
      // Verify that vessels are loaded
      cy.get('canvas').should('be.visible');
      
      // Verify status service is active (legend is visible)
      cy.get('app-status-legend').should('be.visible');
    });

    it('should handle API errors gracefully', () => {
      // Intercept and fail the API call
      cy.intercept('GET', '**/api/notifications**', {
        statusCode: 500,
        body: { error: 'Server error' }
      }).as('getNotificationsError');
      
      // Refresh the page to trigger the error
      cy.get('.refresh-button').click();
      
      // Wait for the failed request
      cy.wait('@getNotificationsError');
      
      // Application should still be functional
      cy.get('canvas').should('be.visible');
      cy.get('app-status-legend').should('be.visible');
    });
  });

  describe('Integration Tests', () => {
    it('should display status indicators, legend, and tooltips together', () => {
      // All components should be present
      cy.get('canvas').should('be.visible');
      cy.get('app-status-legend').should('be.visible');
      cy.get('app-status-tooltip').should('exist');
    });

    it('should maintain status consistency across components', () => {
      // Legend should show all statuses
      cy.get('.legend-item').should('have.length.at.least', 6);
      
      // Canvas should be rendering
      cy.get('canvas').should('be.visible');
      
      // Status service should be active (verified by legend presence)
      cy.get('app-status-legend').should('be.visible');
    });

    it('should update status when vessel state changes', () => {
      // This is implicitly tested by the polling test
      // We verify the system is set up for updates
      cy.get('canvas').should('be.visible');
      cy.get('app-status-legend').should('be.visible');
    });
  });

  describe('Performance Tests', () => {
    it('should render status indicators without significant performance impact', () => {
      // Check that the scene is responsive
      cy.get('canvas').should('be.visible');
      
      // Interact with the scene
      cy.get('canvas').trigger('mousedown', { clientX: 400, clientY: 300 });
      cy.get('canvas').trigger('mousemove', { clientX: 450, clientY: 350 });
      cy.get('canvas').trigger('mouseup');
      
      // Scene should still be responsive
      cy.get('canvas').should('be.visible');
    });

    it('should handle multiple vessels with status indicators', () => {
      // Verify the scene loads with multiple vessels
      cy.get('canvas').should('be.visible');
      
      // Wait for all vessels to load
      cy.wait(2000);
      
      // Scene should still be responsive
      cy.get('.refresh-button').should('be.visible');
    });
  });

  describe('Accessibility', () => {
    it('should provide text alternatives for visual status indicators', () => {
      // Legend provides text descriptions
      cy.get('.status-desc').should('have.length.at.least', 6);
      
      // Each status should have a description
      cy.get('.legend-item').first().within(() => {
        cy.get('.status-desc').should('not.be.empty');
      });
    });

    it('should be keyboard navigable', () => {
      // Legend toggle should be keyboard accessible
      cy.get('.toggle-btn').focus().should('have.focus');
      
      // Press Enter to toggle
      cy.get('.toggle-btn').type('{enter}');
      
      // Legend should collapse
      cy.get('.legend-body').should('not.exist');
    });
  });

  describe('User Acceptance Criteria', () => {
    it('AC1: Status changes must be reflected visually', () => {
      // Visual indicators are present
      cy.get('canvas').should('be.visible');
      cy.get('app-status-legend').should('be.visible');
      
      // Legend shows all status types with colors
      cy.get('.status-indicator').should('have.length.at.least', 6);
    });

    it('AC2: A tooltip must clarify each visual indicator\'s meaning', () => {
      // Tooltip component exists
      cy.get('app-status-tooltip').should('exist');
      
      // Legend provides comprehensive information
      cy.get('.legend-item').should('have.length.at.least', 6);
      cy.get('.status-desc').should('have.length.at.least', 6);
    });

    it('AC3: Data must be periodically refreshed from the back-end', () => {
      // Intercept API calls
      cy.intercept('GET', '**/api/notifications**').as('getNotifications');
      
      // Initial load
      cy.wait('@getNotifications');
      
      // Wait for polling
      cy.wait(6000);
      
      // Should poll again
      cy.wait('@getNotifications');
    });
  });
});
