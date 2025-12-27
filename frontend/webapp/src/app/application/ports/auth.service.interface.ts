import { Signal, InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * Authentication service interface for the application layer.
 * This port defines the contract for authentication operations,
 * allowing the application layer to remain independent of specific
 * authentication implementations (OIDC, JWT, etc.).
 */
export interface IAuthenticationService {
  /**
   * Signal indicating whether the user is authenticated
   */
  readonly isAuthenticated: Signal<boolean>;

  /**
   * Signal containing the authenticated user's name
   */
  readonly userName: Signal<string | null>;

  /**
   * Signal containing the authenticated user's email
   */
  readonly userEmail: Signal<string | null>;

  /**
   * Signal containing the authenticated user's ID (CitizenId)
   */
  readonly userId: Signal<string | null>;

  /**
   * Signal containing the user's internal role
   */
  readonly internalRole: Signal<string | null>;

  /**
   * Signal indicating whether the internal role has been loaded
   */
  readonly internalRoleLoaded: Signal<boolean>;

  /**
   * Signal containing the user's Keycloak roles
   */
  readonly keycloakRoles: Signal<string[]>;

  /**
   * Initiates the login process
   */
  login(): void;

  /**
   * Logs out the user and revokes tokens
   */
  logout(): void;

  /**
   * Checks if the user is authenticated
   * @returns Observable that emits true if authenticated, false otherwise
   */
  isAuthenticated$(): Observable<boolean>;

  /**
   * Checks if the user has a specific role
   * @param role The role to check
   * @returns true if the user has the role, false otherwise
   */
  hasRole(role: string): boolean;

  /**
   * Checks if the user has any of the specified roles
   * @param roles Array of roles to check
   * @returns true if the user has at least one of the roles, false otherwise
   */
  hasAnyRole(roles: string[]): boolean;
}

/**
 * Injection token for the IAuthenticationService interface.
 * Use this token when injecting the authentication service.
 */
export const AUTH_SERVICE_TOKEN = new InjectionToken<IAuthenticationService>('IAuthenticationService');
