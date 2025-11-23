/**
 * Smoke Test - Minimal test to verify Cypress works
 * Run this first to diagnose crash issues
 */

describe('Smoke Test - Verify Cypress Works', () => {
	// Prevent any exceptions from failing the test
	beforeEach(() => {
		cy.on('uncaught:exception', () => false);
	});

	it('should run a basic Cypress test', () => {
		cy.log('✅ Cypress is working!');
		expect(true).to.equal(true);
	});

	it('should be able to visit a URL', () => {
		cy.visit('https://example.com', { timeout: 10000 });
		cy.get('h1').should('exist');
		cy.log('✅ Can visit external URLs');
	});

	it('should be able to visit localhost', () => {
		cy.visit('http://localhost:4200', {
			timeout: 30000,
			failOnStatusCode: false // Don't fail if app not running
		});
		cy.wait(1000);
		cy.log('✅ Can visit localhost');
	});
});
