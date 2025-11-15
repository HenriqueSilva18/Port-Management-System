/**
 * User Entity
 * Represents a user in the port management system
 * Contains business logic for user management and role assignment
 */
export class User {
  constructor(
    public readonly id: string,
    public name: string,
    public email: string,
    public readonly roles: string[] = []
  ) {
    // Validation
    if (!id || id.trim().length === 0) {
      throw new Error('User ID cannot be empty');
    }
    if (!name || name.trim().length === 0) {
      throw new Error('User name cannot be empty');
    }
    if (!email || email.trim().length === 0) {
      throw new Error('User email cannot be empty');
    }
    if (!this.isValidEmail(email)) {
      throw new Error('User email must be a valid email address');
    }
    if (!roles) {
      throw new Error('Roles array cannot be null or undefined');
    }
  }

  /**
   * Validate email format
   * @param email The email to validate
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Add a role to the user
   * @param role The role to add
   */
  addRole(role: string): void {
    if (!role || role.trim().length === 0) {
      throw new Error('Role cannot be empty');
    }
    if (this.hasRole(role)) {
      throw new Error(`User already has role: ${role}`);
    }
    this.roles.push(role);
  }

  /**
   * Remove a role from the user
   * @param role The role to remove
   */
  removeRole(role: string): void {
    if (!role || role.trim().length === 0) {
      throw new Error('Role cannot be empty');
    }
    const index = this.roles.indexOf(role);
    if (index === -1) {
      throw new Error(`User does not have role: ${role}`);
    }
    this.roles.splice(index, 1);
  }

  /**
   * Check if the user has a specific role
   * @param role The role to check
   */
  hasRole(role: string): boolean {
    if (!role || role.trim().length === 0) {
      return false;
    }
    return this.roles.includes(role);
  }

  /**
   * Check if the user has any of the specified roles
   * @param roles The roles to check
   */
  hasAnyRole(roles: string[]): boolean {
    if (!roles || roles.length === 0) {
      return false;
    }
    return roles.some(role => this.hasRole(role));
  }

  /**
   * Check if the user has all of the specified roles
   * @param roles The roles to check
   */
  hasAllRoles(roles: string[]): boolean {
    if (!roles || roles.length === 0) {
      return true;
    }
    return roles.every(role => this.hasRole(role));
  }

  /**
   * Update the user's name
   * @param newName The new name for the user
   */
  updateName(newName: string): void {
    if (!newName || newName.trim().length === 0) {
      throw new Error('User name cannot be empty');
    }
    this.name = newName;
  }

  /**
   * Update the user's email
   * @param newEmail The new email for the user
   */
  updateEmail(newEmail: string): void {
    if (!newEmail || newEmail.trim().length === 0) {
      throw new Error('User email cannot be empty');
    }
    if (!this.isValidEmail(newEmail)) {
      throw new Error('User email must be a valid email address');
    }
    this.email = newEmail;
  }

  equals(other: User): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  toString(): string {
    return `${this.name} (${this.email}) - Roles: ${this.roles.join(', ') || 'None'}`;
  }
}
