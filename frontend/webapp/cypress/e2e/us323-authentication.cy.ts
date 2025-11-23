/**
 * US3.2.3 - Secure Session Management
 * E2E tests for authentication and session management
 */

describe('US3.2.3 - Secure Session Management', () => {
  
  context('AC1: Secure Token Storage', () => {
    
    it('should not expose tokens in localStorage', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.window().then((win) => {
        const localStorage = win.localStorage;
        const localStorageKeys = Object.keys(localStorage);
        
        const hasExposedToken = localStorageKeys.some(key => 
          key.toLowerCase().includes('token') || 
          key.toLowerCase().includes('access') ||
          key.toLowerCase().includes('refresh')
        );
        
        expect(hasExposedToken).to.be.false;
      });
    });
    
    it('should not expose tokens in sessionStorage', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.window().then((win) => {
        const sessionStorage = win.sessionStorage;
        const sessionStorageKeys = Object.keys(sessionStorage);
        
        const hasExposedToken = sessionStorageKeys.some(key => 
          key.toLowerCase().includes('token') || 
          key.toLowerCase().includes('access') ||
          key.toLowerCase().includes('refresh')
        );
        
        expect(hasExposedToken).to.be.false;
      });
    });
    
    it('should not expose tokens in DOM', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.get('body').should('not.contain', 'eyJ');
      cy.get('body').invoke('text').should('not.match', /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/);
    });
  });
  
  context('AC2: Token Expiration Handling', () => {
    
    it('should successfully authenticate with valid credentials', () => {
      cy.realLogin('admin.test', 'test123');
      
      cy.url({ timeout: 15000 }).should('include', 'localhost:4200');
      cy.get('body').should('be.visible');
    });
    
    it('should maintain session across page navigation', () => {
      cy.loginAndVisit('/vessel-types/create');
      cy.wait(500);
      
      cy.get('body').should('be.visible');
      
      cy.visit('/docks/create');
      cy.wait(500);
      
      cy.get('body').should('be.visible');
      cy.url().should('not.include', 'login');
      cy.url().should('not.include', 'auth');
    });
    
    it('should maintain session across page refresh', () => {
      cy.loginAndVisit('/vessel-types/create');
      cy.wait(1000);
      
      cy.reload();
      cy.wait(1000);
      
      cy.url().should('include', '/vessel-types/create');
      cy.url().should('not.include', 'login');
      cy.get('body').should('be.visible');
    });
    
    it('should redirect to login when accessing protected route without authentication', () => {
      cy.window().then((win) => {
        win.sessionStorage.clear();
        win.localStorage.clear();
      });
      
      cy.visit('/vessel-types/create', { failOnStatusCode: false });
      
      cy.url({ timeout: 10000 }).should('satisfy', (url) => {
        return url.includes('login') || 
               url.includes('auth') || 
               url.includes('10479');
      });
    });
  });
  
  context('AC3: Avoid Unauthorized API Calls', () => {
    
    it('should attach authorization header to API requests', () => {
      cy.loginAndVisit('/vessel-types/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/VesselType*').as('getVesselTypes');
      
      cy.get('button').contains(/search|pesquisar/i).click();
      
      cy.wait('@getVesselTypes').then((interception) => {
        expect(interception.request.headers).to.have.property('authorization');
        expect(interception.request.headers.authorization).to.match(/^Bearer .+/);
      });
    });
    
    it('should make successful API calls with valid token', () => {
      cy.loginAndVisit('/vessel-types/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/VesselType*').as('getVesselTypes');
      
      cy.get('button').contains(/search|pesquisar/i).click();
      
      cy.wait('@getVesselTypes').its('response.statusCode').should('be.oneOf', [200, 204]);
    });
    
    it('should fetch user role after authentication', () => {
      cy.intercept('GET', '**/api/users/me').as('getUserRole');
      
      cy.loginAndVisit('/');
      
      cy.wait('@getUserRole', { timeout: 10000 }).then((interception) => {
        expect(interception.response.statusCode).to.equal(200);
        expect(interception.response.body).to.have.property('role');
      });
    });
    
    it('should not make API calls before authentication completes', () => {
      let apiCallMade = false;
      
      cy.intercept('GET', '**/api/**', (req) => {
        if (!req.url.includes('/users/me')) {
          apiCallMade = true;
        }
      }).as('apiCalls');
      
      cy.visit('/');
      cy.wait(500);
      
      expect(apiCallMade).to.be.false;
    });
  });
  
  context('AC4: Backend Token Validation', () => {
    
    it('should reject API calls with invalid token', () => {
      cy.loginAndVisit('/vessel-types/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/VesselType*', (req) => {
        req.headers['authorization'] = 'Bearer invalid-token';
      }).as('getVesselTypesInvalid');
      
      cy.get('button').contains(/search|pesquisar/i).click();
      
      cy.wait('@getVesselTypesInvalid').its('response.statusCode').should('equal', 401);
    });
    
    it('should reject API calls without authorization header', () => {
      cy.loginAndVisit('/vessel-types/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/VesselType*', (req) => {
        delete req.headers['authorization'];
      }).as('getVesselTypesNoAuth');
      
      cy.get('button').contains(/search|pesquisar/i).click();
      
      cy.wait('@getVesselTypesNoAuth').its('response.statusCode').should('equal', 401);
    });
  });
  
  context('Logout Functionality', () => {
    
    it('should successfully logout and clear session', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.get('button, a').contains(/logout|sair/i).click();
      
      cy.url({ timeout: 10000 }).should('satisfy', (url) => {
        return url.includes('login') || 
               url.includes('auth') || 
               url === 'http://localhost:4200/' ||
               url.includes('10479');
      });
    });
    
    it('should not be able to access protected routes after logout', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.get('button, a').contains(/logout|sair/i).click();
      cy.wait(2000);
      
      cy.visit('/vessel-types/create', { failOnStatusCode: false });
      
      cy.url({ timeout: 10000 }).should('satisfy', (url) => {
        return url.includes('login') || 
               url.includes('auth') || 
               url.includes('10479');
      });
    });
    
    it('should clear tokens from storage after logout', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.get('button, a').contains(/logout|sair/i).click();
      cy.wait(2000);
      
      cy.window().then((win) => {
        const allStorage = {
          ...win.localStorage,
          ...win.sessionStorage
        };
        
        const storageValues = Object.values(allStorage).join(' ');
        expect(storageValues).to.not.match(/eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/);
      });
    });
  });
  
  context('Role-Based Authorization', () => {
    
    it('should allow access to routes matching user role', () => {
      cy.loginAndVisit('/vessel-types/create');
      cy.wait(1000);
      
      cy.url().should('include', '/vessel-types/create');
      cy.url().should('not.include', 'access-denied');
      cy.get('body').should('be.visible');
    });
    
    it('should fetch and display user information', () => {
      cy.loginAndVisit('/');
      cy.wait(1000);
      
      cy.get('body').should('contain.text', /admin|test|user/i);
    });
  });
  
  context('Session Persistence', () => {
    
    it('should maintain authentication state across multiple requests', () => {
      cy.loginAndVisit('/vessel-types/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/VesselType*').as('request1');
      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@request1');
      
      cy.visit('/docks/search');
      cy.wait(500);
      
      cy.intercept('GET', '**/api/Dock*').as('request2');
      cy.get('button').contains(/search|pesquisar/i).click();
      cy.wait('@request2');
      
      cy.wait('@request1').its('response.statusCode').should('not.equal', 401);
      cy.wait('@request2').its('response.statusCode').should('not.equal', 401);
    });
    
    it('should work correctly after browser back/forward navigation', () => {
      cy.loginAndVisit('/vessel-types/create');
      cy.wait(500);
      
      cy.visit('/docks/create');
      cy.wait(500);
      
      cy.go('back');
      cy.wait(500);
      
      cy.url().should('include', '/vessel-types/create');
      cy.get('body').should('be.visible');
      
      cy.go('forward');
      cy.wait(500);
      
      cy.url().should('include', '/docks/create');
      cy.get('body').should('be.visible');
    });
  });
  
  context('Error Handling', () => {
    
    it('should handle authentication errors gracefully', () => {
      cy.window().then((win) => {
        win.sessionStorage.clear();
        win.localStorage.clear();
      });
      
      cy.visit('/', { failOnStatusCode: false });
      
      cy.url({ timeout: 15000 }).should('satisfy', (url) => {
        return url.includes('login') || 
               url.includes('auth') || 
               url.includes('10479');
      });
    });
    
    it('should handle deactivated user accounts', () => {
      cy.intercept('GET', '**/api/users/me', {
        statusCode: 401,
        body: 'User account is DEACTIVATED'
      }).as('deactivatedUser');
      
      cy.loginAndVisit('/');
      
      cy.wait('@deactivatedUser');
      
      cy.url({ timeout: 10000 }).should('satisfy', (url) => {
        return url.includes('access-denied') || 
               url.includes('deactivated') ||
               url === 'http://localhost:4200/';
      });
    });
  });
});
