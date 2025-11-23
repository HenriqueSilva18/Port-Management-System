/**
 * E2E Tests for Qualifications Feature
 */

describe('Qualifications - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/Qualification').as('createQualification');
        cy.intercept('GET', '**/api/Qualification*').as('listQualifications');
        cy.intercept('GET', '**/api/Qualification/*').as('getQualification');
        cy.intercept('PUT', '**/api/Qualification/*').as('updateQualification');
    });

    context('Create Qualification', () => {
        beforeEach(() => {
            cy.loginAndVisit('/qualifications/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/qualifications/create');
            cy.get('body').should('be.visible');
        });

        it('should create a qualification with valid data', () => {
            const uniqueCode = `QUAL${Date.now()}`;
            const qualificationName = `Test Qualification ${Date.now()}`;

            // Fill form fields
            cy.get('input[formControlName="code"]').should('be.visible').clear().type(uniqueCode);
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(qualificationName);

            // Submit form
            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            // Wait for API call
            cy.wait('@createQualification', { timeout: 10000 }).then((interception) => {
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
            cy.get('input[formControlName="code"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });

        it('should validate code max length', () => {
            const longCode = 'A'.repeat(51); // Max is 50
            cy.get('input[formControlName="code"]').type(longCode);
            cy.get('input[formControlName="name"]').type('Test Name');
            
            cy.get('button[type="submit"]').should('be.disabled');
        });

        it('should validate name max length', () => {
            const longName = 'A'.repeat(101); // Max is 100
            cy.get('input[formControlName="code"]').type('TEST01');
            cy.get('input[formControlName="name"]').type(longName);
            
            cy.get('button[type="submit"]').should('be.disabled');
        });
    });

    context('Search Qualifications', () => {
        beforeEach(() => {
            cy.loginAndVisit('/qualifications/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/qualifications/search');
            cy.get('body').should('be.visible');
        });

        it('should display qualifications table', () => {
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

        it('should filter by code', () => {
            cy.get('input[formControlName="codeFilter"]').should('be.visible').type('CRANE');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });

        it('should filter by name', () => {
            cy.get('input[formControlName="nameFilter"]').should('be.visible').type('Operator');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });
    });

    context('Update Qualification', () => {
        beforeEach(() => {
            cy.loginAndVisit('/qualifications/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/qualifications/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a qualification', () => {
            const qualificationCode = 'QUA0000001'; // Using code with correct format: QUA + 7 digits

            // Enter Qualification Code
            cy.get('input[formControlName="code"]').should('be.visible').clear().type(qualificationCode);

            // Click fetch button
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });

            // Wait for the form to be populated
            cy.wait(2000);
            cy.get('input[formControlName="name"]').should('not.have.value', '');

            // Modify name
            cy.get('input[formControlName="name"]').then(($input) => {
                const currentValue = $input.val() as string;
                const newValue = `${currentValue} - Updated`;
                cy.get('input[formControlName="name"]').clear().type(newValue);
            });

            // Submit update
            cy.get('button[type="submit"]').should('not.be.disabled').click();

            // Wait for API
            cy.wait('@updateQualification', { timeout: 10000 }).then((interception) => {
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
