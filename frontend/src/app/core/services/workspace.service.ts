import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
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

  // ── Users ─────────────────────────────────────────────────────────────────
  listUsers(): Observable<WorkspaceUser[]> {
    return this.http.get<WorkspaceUser[]>(`${this.api}/api/users`);
  }

  updateUser(
    id: string,
    payload: { role?: UserRole; enabled?: boolean; status?: string; teamId?: string; displayName?: string }
  ): Observable<WorkspaceUser> {
    return this.http.patch<WorkspaceUser>(`${this.api}/api/users/${id}`, payload);
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/users/${id}`);
  }

  sendPasswordReset(userId: string): Observable<void> {
    return this.http.post<void>(`${this.api}/api/users/${userId}/password-reset`, {});
  }

  adminSignOutUser(userId: string): Observable<void> {
    return this.http.post<void>(`${this.api}/api/users/${userId}/sign-out`, {});
  }

  // ── Invitations ───────────────────────────────────────────────────────────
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

  // ── Organization ──────────────────────────────────────────────────────────
  organization(): Observable<Organization> {
    return this.http.get<Organization>(`${this.api}/api/organization`);
  }

  updateOrganization(payload: Partial<Organization>): Observable<Organization> {
    return this.http.put<Organization>(`${this.api}/api/organization`, payload);
  }

  // ── Policies ──────────────────────────────────────────────────────────────
  getPolicies(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.api}/api/admin/policies`);
  }

  savePolicies(payload: Record<string, unknown>): Observable<void> {
    return this.http.put<void>(`${this.api}/api/admin/policies`, payload);
  }

  // ── API tokens (org-level) ────────────────────────────────────────────────
  listOrgApiKeys(): Observable<ApiTokenRow[]> {
    return this.http.get<ApiTokenRow[]>(`${this.api}/api/admin/api-keys`);
  }

  createOrgApiKey(name: string, scopes: string[], expiryDays: number): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.api}/api/admin/api-keys`, { name, scopes, expiryDays });
  }

  revokeOrgApiKey(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/admin/api-keys/${id}`);
  }

  rotateWebhookSecrets(): Observable<void> {
    return this.http.post<void>(`${this.api}/api/admin/api-keys/rotate-webhook-secrets`, {});
  }

  // ── API tokens (personal) ─────────────────────────────────────────────────
  listTokens(): Observable<ApiTokenRow[]> {
    return this.http.get<ApiTokenRow[]>(`${this.api}/api/api-tokens`);
  }

  listApiTokens(): Observable<ApiTokenRow[]> {
    return this.http.get<ApiTokenRow[]>(`${this.api}/api/me/api-tokens`);
  }

  createApiToken(name: string, expiryDays: number): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.api}/api/me/api-tokens`, { name, expiryDays });
  }

  revokeApiToken(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/me/api-tokens/${id}`);
  }

  createToken(name: string, scope: string, orgKey = true): Observable<ApiTokenRow> {
    return this.http.post<ApiTokenRow>(`${this.api}/api/api-tokens`, { name, scope, orgKey });
  }

  revokeToken(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/api-tokens/${id}`);
  }

  // ── Profile ───────────────────────────────────────────────────────────────
  updateProfile(payload: {
    displayName?: string;
    firstName?: string;
    lastName?: string;
    jobTitle?: string;
    timezone?: string;
    theme?: string;
    avatarUrl?: string;
    defaultLandingPage?: string;
  }): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.api}/api/me`, payload);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/me/password`, { currentPassword, newPassword });
  }

  verifyEmailToken(token: string): Observable<void> {
    return this.http.post<void>(`${this.api}/api/me/verify-email/${token}`, {});
  }

  // ── Sessions ──────────────────────────────────────────────────────────────
  listSessions(): Observable<Array<{ id: string; deviceInfo: string; ipAddress: string; lastActiveAt: string; current: boolean }>> {
    return this.http.get<Array<{ id: string; deviceInfo: string; ipAddress: string; lastActiveAt: string; current: boolean }>>(
      `${this.api}/api/me/sessions`
    );
  }

  revokeSession(sessionId: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/me/sessions/${sessionId}`);
  }

  signOutAllSessions(): Observable<void> {
    return this.http.post<void>(`${this.api}/api/me/sessions/revoke-all`, {});
  }

  // ── Login attempts ────────────────────────────────────────────────────────
  loginAttempts(): Observable<Array<{ id: string; email: string; success: boolean; ipAddress?: string; deviceInfo?: string; createdAt: string }>> {
    return this.http.get<Array<{ id: string; email: string; success: boolean; ipAddress?: string; deviceInfo?: string; createdAt: string }>>(
      `${this.api}/api/login-attempts`
    );
  }

  // ── Connected accounts ────────────────────────────────────────────────────
  getConnectedAccounts(): Observable<{ github?: { provider: string; login: string; avatarUrl?: string; scopes: string[]; tokenStatus: 'valid' | 'expired' | 'revoked'; lastUsedAt?: string } }> {
    return this.http.get<{ github?: { provider: string; login: string; avatarUrl?: string; scopes: string[]; tokenStatus: 'valid' | 'expired' | 'revoked'; lastUsedAt?: string } }>(
      `${this.api}/api/me/connected-accounts`
    );
  }

  unlinkGithub(): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/me/connected-accounts/github`);
  }

  // ── Data & privacy ────────────────────────────────────────────────────────
  requestDataExport(): Observable<void> {
    return this.http.post<void>(`${this.api}/api/me/export`, {});
  }

  deleteAccount(email: string, password: string): Observable<void> {
    return this.http.post<void>(`${this.api}/api/me/delete`, { email, password });
  }

  // ── Admin overview ────────────────────────────────────────────────────────
  adminOverview(): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.api}/api/admin/overview`);
  }

  // ── AI usage ──────────────────────────────────────────────────────────────
  getAiUsage(): Observable<{
    tokensThisMonth: number;
    costThisMonth: number;
    budget: number;
    circuitBreakerState: 'closed' | 'open' | 'half-open';
    promptVersion: string;
    classifierVersion: string;
    dailyUsage: { date: string; cost: number }[];
    byRepository: { repositoryName: string; tokens: number; cost: number }[];
  }> {
    return this.http.get<{
      tokensThisMonth: number;
      costThisMonth: number;
      budget: number;
      circuitBreakerState: 'closed' | 'open' | 'half-open';
      promptVersion: string;
      classifierVersion: string;
      dailyUsage: { date: string; cost: number }[];
      byRepository: { repositoryName: string; tokens: number; cost: number }[];
    }>(`${this.api}/api/admin/ai-usage`);
  }

  setAiBudget(budget: number): Observable<void> {
    return this.http.put<void>(`${this.api}/api/admin/ai-usage/budget`, { budget });
  }

  // ── Security events ───────────────────────────────────────────────────────
  getSecurityEvents(filters: { email?: string; result?: string; from?: string; to?: string }): Observable<Array<{
    id: string;
    userId?: string;
    email?: string;
    eventType: string;
    success: boolean;
    ipAddress?: string;
    userAgent?: string;
    deviceInfo?: string;
    reason?: string;
    createdAt: string;
  }>> {
    const params: Record<string, string> = {};
    if (filters.email) params['email'] = filters.email;
    if (filters.result && filters.result !== 'All') params['result'] = filters.result;
    if (filters.from) params['from'] = new Date(filters.from).toISOString();
    if (filters.to) params['to'] = new Date(filters.to).toISOString();
    return this.http.get<Array<{
      id: string;
      userId?: string;
      email?: string;
      eventType: string;
      success: boolean;
      ipAddress?: string;
      userAgent?: string;
      deviceInfo?: string;
      reason?: string;
      createdAt: string;
    }>>(`${this.api}/api/security/events`, { params });
  }

  // ── System health ─────────────────────────────────────────────────────────
  getSystemHealth(): Observable<Array<{
    name: string;
    icon: string;
    status: 'green' | 'amber' | 'red';
    detail: string;
    lastChecked: string;
  }>> {
    return this.http.get<Array<{
      name: string;
      icon: string;
      status: 'green' | 'amber' | 'red';
      detail: string;
      lastChecked: string;
    }>>(`${this.api}/api/admin/system-health`);
  }

  // ── Teams ─────────────────────────────────────────────────────────────────
  teamMembers(teamId: string): Observable<WorkspaceUser[]> {
    return this.http.get<WorkspaceUser[]>(`${this.api}/api/teams/${teamId}/members`);
  }
}
