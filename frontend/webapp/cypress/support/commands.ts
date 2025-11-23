/**
 * Custom Cypress Commands for E2E Testing
 * 
 * This file contains custom commands to support e2e testing,
 * particularly for real authentication flows.
 */

/**
 * Custom command to perform real login through OIDC
 * Uses actual credentials to authenticate with the real auth server
 * 
 * @param username - Username (default: 'admin.test')
 * @param password - Password (default: 'test123')
 * @example
 * cy.realLogin('admin.test', 'test123')
 */
Cypress.Commands.add('realLogin', (username: string = 'admin.test', password: string = 'test123') => {
    // Visit the app which will redirect to login
    cy.visit('/');

    // Wait for redirect to auth server and login page to load
    cy.origin('https://vs-gate.dei.isep.ipp.pt:10479', { args: { username, password } }, ({ username, password }) => {
        // Wait for the login form to appear
        cy.get('input[name="username"], input[id="username"]', { timeout: 10000 }).should('be.visible').type(username);
        cy.get('input[name="password"], input[id="password"], input[type="password"]').type(password);

        // Submit the login form
        cy.get('button[type="submit"], input[type="submit"]').click();
    });

    // Wait to be redirected back to the app
    cy.url({ timeout: 15000 }).should('include', 'localhost:4200');

    // Give the auth library time to process the login
    cy.wait(1000);
});

/**
 * Custom command to login and navigate to a specific page
 * 
 * @param url - The URL to visit after login
 * @param username - Username (default: 'admin.test')
 * @param password - Password (default: 'test123')
 * @example
 * cy.loginAndVisit('/vessel-types/create')
 */
Cypress.Commands.add('loginAndVisit', (url: string, username: string = 'admin.test', password: string = 'test123') => {
    // Perform real login
    cy.realLogin(username, password);

    // Navigate to the desired page
    cy.visit(url);

    // Ensure page loaded
    cy.get('body').should('be.visible');
});

/**
 * Custom command to logout (clear auth state)
 */
Cypress.Commands.add('logout', () => {
    cy.window().then((win) => {
        win.sessionStorage.clear();
        win.localStorage.clear();
    });
    cy.visit('/');
});

// ===================================================================
// TypeScript Declarations for Custom Commands
// ===================================================================

declare global {
    namespace Cypress {
        interface Chainable {
            /**
             * Custom command to perform real login with actual credentials
             * @param username - Username (default: 'admin.test')
             * @param password - Password (default: 'test123')
             * @example cy.realLogin('admin.test', 'test123')
             */
            realLogin(username?: string, password?: string): Chainable<void>;

            /**
             * Custom command to login and visit a page in one step
             * @param url - The URL to visit after login
             * @param username - Username (default: 'admin.test')
             * @param password - Password (default: 'test123')
             * @example cy.loginAndVisit('/vessel-types/search')
             */
            loginAndVisit(url: string, username?: string, password?: string): Chainable<void>;

            /**
             * Custom command to clear authentication state
             * @example cy.logout()
             */
            logout(): Chainable<void>;
        }
    }
}

export { };
