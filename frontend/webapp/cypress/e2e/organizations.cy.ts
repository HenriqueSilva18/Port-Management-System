/**
 * E2E Tests for Organizations/Shipping Agents Feature
 * 
 * Tests the complete user flow for managing organizations:
 * - Creating new organizations with representatives
 * - Managing multiple representatives
 * - Form validation
 */

describe('Organizations - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/organizations*', { statusCode: 201, body: {} }).as('createOrganization');
        cy.intercept('GET', '**/api/organizations*', { statusCode: 200, body: [] }).as('listOrganizations');
    });

    context('Create Organization', () => {
        beforeEach(() => {
            cy.fixture('organizations').as('orgData');
            cy.loginAndVisit('/organizations/create');
        });

        it('should display the create organization form', () => {
            cy.get('h1, h2').should('contain', /create|organization/i);
            cy.get('form').should('exist');
        });

        it('should have one representative by default', () => {
            // Check that at least one representative form section exists
            cy.get('[formArrayName="representatives"], .representative-form').should('exist');
        });

        it('should successfully create organization with single representative', function () {
            const org = this.orgData.validOrganization;
            const rep = org.representatives[0];

            // Fill organization details
            cy.get('input[name="legalName"], input[formControlName="legalName"]').type(org.legalName);
            cy.get('input[name="alternativeName"], input[formControlName="alternativeName"]').type(org.alternativeName);
            cy.get('input[name="taxNumber"], input[formControlName="taxNumber"]').type(org.taxNumber);
            cy.get('input[name="street"], input[formControlName="street"]').type(org.street);
            cy.get('input[name="city"], input[formControlName="city"]').type(org.city);
            cy.get('input[name="postalCode"], input[formControlName="postalCode"]').type(org.postalCode);
            cy.get('input[name="country"], input[formControlName="country"]').type(org.country);

            // Fill representative details (first representative)
            cy.get('input[formControlName="name"]').first().type(rep.name);
            cy.get('input[formControlName="citizenId"]').first().type(rep.citizenId);
            cy.get('input[formControlName="nationality"]').first().type(rep.nationality);
            cy.get('input[formControlName="email"]').first().type(rep.email);
            cy.get('input[formControlName="phone"]').first().type(rep.phone);

            // Submit form
            cy.get('button[type="submit"]').click();

            cy.wait('@createOrganization');

            // Verify success
            cy.get('.alert-success, .success-message').should('be.visible');
        });

        it('should add and remove representatives', function () {
            const org = this.orgData.validOrganizationWithMultipleReps;

            // Add a second representative
            cy.get('button').contains(/add representative/i).click();

            // Should now have 2 representative sections
            cy.get('[formArrayName="representatives"] > *, .representative-form').should('have.length.at.least', 2);

            // Fill second representative
            const rep2 = org.representatives[1];
            cy.get('input[formControlName="name"]').eq(1).type(rep2.name);
            cy.get('input[formControlName="email"]').eq(1).type(rep2.email);

            // Remove first representative (if remove button exists)
            cy.get('button').contains(/remove|delete/i).first().click({ force: true });

            // Should have one less representative
            cy.get('[formArrayName="representatives"] > *, .representative-form').should('have.length', 1);
        });

        it('should validate email format', () => {
            // Enter invalid email
            cy.get('input[formControlName="email"]').first().type('invalid-email');
            cy.get('input[formControlName="email"]').first().blur();

            // Should show email validation error
            cy.get('input[formControlName="email"]').first().should('have.class', 'ng-invalid');
        });

        it('should validate required fields', () => {
            // Try to submit empty form
            cy.get('button[type="submit"]').click();

            // Form should be invalid and show errors
            cy.get('.ng-invalid, .invalid-feedback, .error-message').should('exist');

            // Form should not submit (API call should not be made)
            cy.get('@createOrganization.all').should('have.length', 0);
        });

        it('should validate maximum length for legal name', () => {
            // Type a very long name (>100 characters)
            const longName = 'a'.repeat(101);
            cy.get('input[name="legalName"], input[formControlName="legalName"]').type(longName);
            cy.get('input[name="legalName"], input[formControlName="legalName"]').blur();

            // Should show max length error
            cy.get('input[name="legalName"], input[formControlName="legalName"]').should('have.class', 'ng-invalid');
        });

        it('should clear form when clear button is clicked', function () {
            const org = this.orgData.validOrganization;

            // Fill some fields
            cy.get('input[name="legalName"], input[formControlName="legalName"]').type(org.legalName);
            cy.get('input[name="taxNumber"], input[formControlName="taxNumber"]').type(org.taxNumber);
            cy.get('input[formControlName="email"]').first().type(org.representatives[0].email);

            // Click clear button
            cy.get('button').contains(/clear|reset/i).click({ force: true });

            // Verify fields are cleared
            cy.get('input[name="legalName"], input[formControlName="legalName"]').should('have.value', '');
            cy.get('input[formControlName="email"]').first().should('have.value', '');
        });

        it('should handle server-side validation errors', () => {
            // Mock API error response
            cy.intercept('POST', '**/api/organizations*', {
                statusCode: 400,
                body: { error: ['Organization with this tax number already exists'] }
            }).as('createOrganizationError');

            const org = this.orgData.validOrganization;
            const rep = org.representatives[0];

            // Fill valid form
            cy.get('input[formControlName="legalName"]').type(org.legalName);
            cy.get('input[formControlName="alternativeName"]').type(org.alternativeName);
            cy.get('input[formControlName="taxNumber"]').type(org.taxNumber);
            cy.get('input[formControlName="street"]').type(org.street);
            cy.get('input[formControlName="city"]').type(org.city);
            cy.get('input[formControlName="postalCode"]').type(org.postalCode);
            cy.get('input[formControlName="country"]').type(org.country);
            cy.get('input[formControlName="name"]').first().type(rep.name);
            cy.get('input[formControlName="citizenId"]').first().type(rep.citizenId);
            cy.get('input[formControlName="nationality"]').first().type(rep.nationality);
            cy.get('input[formControlName="email"]').first().type(rep.email);
            cy.get('input[formControlName="phone"]').first().type(rep.phone);

            // Submit
            cy.get('button[type="submit"]').click();

            cy.wait('@createOrganizationError');

            // Should display error message from server
            cy.get('.alert-danger, .error-message').should('contain', /already exists|error/i);
        });

        it('should prevent removing the last representative', () => {
            // Should have exactly 1 representative by default
            const repCount = cy.get('[formArrayName="representatives"] > *, .representative-form');

            // Try to remove the only representative
            cy.get('button').contains(/remove|delete/i).should('be.disabled');
        });
    });

    context('Search Organizations', () => {
        beforeEach(() => {
            cy.loginAndVisit('/organizations/search');
        });

        it('should display the search page', () => {
            cy.get('h1, h2').should('contain', /organization|search/i);
        });

        it('should navigate to create page', () => {
            cy.get('button, a').contains(/create|new/i).click();
            cy.url().should('include', '/create');
        });
    });
});
