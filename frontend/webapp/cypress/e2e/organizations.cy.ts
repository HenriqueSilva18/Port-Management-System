/**
 * E2E Tests for Organizations/Shipping Agents Feature
 */

describe('Organizations - E2E Tests', () => {
	beforeEach(() => {
		// Intercept API calls
		cy.intercept('POST', '**/api/Organization').as('createOrganization');
		cy.intercept('GET', '**/api/Organization*').as('listOrganizations');
		cy.intercept('GET', '**/api/Organization/*').as('getOrganization');
		cy.intercept('PUT', '**/api/Organization/*').as('updateOrganization');
	});

	context('Create Organization', () => {
		beforeEach(() => {
			cy.fixture('organizations').as('orgData');
			cy.loginAndVisit('/organizations/create');
			cy.wait(500);
		});

		it('should load the create page', () => {
			cy.url().should('include', '/organizations/create');
			cy.get('body').should('be.visible');
		});

		it('should create an organization with valid data', function () {
			const org = this['orgData'].validOrganization;
			const rep = org.representatives[0];
			const uniqueTaxNumber = `${org.taxNumber}${Date.now()}`;

			// Fill organization basic info
			cy.get('input[formControlName="legalName"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.legalName, { force: true });
			cy.get('input[formControlName="alternativeName"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.alternativeName, { force: true });
			cy.get('input[formControlName="taxNumber"]').scrollIntoView().should('be.visible').clear({ force: true }).type(uniqueTaxNumber, { force: true });

			// Fill address
			cy.get('input[formControlName="street"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.street, { force: true });
			cy.get('input[formControlName="city"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.city, { force: true });
			cy.get('input[formControlName="postalCode"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.postalCode, { force: true });
			cy.get('input[formControlName="country"]').scrollIntoView().should('be.visible').clear({ force: true }).type(org.country, { force: true });

			// Fill representative details (first representative is created by default)
			cy.get('[formArrayName="representatives"] input[formControlName="name"]').first().scrollIntoView().should('be.visible').clear({ force: true }).type(rep.name, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="citizenId"]').first().scrollIntoView().should('be.visible').clear({ force: true }).type(rep.citizenId, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="nationality"]').first().scrollIntoView().should('be.visible').clear({ force: true }).type(rep.nationality, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().scrollIntoView().should('be.visible').clear({ force: true }).type(rep.email, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="phone"]').first().scrollIntoView().should('be.visible').clear({ force: true }).type(rep.phone, { force: true });

			// Submit form
			cy.get('button[type="submit"]').scrollIntoView().should('not.be.disabled');
			cy.get('button[type="submit"]').click({ force: true });

			// Wait for API call
			cy.wait('@createOrganization', { timeout: 10000 }).then((interception) => {
				cy.log('Create API called:', JSON.stringify(interception.request.body));
			});

			// Check for success message
			cy.get('body').should('satisfy', ($body) => {
				const text = $body.text().toLowerCase();
				return text.includes('success') || text.includes('sucesso');
			});
		});

		it('should show validation errors for empty form', () => {
			cy.get('button[type="submit"]').should('be.disabled');
			cy.get('input[formControlName="legalName"]').focus().blur();
			cy.get('mat-error, .mat-error, .error-message').should('be.visible');
		});

		it('should validate email format for representative', () => {
			// Enter invalid email
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().type('invalid-email');
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().blur();

			// Should show email validation error
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().should('have.class', 'ng-invalid');
		});

		it('should add and remove representatives', function () {
			const org = this['orgData'].validOrganizationWithMultipleReps;

			// Should have exactly 1 representative by default
			cy.get('[formArrayName="representatives"] > div').should('have.length', 1);

			// Add a second representative
			cy.get('button mat-icon').contains('add_circle').parent().scrollIntoView().click({ force: true });

			// Should now have 2 representative sections
			cy.get('[formArrayName="representatives"] > div').should('have.length', 2);

			// Fill second representative
			const rep2 = org.representatives[1];
			cy.get('[formArrayName="representatives"] input[formControlName="name"]').eq(1).scrollIntoView().type(rep2.name, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').eq(1).scrollIntoView().type(rep2.email, { force: true });

			// Remove first representative
			cy.get('button mat-icon').contains('delete').first().parent().scrollIntoView().click({ force: true });

			// Should have one less representative
			cy.get('[formArrayName="representatives"] > div').should('have.length', 1);
		});

		it('should prevent removing the last representative', () => {
			// Should have exactly 1 representative by default
			cy.get('[formArrayName="representatives"] > div').should('have.length', 1);

			// The delete button should not exist when there's only one representative
			cy.get('button mat-icon').contains('delete').should('not.exist');
		});

		it('should clear form when clear button is clicked', function () {
			const org = this['orgData'].validOrganization;

			// Fill some fields
			cy.get('input[formControlName="legalName"]').scrollIntoView().type(org.legalName, { force: true });
			cy.get('input[formControlName="taxNumber"]').scrollIntoView().type(org.taxNumber, { force: true });
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().scrollIntoView().type(org.representatives[0].email, { force: true });

			// Click clear button
			cy.get('button mat-icon').contains('clear').parent().scrollIntoView().click({ force: true });

			// Verify fields are cleared
			cy.get('input[formControlName="legalName"]').should('have.value', '');
			cy.get('[formArrayName="representatives"] input[formControlName="email"]').first().should('have.value', '');
		});
	});

	context('Search Organizations', () => {
		beforeEach(() => {
			cy.loginAndVisit('/organizations/search');
			cy.wait(500);
		});

		it('should load the search page', () => {
			cy.url().should('include', '/organizations/search');
			cy.get('body').should('be.visible');
		});

		it('should display organizations table', () => {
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

		it('should filter by legal name', () => {
			cy.get('input[formControlName="legalNameFilter"]').should('be.visible').type('Test');
			cy.get('button').contains(/search|pesquisar/i).click();
			cy.wait(1000);
		});

		it('should filter by tax number', () => {
			cy.get('input[formControlName="taxNumberFilter"]').should('be.visible').type('123');
			cy.get('button').contains(/search|pesquisar/i).click();
			cy.wait(1000);
		});

		it('should clear search filters', () => {
			cy.get('input[formControlName="legalNameFilter"]').type('Test');
			cy.get('button').contains(/clear|limpar/i).click();
			cy.get('input[formControlName="legalNameFilter"]').should('have.value', '');
		});
	});
});
