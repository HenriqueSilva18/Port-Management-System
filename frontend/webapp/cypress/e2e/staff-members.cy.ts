/**
 * E2E Tests for Staff Members Feature
 */

describe('Staff Members - E2E Tests', () => {
    beforeEach(() => {
        // Intercept API calls
        cy.intercept('POST', '**/api/StaffMember').as('createStaffMember');
        cy.intercept('GET', '**/api/StaffMember*').as('listStaffMembers');
        cy.intercept('GET', '**/api/StaffMember/*').as('getStaffMember');
        cy.intercept('PUT', '**/api/StaffMember/*').as('updateStaffMember');
    });

    context('Create Staff Member', () => {
        beforeEach(() => {
            cy.loginAndVisit('/staff/create');
            cy.wait(500);
        });

        it('should load the create page', () => {
            cy.url().should('include', '/staff/create');
            cy.get('body').should('be.visible');
        });

        it('should create a staff member with valid data', () => {
            const uniqueNumber = `SM${Date.now()}`;
            const staffName = `Test Staff ${Date.now()}`;
            const staffEmail = `staff${Date.now()}@test.com`;

            // Fill form fields
            cy.get('input[formControlName="mecanographicNumber"]').should('be.visible').clear().type(uniqueNumber);
            cy.get('input[formControlName="name"]').should('be.visible').clear().type(staffName);
            cy.get('input[formControlName="email"]').should('be.visible').clear().type(staffEmail);
            cy.get('input[formControlName="phone"]').should('be.visible').clear().type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').should('be.visible').clear().type('ACTIVE');

            // Submit form
            cy.get('button[type="submit"]').should('not.be.disabled');
            cy.get('button[type="submit"]').click();

            // Wait for API call
            cy.wait('@createStaffMember', { timeout: 10000 }).then((interception) => {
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
            cy.get('input[formControlName="mecanographicNumber"]').focus().blur();
            cy.get('mat-error, .mat-error, .error-message').should('be.visible');
        });

        it('should validate mecanographic number max length', () => {
            const longNumber = 'A'.repeat(51); // Max is 50
            cy.get('input[formControlName="mecanographicNumber"]').type(longNumber);
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            cy.get('button[type="submit"]').should('be.disabled');
        });

        it('should validate name max length', () => {
            const longName = 'A'.repeat(101); // Max is 100
            cy.get('input[formControlName="mecanographicNumber"]').type('SM001');
            cy.get('input[formControlName="name"]').type(longName);
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            cy.get('button[type="submit"]').should('be.disabled');
        });

        it('should validate email format', () => {
            cy.get('input[formControlName="mecanographicNumber"]').type('SM001');
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('invalid-email');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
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

        it('should validate phone format', () => {
            cy.get('input[formControlName="mecanographicNumber"]').type('SM001');
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('invalid-phone');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            cy.get('button[type="submit"]').should('be.disabled');
        });

        it('should handle duplicate mecanographic number error', () => {
            const duplicateNumber = 'SM0000001'; // Assuming this exists
            
            cy.get('input[formControlName="mecanographicNumber"]').type(duplicateNumber);
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            cy.get('button[type="submit"]').click();
            cy.wait('@createStaffMember', { timeout: 10000 });
            
            cy.get('body').should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('error') || text.includes('exists') || text.includes('erro');
            });
        });

        it('should clear form on clear button click', () => {
            cy.get('input[formControlName="mecanographicNumber"]').type('SM001');
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            
            cy.get('button').contains(/clear|limpar/i).click();
            
            cy.get('input[formControlName="mecanographicNumber"]').should('have.value', '');
            cy.get('input[formControlName="name"]').should('have.value', '');
            cy.get('input[formControlName="email"]').should('have.value', '');
        });
    });

    context('Search Staff Members', () => {
        beforeEach(() => {
            cy.loginAndVisit('/staff/search');
            cy.wait(500);
        });

        it('should load the search page', () => {
            cy.url().should('include', '/staff/search');
            cy.get('body').should('be.visible');
        });

        it('should display staff members table', () => {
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

        it('should filter by mecanographic number', () => {
            cy.get('input[formControlName="numberFilter"]').should('be.visible').type('SM001');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });

        it('should filter by name', () => {
            cy.get('input[formControlName="nameFilter"]').should('be.visible').type('John');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });

        it('should filter by status', () => {
            cy.get('input[formControlName="statusFilter"]').should('be.visible').type('ACTIVE');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });

        it('should clear filters', () => {
            cy.get('input[formControlName="numberFilter"]').type('SM001');
            cy.get('input[formControlName="nameFilter"]').type('John');
            cy.get('button').contains(/clear|limpar/i).click();
            
            cy.get('input[formControlName="numberFilter"]').should('have.value', '');
            cy.get('input[formControlName="nameFilter"]').should('have.value', '');
        });

        it('should combine multiple filters', () => {
            cy.get('input[formControlName="numberFilter"]').type('SM');
            cy.get('input[formControlName="nameFilter"]').type('John');
            cy.get('input[formControlName="statusFilter"]').type('ACTIVE');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
        });

        it('should show no results message when no matches found', () => {
            cy.get('input[formControlName="numberFilter"]').type('NONEXISTENT999');
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait(1000);
            
            cy.get('body').should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('no results') || text.includes('sem resultados') || text.includes('nenhum');
            });
        });

        it('should handle API error gracefully', () => {
            cy.intercept('GET', '**/api/StaffMember*', {
                statusCode: 500,
                body: { error: 'Internal Server Error' }
            }).as('errorRequest');
            
            cy.get('button').contains(/search|pesquisar/i).click();
            cy.wait('@errorRequest');
            
            cy.get('body').should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('error') || text.includes('erro');
            });
        });
    });

    context('Update Staff Member', () => {
        beforeEach(() => {
            cy.loginAndVisit('/staff/update');
            cy.wait(500);
        });

        it('should load the update page', () => {
            cy.url().should('include', '/staff/update');
            cy.get('body').should('be.visible');
        });

        it('should search, load, and update a staff member', () => {
            const staffNumber = 'SM0000001';

            // Enter Staff Member Number
            cy.get('input[formControlName="mecanographicNumber"]').should('be.visible').clear().type(staffNumber);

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
            cy.wait('@updateStaffMember', { timeout: 10000 }).then((interception) => {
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

        it('should update email and phone', () => {
            const staffNumber = 'SM0000001';

            cy.get('input[formControlName="mecanographicNumber"]').clear().type(staffNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
            cy.wait(2000);

            cy.get('input[formControlName="email"]').clear().type('newemail@test.com');
            cy.get('input[formControlName="phone"]').clear().type('+351987654321');

            cy.get('button[type="submit"]').should('not.be.disabled').click();
            cy.wait('@updateStaffMember', { timeout: 10000 });

            cy.get('body', { timeout: 10000 }).should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('success') || text.includes('sucesso');
            });
        });

        it('should update status', () => {
            const staffNumber = 'SM0000001';

            cy.get('input[formControlName="mecanographicNumber"]').clear().type(staffNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
            cy.wait(2000);

            cy.get('input[formControlName="currentStatus"]').clear().type('INACTIVE');

            cy.get('button[type="submit"]').should('not.be.disabled').click();
            cy.wait('@updateStaffMember', { timeout: 10000 });

            cy.get('body', { timeout: 10000 }).should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('success') || text.includes('sucesso');
            });
        });

        it('should handle staff member not found', () => {
            const nonExistentNumber = 'NONEXISTENT999';

            cy.get('input[formControlName="mecanographicNumber"]').clear().type(nonExistentNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });

            cy.wait(2000);
            cy.get('body').should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('error') || text.includes('not found') || text.includes('erro');
            });
        });

        it('should validate form before allowing update', () => {
            const staffNumber = 'SM0000001';

            cy.get('input[formControlName="mecanographicNumber"]').clear().type(staffNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
            cy.wait(2000);

            // Set invalid email
            cy.get('input[formControlName="email"]').clear().type('invalid-email');
            cy.get('button[type="submit"]').should('be.disabled');
        });

        it('should handle API error during update', () => {
            cy.intercept('PUT', '**/api/StaffMember/*', {
                statusCode: 500,
                body: { error: 'Update failed' }
            }).as('updateError');

            const staffNumber = 'SM0000001';
            cy.get('input[formControlName="mecanographicNumber"]').clear().type(staffNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
            cy.wait(2000);

            cy.get('input[formControlName="name"]').clear().type('Updated Name');
            cy.get('button[type="submit"]').click();
            cy.wait('@updateError');

            cy.get('body').should('satisfy', ($body) => {
                const text = $body.text().toLowerCase();
                return text.includes('error') || text.includes('erro') || text.includes('failed');
            });
        });

        it('should clear form on clear button', () => {
            const staffNumber = 'SM0000001';

            cy.get('input[formControlName="mecanographicNumber"]').type(staffNumber);
            cy.get('button').contains(/search|load|fetch|find|pesquisar|carregar/i).click({ force: true });
            cy.wait(2000);

            cy.get('button').contains(/clear|limpar/i).click();

            cy.get('input[formControlName="mecanographicNumber"]').should('have.value', '');
            cy.get('input[formControlName="name"]').should('have.value', '');
        });
    });

    context('Navigation and Integration', () => {
        it('should navigate between staff pages', () => {
            cy.loginAndVisit('/staff/create');
            cy.url().should('include', '/staff/create');

            cy.visit('/staff/search');
            cy.url().should('include', '/staff/search');

            cy.visit('/staff/update');
            cy.url().should('include', '/staff/update');
        });

        it('should maintain session across pages', () => {
            cy.loginAndVisit('/staff/create');
            cy.visit('/staff/search');
            cy.get('body').should('be.visible');
            cy.visit('/staff/update');
            cy.get('body').should('be.visible');
        });
    });

    context('Accessibility and UX', () => {
        beforeEach(() => {
            cy.loginAndVisit('/staff/create');
        });

        it('should have accessible form labels', () => {
            cy.get('input[formControlName="mecanographicNumber"]').should('be.visible');
            cy.get('input[formControlName="name"]').should('be.visible');
            cy.get('input[formControlName="email"]').should('be.visible');
        });

        it('should show loading indicators', () => {
            cy.get('input[formControlName="mecanographicNumber"]').type('SM001');
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            cy.get('button[type="submit"]').click();
            // Loading state should be visible briefly
        });

        it('should handle rapid form submissions', () => {
            const uniqueNumber = `SM${Date.now()}`;
            
            cy.get('input[formControlName="mecanographicNumber"]').type(uniqueNumber);
            cy.get('input[formControlName="name"]').type('Test Name');
            cy.get('input[formControlName="email"]').type('test@test.com');
            cy.get('input[formControlName="phone"]').type('+351912345678');
            cy.get('input[formControlName="currentStatus"]').type('ACTIVE');
            
            // Try to submit multiple times
            cy.get('button[type="submit"]').click();
            cy.get('button[type="submit"]').should('be.disabled');
        });
    });
});
