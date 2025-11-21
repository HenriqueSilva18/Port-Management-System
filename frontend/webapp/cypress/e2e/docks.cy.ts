/**
 * E2E Tests for Docks Feature
 */

describe('Docks - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/Dock').as('createDock');
        cy.intercept('GET', '**/api/Dock*').as('listDocks');
        cy.intercept('GET', '**/api/Dock/*').as('getDock');
        cy.intercept('PUT', '**/api/Dock/*').as('updateDock');

        // Intercept VesselType calls as they are needed for dropdowns
        cy.intercept('GET', '**/api/VesselType*').as('listVesselTypes');
    });

    context('Create Dock', () => {
        beforeEach(() => {
            cy.fixture('docks').as('dockData');
            cy.loginAndVisit('/docks/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/docks/create');
            cy.get('body').should('be.visible');
        });

        it('should create a dock with valid data', function () {
            const dock = this['dockData'].validDock;
            const uniqueName = `${dock.name}_${Date.now()}`;

            // Fill text fields
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(uniqueName);
            cy.get('input[formControlName="location"]').should('be.visible').clear().type(dock.location);

            // Fill dimensions
            cy.get('input[formControlName="width"]').should('be.visible').clear().type(dock.width.toString());
            cy.get('input[formControlName="height"]').should('be.visible').clear().type(dock.height.toString());
            cy.get('input[formControlName="depth"]').should('be.visible').clear().type(dock.depth.toString());

            // Select vessel types (mat-select)
            cy.get('mat-select[formControlName="allowedVesselTypeNames"]').click();
            // Wait for options to load if needed, or just select the first available option if specific ones aren't guaranteed
            cy.get('mat-option').first().click();
            // Close the select panel (clicking backdrop or pressing escape)
            cy.get('body').click(0, 0);

            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            cy.wait('@createDock', { timeout: 10000 }).then((interception) => {
                cy.log('Create API called:', JSON.stringify(interception.request.body));
            });

            // Check for success message or redirection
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
    });

    context('Search Docks', () => {
        beforeEach(() => {
            cy.loginAndVisit('/docks/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/docks/search');
            cy.get('body').should('be.visible');
        });

        it('should display docks table or list', () => {
            cy.wait(1000);
            cy.get('body').then(($body) => {
                const hasTable = $body.find('table, mat-table').length > 0;
                const hasList = $body.find('.list, mat-list').length > 0;
                const hasCards = $body.find('.card, mat-card').length > 0;
                expect(hasTable || hasList || hasCards).to.be.true;
            });
        });
    });

    context('Update Dock', () => {
        beforeEach(() => {
            cy.fixture('docks').as('dockData');
            cy.loginAndVisit('/docks/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/docks/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a dock', function () {
            const dockId = 'DCK0000008'; // Using ID known to exist or be valid format
            // Mock the get response
            cy.intercept('GET', '**/api/Dock/' + dockId, {
                statusCode: 200,
                body: {
                    id: dockId,
                    name: 'Dock Alpha',
                    location: 'North Terminal',
                    coordinates: { x: 0, y: 0, z: 0 },
                    dimensions: { width: 50, height: 20, depth: 15 },
                    allowedVesselTypes: [{ name: 'Panamax', description: 'Desc' }]
                }
            }).as('getDockMock');
            // Enter Dock ID
            cy.get('input[formControlName="id"]').should('be.visible').clear().type(dockId);
            // Click fetch button
            cy.get('button').contains(/search|load|fetch|find/i).click({ force: true });

            // Step 3: Wait for data to load
            cy.wait('@getDockMock');

            // Step 4: Verify data loaded
            cy.get('input[formControlName="name"]').should('have.value', 'Dock Alpha');

            // Step 5: Modify width
            const newWidth = '60';
            cy.get('input[formControlName="width"]').clear().type(newWidth);

            // Step 6: Submit update
            cy.get('button[type="submit"]').should('not.be.disabled').click();

            // Step 7: Wait for API
            cy.wait('@updateDock', { timeout: 10000 }).then((interception) => {
                cy.log('Update API called:', JSON.stringify(interception.request.body));
            });

            // Step 8: Verify success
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
