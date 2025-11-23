/**
 * E2E Tests for Physical Resources Feature
 */

describe('Physical Resources - E2E Tests', () => {
  beforeEach(() => {
    // Intercept API calls
    cy.intercept('POST', '**/api/PhysicalResource').as('createResource');
    cy.intercept('GET', '**/api/PhysicalResource*').as('listResources');
    cy.intercept('GET', '**/api/PhysicalResource/*').as('getResource');
    cy.intercept('PUT', '**/api/PhysicalResource/*').as('updateResource');
    cy.intercept('GET', '**/api/Qualification*').as('listQualifications');
  });

  context('Create Physical Resource', () => {
    beforeEach(() => {
      cy.loginAndVisit('/resources/create');
      cy.wait(500);
    });

    it('should load the create page', () => {
      cy.url().should('include', '/resources/create');
      cy.get('body').should('be.visible');
    });

    it('should create a physical resource with valid data', () => {
      const uniqueDescription = `STS Crane ${Date.now()}`;

      // Fill form fields with force: true to bypass mat-labels
      cy.get('textarea[formControlName="description"]')
        .should('be.visible')
        .click({ force: true })
        .clear({ force: true })
        .type(uniqueDescription);

      cy.get('input[formControlName="type"]')
        .should('be.visible')
        .clear({ force: true })
        .type('STS_CRANE');

      cy.get('input[formControlName="setupTimeMinutes"]')
        .should('be.visible')
        .clear({ force: true })
        .type('30');

      // Optional fields
      cy.get('body').then(($body) => {
        if ($body.find('input[formControlName="containersPerHour"]').length) {
          cy.get('input[formControlName="containersPerHour"]')
            .click({ force: true })
            .clear({ force: true })
            .type('40');
        }
        if ($body.find('input[formControlName="assignedArea"]').length) {
          cy.get('input[formControlName="assignedArea"]')
            .clear({ force: true })
            .type('AREA_A');
        }
        if ($body.find('input[formControlName="status"]').length) {
          cy.get('input[formControlName="status"]')
            .clear({ force: true })
            .type('ACTIVE');
        }
      });

      // Submit form
      cy.get('button[type="submit"]').should('not.be.disabled');
      cy.get('button[type="submit"]').click();

      // Wait for API call
      cy.wait('@createResource', { timeout: 10000 }).then((interception) => {
        cy.log('Create API called:', JSON.stringify(interception.request.body));
      });

      // Check for success message
      cy.get('body').should('satisfy', ($body) => {
        const text = $body.text().toLowerCase();
        return text.includes('success') || text.includes('created') || text.includes('sucesso');
      });
    });

    it('should show validation errors for empty form', () => {
      cy.get('button[type="submit"]').should('be.disabled');
      cy.get('textarea[formControlName="description"]').focus().blur();
      cy.get('mat-error, .mat-error, .error-message').should('be.visible');
    });

    it('should validate description max length', () => {
      const longDescription = 'A'.repeat(251); // Max is 250
      cy.get('textarea[formControlName="description"]').type(longDescription);
      cy.get('input[formControlName="type"]').type('STS_CRANE');
      cy.get('input[formControlName="setupTimeMinutes"]').type('30');

      cy.get('button[type="submit"]').should('be.disabled');
    });

    it('should add and remove qualifications', () => {
      cy.get('body').then(($body) => {
        if ($body.find('input[placeholder*="qualification"], input[placeholder*="qualificação"]').length) {
          cy.get('input[placeholder*="qualification"], input[placeholder*="qualificação"]')
            .first().type('CRANE_OPERATOR');
          cy.get('button').contains(/add|adicionar/i).click();

          cy.get('mat-chip, .chip').should('contain', 'CRANE_OPERATOR');
          cy.get('mat-chip button, .chip button').first().click();
        }
      });
    });
  });

  context('Search Physical Resources', () => {
    beforeEach(() => {
      cy.loginAndVisit('/resources/search');
    });

    it('should filter by description', () => {
      cy.get('input[formControlName="descriptionFilter"]')
        .should('be.visible')
        .clear({ force: true })
        .type('Crane');

      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@listResources');

      cy.get('body').then(($body) => {
        if ($body.find('table tr').length > 1) {
          cy.get('table tbody tr').should('contain', 'Crane');
        } else {
          cy.get('mat-card, .list-item').should('contain', 'Crane');
        }
      });
    });

    it('should filter by code', () => {
      cy.get('input[formControlName="codeFilter"]')
        .should('be.visible')
        .clear({ force: true })
        .type('RES0000001');

      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@listResources');
    });

    it('should filter by type', () => {
      cy.get('input[formControlName="typeFilter"]')
        .should('be.visible')
        .clear({ force: true })
        .type('STS_CRANE');

      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@listResources');
    });

    it('should filter by status', () => {
      cy.get('input[formControlName="statusFilter"]')
        .should('be.visible')
        .clear({ force: true })
        .type('ACTIVE');

      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@listResources');
    });
  }); // <--- Correctly closing the Search Context here

  context('Update Physical Resource', () => {
    beforeEach(() => {
      cy.loginAndVisit('/resources/update');
      cy.wait(500);
    });

    it('should load the update page', () => {
      cy.url().should('include', '/resources/update');
      cy.get('body').should('be.visible');
    });

    it('should search, load, and update a resource', () => {
      const resourceCode = 'RES0000001';

      cy.get('input[formControlName="code"]').should('be.visible').clear().type(resourceCode);
      cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });

      cy.wait(2000);
      cy.get('textarea[formControlName="description"]').should('not.have.value', '');

      cy.get('input[formControlName="setupTimeMinutes"]').then(($input) => {
        const currentValue = parseInt($input.val() as string) || 30;
        const newValue = currentValue + 5;
        cy.get('input[formControlName="setupTimeMinutes"]').clear().type(newValue.toString());
      });

      cy.get('button[type="submit"]').should('not.be.disabled').click();

      cy.wait('@updateResource', { timeout: 10000 }).then((interception) => {
        cy.log('Update API called:', JSON.stringify(interception.request.body));
      });

      cy.get('body', { timeout: 10000 }).should('satisfy', ($body) => {
        const text = $body.text().toLowerCase();
        return text.includes('success') || text.includes('updated') || text.includes('sucesso') || text.includes('atualizado');
      });
    });

    it('should manage qualifications during update', () => {
      const resourceCode = 'RES0000001';

      cy.get('input[formControlName="code"]').clear().type(resourceCode);
      cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
      cy.wait(2000);

      cy.get('body').then(($body) => {
        if ($body.find('input[placeholder*="qualification"], input[placeholder*="qualificação"]').length) {
          cy.get('input[placeholder*="qualification"], input[placeholder*="qualificação"]')
            .first().type('NEW_QUAL');
          cy.get('button').contains(/add|adicionar/i).click();

          cy.get('mat-chip, .chip').should('contain', 'NEW_QUAL');
        }
      });
    });
  });
});
