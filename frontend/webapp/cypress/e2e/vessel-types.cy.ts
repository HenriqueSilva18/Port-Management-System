/**
 * E2E Tests for Vessel Types Feature
 */

describe('Vessel Types - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls - use a broad pattern to discover the real URL
        cy.intercept('POST', '**/*').as('createVesselType');
        cy.intercept('GET', '**/api/VesselType/search*').as('listVesselTypes');
        cy.intercept('GET', '**/api/VesselType/*').as('getVesselType');
        cy.intercept('PUT', '**/api/VesselType/*').as('updateVesselType');
    });

    context('Create Vessel Type', () => {
        beforeEach(() => {
            cy.fixture('vessel-types').as('vesselData');
            cy.loginAndVisit('/vessel-types/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/vessel-types/create');
            cy.get('body').should('be.visible');
        });

        it('should create a vessel type with valid data', function () {
            const vesselType = this['vesselData'].validVesselType;
            const uniqueName = `${vesselType.name}_${Date.now()}`;

            cy.get('input[formControlName="name"]').should('be.visible').clear().type(uniqueName);

            cy.get('body').then(($body) => {
                if ($body.find('input[formControlName="description"], textarea[formControlName="description"]').length) {
                    cy.get('input[formControlName="description"], textarea[formControlName="description"]').first()
                        .clear().type(vesselType.description || 'Test Description');
                }
            });

            cy.get('input[formControlName="capacity"]').should('be.visible').clear().type(vesselType.capacity.toString());

            cy.get('body').then(($body) => {
                if ($body.find('input[formControlName="maxBays"]').length) {
                    cy.get('input[formControlName="maxBays"]').clear().type(vesselType.maxBays?.toString() || '10');
                }
                if ($body.find('input[formControlName="maxRows"]').length) {
                    cy.get('input[formControlName="maxRows"]').clear().type(vesselType.maxRows?.toString() || '8');
                }
                if ($body.find('input[formControlName="maxTier"]').length) {
                    cy.get('input[formControlName="maxTier"]').clear().type(vesselType.maxTier?.toString() || '6');
                }
            });

            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            cy.wait('@createVesselType', { timeout: 10000 }).then((interception) => {
                // Log the URL to the Cypress command log
                cy.log('Intercepted URL:', interception.request.url);
            });

            cy.url({ timeout: 10000 }).should('satisfy', (url) => {
                return url.includes('/vessel-types') || url.includes('success');
            });
        });

        it('should show validation errors for empty form', () => {
            cy.get('button[type="submit"]').should('be.disabled');
            cy.get('input[formControlName="name"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });
    });

    context('Search Vessel Types', () => {
        beforeEach(() => {
            cy.loginAndVisit('/vessel-types/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/vessel-types');
            cy.get('body').should('be.visible');
        });

        it('should display vessel types table or list', () => {
            cy.wait(1000);
            cy.get('body').then(($body) => {
                const hasTable = $body.find('table, mat-table').length > 0;
                const hasList = $body.find('.list, mat-list').length > 0;
                const hasCards = $body.find('.card, mat-card').length > 0;
                expect(hasTable || hasList || hasCards).to.be.true;
            });
        });
    });

    context('Update Vessel Type', () => {
        beforeEach(() => {
            cy.fixture('vessel-types').as('vesselData');
            cy.loginAndVisit('/vessel-types/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/vessel-types/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a vessel type', function () {
            const vesselType = this['vesselData'].validVesselType;

            // Step 1: Search for vessel type
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(vesselType.name);

            // Step 2: Click search button
            cy.get('button').contains(/search|load|fetch|find/i).click();

            // Step 3: Wait for form to populate
            cy.wait(2000);

            // Step 4: Verify data loaded
            cy.get('input[formControlName="capacity"]').should('not.have.value', '');

            // Step 5: Modify capacity
            const newCapacity = (parseInt(vesselType.capacity) + 1000).toString();
            cy.get('input[formControlName="capacity"]').clear().type(newCapacity);

            // Step 6: Submit update
            cy.get('button[type="submit"]').should('not.be.disabled').click();

            // Step 7: Wait for API
            cy.wait('@updateVesselType', { timeout: 10000 }).then((interception) => {
                cy.log('Update API called:', JSON.stringify(interception.request.body));
            });

            // Step 8: Verify success (check both English and Portuguese)
            cy.get('body', { timeout: 10000 }).should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('success') ||
                    text.includes('updated') ||
                    text.includes('sucesso') ||  // Portuguese: success
                    text.includes('atualizado'); // Portuguese: updated
            });
        });
    });
});
