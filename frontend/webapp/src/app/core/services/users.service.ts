import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  createdAt?: string;
}

export interface UserUpdateDto {
  name?: string;
  email?: string;
  role?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Get all users (admin only)
   */
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.config.rootUrl}/api/users`);
  }

  /**
   * Get user by ID
   */
  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${this.config.rootUrl}/api/users/${id}`);
  }

  /**
   * Get current user info
   */
  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.config.rootUrl}/api/users/me`);
  }

  /**
   * Update user
   */
  updateUser(id: string, data: UserUpdateDto): Observable<User> {
    return this.http.put<User>(`${this.config.rootUrl}/api/users/${id}`, data);
  }

  /**
   * Delete user
   */
  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.config.rootUrl}/api/users/${id}`);
  }

  /**
   * Search users by criteria
   */
  searchUsers(params: {
    name?: string;
    email?: string;
    role?: string;
    status?: string;
  }): Observable<User[]> {
    return this.http.get<User[]>(`${this.config.rootUrl}/api/users/search`, { params });
  }

  /**
   * Activate a deactivated user
   */
  activateUser(id: string): Observable<User> {
    return this.http.patch<User>(`${this.config.rootUrl}/api/users/${id}/activate`, {});
  }

  /**
   * Deactivate a user
   */
  deactivateUser(id: string): Observable<User> {
    return this.http.patch<User>(`${this.config.rootUrl}/api/users/${id}/deactivate`, {});
  }

  /**
   * Create a new user (admin only)
   */
  createUser(data: { email: string; name: string; role: string }): Observable<User> {
    return this.http.post<User>(`${this.config.rootUrl}/api/users`, data);
  }

  /**
   * Activate user with token (public endpoint)
   */
  activateUserWithToken(token: string): Observable<{ message: string; user: User }> {
    return this.http.post<{ message: string; user: User }>(`${this.config.rootUrl}/api/users/activate`, { token });
  }

  /**
   * Resend activation email to a user
   */
  async resendActivationEmail(email: string): Promise<void> {
    await this.http.post<void>(`${this.config.rootUrl}/api/users/resend-activation`, { email }).toPromise();
  }
}
