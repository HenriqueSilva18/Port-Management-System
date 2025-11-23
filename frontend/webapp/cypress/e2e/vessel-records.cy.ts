/**
 * E2E Tests for Vessel Records Feature
 */

describe('Vessel Records - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/VesselRecord').as('createVesselRecord');
        cy.intercept('GET', '**/api/VesselRecord').as('listVesselRecords');
        cy.intercept('GET', '**/api/VesselRecord/*').as('getVesselRecord');
        cy.intercept('PUT', '**/api/VesselRecord/*').as('updateVesselRecord');
        cy.intercept('GET', '**/api/VesselRecord/search/imo*').as('searchByIMO');
        cy.intercept('GET', '**/api/VesselRecord/search/name*').as('searchByName');
        cy.intercept('GET', '**/api/VesselRecord/search/operator*').as('searchByOperator');
    });

    context('Create Vessel Record', () => {
        beforeEach(() => {
            cy.fixture('vessel-records').as('vesselData');
            cy.loginAndVisit('/vessel-records/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/vessel-records/create');
            cy.get('body').should('be.visible');
        });

        it('should create a vessel record with valid data', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;
            const uniqueIMO = `${vesselRecord.imo}${Math.floor(Math.random() * 100)}`;

            // Fill IMO field
            cy.get('input[formControlName="imo"]').should('be.visible').clear().type(uniqueIMO);

            // Fill Name field
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(vesselRecord.name);

            // Fill Owner field
            cy.get('input[formControlName="owner"]').should('be.visible').clear().type(vesselRecord.owner);

            // Select Vessel Type
            cy.get('body').then(($body) => {
                if ($body.find('select[formControlName="vesselTypeId"]').length) {
                    cy.get('select[formControlName="vesselTypeId"]').select(vesselRecord.vesselTypeId);
                } else if ($body.find('mat-select[formControlName="vesselTypeId"]').length) {
                    cy.get('mat-select[formControlName="vesselTypeId"]').click();
                    cy.get('mat-option').contains(vesselRecord.vesselTypeId).click();
                }
            });

            // Submit form
            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            // Wait for API call
            cy.wait('@createVesselRecord', { timeout: 10000 }).then((interception) => {
                cy.log('Intercepted URL:', interception.request.url);
                cy.log('Request body:', JSON.stringify(interception.request.body));
            });

            // Verify success navigation
            cy.url({ timeout: 10000 }).should('satisfy', (url) => {
                return url.includes('/vessel-records') || url.includes('success');
            });
        });

        it('should show validation errors for empty form', () => {
            cy.get('button[type="submit"]').should('be.disabled');
            
            // Test IMO validation
            cy.get('input[formControlName="imo"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
            
            // Test Name validation
            cy.get('input[formControlName="name"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
            
            // Test Owner validation
            cy.get('input[formControlName="owner"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });

        it('should reject vessel record with numbers in name and owner', function () {
            const invalidRecord = this['vesselData'].vesselRecordWithNumbers;

            cy.get('input[formControlName="imo"]').clear().type(invalidRecord.imo);
            cy.get('input[formControlName="name"]').clear().type(invalidRecord.name);
            cy.get('input[formControlName="owner"]').clear().type(invalidRecord.owner);

            // Should show validation errors for numbers in name/owner
            cy.get('input[formControlName="name"]').blur();
            cy.get('input[formControlName="owner"]').blur();
            
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });
    });

    context('Search Vessel Records', () => {
        beforeEach(() => {
            cy.loginAndVisit('/vessel-records/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/vessel-records');
            cy.get('body').should('be.visible');
        });

        it('should display vessel records table or list', () => {
            cy.wait(1000);
            cy.get('body').then(($body) => {
                const hasTable = $body.find('table, mat-table').length > 0;
                const hasList = $body.find('.list, mat-list').length > 0;
                const hasCards = $body.find('.card, mat-card').length > 0;
                expect(hasTable || hasList || hasCards).to.be.true;
            });
        });

        it('should search vessel records by IMO', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            // Look for IMO search field
            cy.get('body').then(($body) => {
                if ($body.find('input[placeholder*="IMO"], input[formControlName*="imo"]').length) {
                    cy.get('input[placeholder*="IMO"], input[formControlName*="imo"]').first()
                        .clear().type(vesselRecord.imo);
                    
                    // Click search button
                    cy.get('button').contains(/search|find|filter/i).click();
                    
                    // Wait for search API
                    cy.wait('@searchByIMO', { timeout: 5000 });
                }
            });
        });

        it('should search vessel records by name', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            cy.get('body').then(($body) => {
                if ($body.find('input[placeholder*="name"], input[formControlName*="name"]').length) {
                    cy.get('input[placeholder*="name"], input[formControlName*="name"]').first()
                        .clear().type(vesselRecord.name);
                    
                    cy.get('button').contains(/search|find|filter/i).click();
                    cy.wait('@searchByName', { timeout: 5000 });
                }
            });
        });

        it('should search vessel records by owner/operator', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            cy.get('body').then(($body) => {
                if ($body.find('input[placeholder*="owner"], input[placeholder*="operator"], input[formControlName*="owner"]').length) {
                    cy.get('input[placeholder*="owner"], input[placeholder*="operator"], input[formControlName*="owner"]').first()
                        .clear().type(vesselRecord.owner);
                    
                    cy.get('button').contains(/search|find|filter/i).click();
                    cy.wait('@searchByOperator', { timeout: 5000 });
                }
            });
        });
    });

    context('Update Vessel Record', () => {
        beforeEach(() => {
            cy.fixture('vessel-records').as('vesselData');
            cy.loginAndVisit('/vessel-records/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/vessel-records/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a vessel record', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            // Step 1: Search for vessel record by IMO
            cy.get('input[formControlName="imo"]').should('be.visible').clear().type(vesselRecord.imo);

            // Step 2: Click search/load button
            cy.get('button').contains(/search|load|fetch|find/i).click();

            // Step 3: Wait for form to populate
            cy.wait(2000);

            // Step 4: Verify data loaded
            cy.get('input[formControlName="name"]').should('not.have.value', '');

            // Step 5: Modify owner
            const newOwner = `${vesselRecord.owner} Updated`;
            cy.get('input[formControlName="owner"]').clear().type(newOwner);

            // Step 6: Submit update
            cy.get('button[type="submit"]').should('not.be.disabled').click();

            // Step 7: Wait for API
            cy.wait('@updateVesselRecord', { timeout: 10000 }).then((interception) => {
                cy.log('Update API called:', JSON.stringify(interception.request.body));
                expect(interception.request.url).to.include(vesselRecord.imo);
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

        it('should validate owner field during update', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            // Load existing record
            cy.get('input[formControlName="imo"]').clear().type(vesselRecord.imo);
            cy.get('button').contains(/search|load|fetch|find/i).click();
            cy.wait(2000);

            // Try to update with invalid owner (contains numbers)
            cy.get('input[formControlName="owner"]').clear().type('Invalid Owner 123');
            cy.get('input[formControlName="owner"]').blur();

            // Should show validation error
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });
    });

    context('Get Vessel Record by IMO', () => {
        beforeEach(() => {
            cy.fixture('vessel-records').as('vesselData');
        });

        it('should retrieve vessel record by IMO', function () {
            const vesselRecord = this['vesselData'].validVesselRecord;

            // Visit specific vessel record page
            cy.loginAndVisit(`/vessel-records/${vesselRecord.imo}`);

            // Wait for API call
            cy.wait('@getVesselRecord', { timeout: 10000 }).then((interception) => {
                expect(interception.request.url).to.include(vesselRecord.imo);
            });

            // Verify page loads
            cy.get('body').should('be.visible');
        });
    });
});