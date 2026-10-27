import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserProfile, UserRole } from '../models';

export interface WorkspaceUser extends UserProfile {
  status: string;
  enabled: boolean;
  jobTitle?: string;
  lastActiveAt?: string;
  createdAt?: string;
}

export interface Invitation {
  id: string;
  email: string;
  role: UserRole;
  status: string;
  expiresAt: string;
  createdAt: string;
  inviteUrl?: string;
}

export interface Organization {
  id: string;
  name: string;
  logoUrl?: string;
  contactEmail?: string;
  idleTimeoutMinutes: number;
  minPasswordLength: number;
  defaultPassThreshold: number;
  defaultBlockThreshold: number;
  aiReviewDefault: boolean;
  monthlyAiBudgetUsd?: number;
}

export interface ApiTokenRow {
  id: string;
  name: string;
  prefix: string;
  scopes: string;
  scope?: string;
  orgKey: boolean;
  createdAt: string;
  revokedAt?: string | null;
  token?: string;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  listUsers(): Observable<WorkspaceUser[]> {
    return this.http.get<WorkspaceUser[]>(`${this.api}/api/users`);
  }

  updateUser(
    id: string,
    payload: { role?: UserRole; enabled?: boolean; status?: string; teamId?: string; displayName?: string }
  ): Observable<WorkspaceUser> {
    return this.http.patch<WorkspaceUser>(`${this.api}/api/users/${id}`, payload);
  }

  invite(email: string, role: UserRole, message?: string): Observable<Invitation> {
    return this.http.post<Invitation>(`${this.api}/api/invitations`, { email, role, message });
  }

  listInvitations(): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.api}/api/invitations`);
  }

  resendInvitation(id: string): Observable<Invitation> {
    return this.http.post<Invitation>(`${this.api}/api/invitations/${id}/resend`, {});
  }

  revokeInvitation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/invitations/${id}`);
  }

  organization(): Observable<Organization> {
    return this.http.get<Organization>(`${this.api}/api/organization`);
  }

  updateOrganization(payload: Partial<Organization>): Observable<Organization> {
    return this.http.put<Organization>(`${this.api}/api/organization`, payload);
  }

  listTokens(): Observable<ApiTokenRow[]> {
    return this.http.get<ApiTokenRow[]>(`${this.api}/api/api-tokens`);
  }

  createToken(name: string, scope: string, orgKey = true): Observable<ApiTokenRow> {
    return this.http.post<ApiTokenRow>(`${this.api}/api/api-tokens`, { name, scope, orgKey });
  }

  revokeToken(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/api-tokens/${id}`);
  }

  updateProfile(payload: {
    displayName?: string;
    jobTitle?: string;
    timezone?: string;
    theme?: string;
    defaultLandingPage?: string;
  }): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.api}/api/me`, payload);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/me/password`, { currentPassword, newPassword });
  }

  loginAttempts(): Observable<Array<{ id: string; email: string; success: boolean; ipAddress?: string; createdAt: string }>> {
    return this.http.get<Array<{ id: string; email: string; success: boolean; ipAddress?: string; createdAt: string }>>(
      `${this.api}/api/login-attempts`
    );
  }
}
