/**
 * E2E Tests for Storage Areas Feature
 */

describe('Storage Areas - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/StorageArea').as('createStorageArea');
        cy.intercept('GET', '**/api/StorageArea*').as('listStorageAreas');
        cy.intercept('GET', '**/api/StorageArea/*').as('getStorageArea');
        cy.intercept('PUT', '**/api/StorageArea/*').as('updateStorageArea');
    });

    context('Create Storage Area', () => {
        beforeEach(() => {
            cy.loginAndVisit('/storage-areas/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/storage-areas/create');
            cy.get('body').should('be.visible');
        });

        it('should create a storage area with valid data', () => {
            const uniqueName = `Yard_${Date.now()}`;

            // Fill form fields
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(uniqueName);
            cy.get('input[formControlName="location"]').should('be.visible').clear().type('North Area');
            cy.get('input[formControlName="type"]').should('be.visible').clear().type('Yard');
            cy.get('input[formControlName="maximumCapacityTEUs"]').should('be.visible').clear().type('1000');
            cy.get('input[formControlName="currentOccupancyTEUs"]').should('be.visible').clear().type('0');

            // Submit form
            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            // Wait for API call
            cy.wait('@createStorageArea', { timeout: 10000 }).then((interception) => {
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
            cy.get('input[formControlName="name"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });

        it('should validate minimum capacity', () => {
            cy.get('input[formControlName="name"]').type('Test Yard');
            cy.get('input[formControlName="location"]').type('Test Location');
            cy.get('input[formControlName="type"]').type('Yard');
            cy.get('input[formControlName="maximumCapacityTEUs"]').clear().type('0');
            
            cy.get('button[type="submit"]').should('be.disabled');
        });
    });

    context('Search Storage Areas', () => {
        beforeEach(() => {
            cy.loginAndVisit('/storage-areas/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/storage-areas/search');
            cy.get('body').should('be.visible');
        });

        it('should display storage areas table', () => {
            // Click search button to load data
            cy.get('button').contains(/search|pesquisar/i).click();
            
            cy.wait(1000);
            cy.get('body').then(($body) => {
                const hasTable = $body.find('table, mat-table').length > 0;
                const hasList = $body.find('.list, mat-list').length > 0;
                const hasCards = $body.find('.card, mat-card').length > 0;
                expect(hasTable || hasList || hasCards).to.be.true;
            });
        });

        it('should filter by name', () => {
            cy.get('input[formControlName="nameFilter"]').should('be.visible').type('Yard');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });
    });

    context('Update Storage Area', () => {
        beforeEach(() => {
            cy.loginAndVisit('/storage-areas/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/storage-areas/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a storage area', () => {
            const storageAreaId = 'STO0000001'; // Using ID known to exist or be valid format

            // Enter Storage Area ID
            cy.get('input[formControlName="id"]').should('be.visible').clear().type(storageAreaId);

            // Click fetch button
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });

            // Wait for the form to be populated
            cy.wait(2000);
            cy.get('input[formControlName="name"]').should('not.have.value', '');

            // Modify capacity
            cy.get('input[formControlName="maximumCapacityTEUs"]').then(($input) => {
                const currentValue = parseInt($input.val() as string) || 1000;
                const newValue = currentValue + 100;
                cy.get('input[formControlName="maximumCapacityTEUs"]').clear().type(newValue.toString());
            });

            // Submit update
            cy.get('button[type="submit"]').should('not.be.disabled').click();

            // Wait for API
            cy.wait('@updateStorageArea', { timeout: 10000 }).then((interception) => {
                cy.log('Update API called:', JSON.stringify(interception.request.body));
            });

            // Verify success
            cy.get('body', { timeout: 10000 }).should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('success') ||
                    text.includes('updated') ||
                    text.includes('sucesso') ||
                    text.includes('atualizado');
            });
        });
    });
});
