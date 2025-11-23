/**
 * E2E Tests for Notifications Feature
 */

describe('Notifications - E2E Tests', () => {
	beforeEach(() => {
		cy.intercept('POST', '**/apication').as('createNotification');
		cy.intercept('GET', '**/api/Notification*').as('listNotifications');
	});

	context('Create Notification', () => {
		beforeEach(() => {
			cy.fixture('notifications').as('notificationData');
			cy.loginAndVisit('/notifications/create');
			cy.wait(500);
		});

		it('should load the create page', () => {
			cy.url().should('include', '/notifications/create');
			cy.get('body').should('be.visible');
		});



		it('should show validation errors for empty form', () => {
			cy.get('button[type="submit"]').should('be.disabled');
			cy.get('input[formControlName="vesselIMO"]').focus().blur();
			cy.get('mat-error, .mat-error, .error-message').should('be.visible');
		});
	});

	context('Search Notifications', () => {
		beforeEach(() => {
			cy.loginAndVisit('/notifications/search');
			cy.wait(500);
		});

		it('should load the search page', () => {
			cy.url().should('include', '/notifications/search');
			cy.get('body').should('be.visible');
		});

		it('should display notifications table or list', () => {
			cy.wait(1000);
			cy.get('body').then(($body) => {
				const hasTable = $body.find('table, mat-table').length > 0;
				const hasList = $body.find('.list, mat-list').length > 0;
				const hasCards = $body.find('.card, mat-card').length > 0;
				expect(hasTable || hasList || hasCards).to.be.true;
			});
		});
	});

	context('Review Notifications', () => {
		beforeEach(() => {
			cy.loginAndVisit('/notifications/review');
			cy.wait(500);
		});

		it('should load the review page', () => {
			cy.url().should('include', '/notifications/review');
			cy.get('body').should('be.visible');
		});
	});
});
