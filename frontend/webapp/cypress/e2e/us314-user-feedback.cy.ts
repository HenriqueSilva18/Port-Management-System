/**
 * US3.1.4 - User Feedback and Error Handling
 * E2E tests for user feedback patterns across the application
 */

describe('US3.1.4 - User Feedback and Error Handling', () => {
  
  beforeEach(() => {
    cy.loginAndVisit('/vessel-types/create');
    cy.wait(500);
  });
  
  context('AC1: Success Messages', () => {
    
    it('should display success message after successful create operation', () => {
      cy.fixture('vessel-types').then((data) => {
        const vesselType = data.validVesselType;
        
        cy.get('input[formControlName="name"]').type(vesselType.name);
        cy.get('textarea[formControlName="description"]').type(vesselType.description);
        cy.get('input[formControlName="capacity"]').clear().type(vesselType.capacity.toString());
        cy.get('input[formControlName="maxBays"]').clear().type(vesselType.maxBays.toString());
        cy.get('input[formControlName="maxRows"]').clear().type(vesselType.maxRows.toString());
        cy.get('input[formControlName="maxTier"]').clear().type(vesselType.maxTier.toString());
        
        cy.get('button[type="submit"]').click();
        
        cy.get('.success-message, .alert-success', { timeout: 10000 }).should('be.visible');
        cy.get('.success-message, .alert-success').should('contain.text', /success|sucesso|created|criado/i);
      });
    });
    
    it('should clear form after successful submission', () => {
      cy.fixture('vessel-types').then((data) => {
        const vesselType = data.validVesselType;
        
        cy.get('input[formControlName="name"]').type(vesselType.name);
        cy.get('textarea[formControlName="description"]').type(vesselType.description);
        cy.get('input[formControlName="capacity"]').clear().type(vesselType.capacity.toString());
        cy.get('input[formControlName="maxBays"]').clear().type(vesselType.maxBays.toString());
        cy.get('input[formControlName="maxRows"]').clear().type(vesselType.maxRows.toString());
        cy.get('input[formControlName="maxTier"]').clear().type(vesselType.maxTier.toString());
        
        cy.get('button[type="submit"]').click();
        
        cy.get('.success-message, .alert-success', { timeout: 10000 }).should('be.visible');
        
        cy.get('input[formControlName="name"]').should('have.value', '');
        cy.get('textarea[formControlName="description"]').should('have.value', '');
      });
    });
    
    it('should display success message after update operation', () => {
      cy.visit('/vessel-types/update');
      cy.wait(500);
      
      cy.get('input[formControlName="name"]').type('Panamax');
      cy.get('button').contains(/fetch|buscar/i).click();
      
      cy.get('textarea[formControlName="description"]', { timeout: 5000 }).should('be.visible');
      cy.get('textarea[formControlName="description"]').clear().type('Updated description');
      
      cy.get('button[type="submit"]').click();
      
      cy.get('.success-message, .alert-success', { timeout: 10000 }).should('be.visible');
    });
  });
  
  context('AC2: Validation Errors Near Fields', () => {
    
    it('should show required error when field is empty', () => {
      cy.get('input[formControlName="name"]').focus().blur();
      
      cy.get('mat-error').should('be.visible');
      cy.get('mat-error').should('contain.text', /required|obrigatório/i);
    });
    
    it('should show pattern error for invalid input', () => {
      cy.get('input[formControlName="capacity"]').clear().type('-1');
      cy.get('input[formControlName="capacity"]').blur();
      
      cy.get('mat-error, .error-message').should('be.visible');
    });
    
    it('should disable submit button when form is invalid', () => {
      cy.get('input[formControlName="name"]').clear();
      
      cy.get('button[type="submit"]').should('be.disabled');
    });
    
    it('should enable submit button when form becomes valid', () => {
      cy.get('input[formControlName="name"]').type('Test Vessel Type');
      cy.get('textarea[formControlName="description"]').type('Test description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      cy.get('input[formControlName="maxBays"]').clear().type('10');
      cy.get('input[formControlName="maxRows"]').clear().type('5');
      cy.get('input[formControlName="maxTier"]').clear().type('5');
      
      cy.get('button[type="submit"]').should('not.be.disabled');
    });
    
    it('should show multiple validation errors for multiple invalid fields', () => {
      cy.get('input[formControlName="name"]').focus().blur();
      cy.get('input[formControlName="capacity"]').clear().focus().blur();
      
      cy.get('mat-error').should('have.length.at.least', 2);
    });
  });
  
  context('AC3: Loading Indicators', () => {
    
    it('should show loading spinner during form submission', () => {
      cy.fixture('vessel-types').then((data) => {
        const vesselType = data.validVesselType;
        
        cy.get('input[formControlName="name"]').type(vesselType.name);
        cy.get('textarea[formControlName="description"]').type(vesselType.description);
        cy.get('input[formControlName="capacity"]').clear().type(vesselType.capacity.toString());
        cy.get('input[formControlName="maxBays"]').clear().type(vesselType.maxBays.toString());
        cy.get('input[formControlName="maxRows"]').clear().type(vesselType.maxRows.toString());
        cy.get('input[formControlName="maxTier"]').clear().type(vesselType.maxTier.toString());
        
        cy.get('button[type="submit"]').click();
        
        cy.get('mat-spinner, .spinner, .loading').should('exist');
      });
    });
    
    it('should disable submit button during loading', () => {
      cy.fixture('vessel-types').then((data) => {
        const vesselType = data.validVesselType;
        
        cy.get('input[formControlName="name"]').type(vesselType.name);
        cy.get('textarea[formControlName="description"]').type(vesselType.description);
        cy.get('input[formControlName="capacity"]').clear().type(vesselType.capacity.toString());
        cy.get('input[formControlName="maxBays"]').clear().type(vesselType.maxBays.toString());
        cy.get('input[formControlName="maxRows"]').clear().type(vesselType.maxRows.toString());
        cy.get('input[formControlName="maxTier"]').clear().type(vesselType.maxTier.toString());
        
        cy.get('button[type="submit"]').click();
        
        cy.get('button[type="submit"]').should('be.disabled');
      });
    });
    
    it('should show loading indicator during data fetch', () => {
      cy.visit('/vessel-types/update');
      cy.wait(500);
      
      cy.get('input[formControlName="name"]').type('Panamax');
      cy.get('button').contains(/fetch|buscar/i).click();
      
      cy.get('mat-spinner, .spinner, .loading').should('exist');
    });
  });
  
  context('AC4: API Error Handling', () => {
    
    it('should display user-friendly error message on API failure', () => {
      cy.intercept('POST', '**/api/VesselType', {
        statusCode: 400,
        body: {
          Errors: ['Vessel type with this name already exists']
        }
      }).as('createVesselTypeError');
      
      cy.get('input[formControlName="name"]').type('Existing Type');
      cy.get('textarea[formControlName="description"]').type('Description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      cy.get('input[formControlName="maxBays"]').clear().type('10');
      cy.get('input[formControlName="maxRows"]').clear().type('5');
      cy.get('input[formControlName="maxTier"]').clear().type('5');
      
      cy.get('button[type="submit"]').click();
      
      cy.wait('@createVesselTypeError');
      
      cy.get('.error-message, .alert-danger').should('be.visible');
      cy.get('.error-message, .alert-danger').should('contain.text', /already exists|já existe/i);
    });
    
    it('should display error message on network failure', () => {
      cy.intercept('POST', '**/api/VesselType', {
        forceNetworkError: true
      }).as('networkError');
      
      cy.get('input[formControlName="name"]').type('Test Type');
      cy.get('textarea[formControlName="description"]').type('Description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      cy.get('input[formControlName="maxBays"]').clear().type('10');
      cy.get('input[formControlName="maxRows"]').clear().type('5');
      cy.get('input[formControlName="maxTier"]').clear().type('5');
      
      cy.get('button[type="submit"]').click();
      
      cy.wait('@networkError');
      
      cy.get('.error-message, .alert-danger').should('be.visible');
    });
    
    it('should display error message on 500 server error', () => {
      cy.intercept('POST', '**/api/VesselType', {
        statusCode: 500,
        body: {
          Message: 'Internal server error'
        }
      }).as('serverError');
      
      cy.get('input[formControlName="name"]').type('Test Type');
      cy.get('textarea[formControlName="description"]').type('Description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      cy.get('input[formControlName="maxBays"]').clear().type('10');
      cy.get('input[formControlName="maxRows"]').clear().type('5');
      cy.get('input[formControlName="maxTier"]').clear().type('5');
      
      cy.get('button[type="submit"]').click();
      
      cy.wait('@serverError');
      
      cy.get('.error-message, .alert-danger').should('be.visible');
    });
    
    it('should clear error message when user starts typing again', () => {
      cy.intercept('POST', '**/api/VesselType', {
        statusCode: 400,
        body: {
          Errors: ['Error message']
        }
      }).as('createError');
      
      cy.get('input[formControlName="name"]').type('Test');
      cy.get('textarea[formControlName="description"]').type('Description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      cy.get('input[formControlName="maxBays"]').clear().type('10');
      cy.get('input[formControlName="maxRows"]').clear().type('5');
      cy.get('input[formControlName="maxTier"]').clear().type('5');
      
      cy.get('button[type="submit"]').click();
      cy.wait('@createError');
      
      cy.get('.error-message, .alert-danger').should('be.visible');
      
      cy.get('input[formControlName="name"]').focus();
      
      cy.get('.error-message, .alert-danger').should('not.exist');
    });
  });
  
  context('Clear Functionality', () => {
    
    it('should clear all form fields when clear button is clicked', () => {
      cy.get('input[formControlName="name"]').type('Test Type');
      cy.get('textarea[formControlName="description"]').type('Description');
      cy.get('input[formControlName="capacity"]').clear().type('1000');
      
      cy.get('button').contains(/clear|limpar/i).click();
      
      cy.get('input[formControlName="name"]').should('have.value', '');
      cy.get('textarea[formControlName="description"]').should('have.value', '');
      cy.get('input[formControlName="capacity"]').should('have.value', '0');
    });
    
    it('should clear error and success messages when clear button is clicked', () => {
      cy.get('input[formControlName="name"]').focus().blur();
      
      cy.get('mat-error').should('be.visible');
      
      cy.get('button').contains(/clear|limpar/i).click();
      
      cy.get('.error-message, .success-message').should('not.exist');
    });
  });
  
  context('Cross-Feature Consistency', () => {
    
    it('should have consistent feedback pattern in docks feature', () => {
      cy.visit('/docks/create');
      cy.wait(500);
      
      cy.get('input[formControlName="name"]').focus().blur();
      cy.get('mat-error').should('be.visible');
      
      cy.get('button[type="submit"]').should('be.disabled');
    });
    
    it('should have consistent feedback pattern in organizations feature', () => {
      cy.visit('/organizations/create');
      cy.wait(500);
      
      cy.get('input[formControlName="legalName"], input[name="legalName"]').focus().blur();
      cy.get('mat-error, .error-message, .invalid-feedback').should('exist');
    });
  });
});
