import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, of, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenResponse, UserProfile, UserRole } from '../models';

const REFRESH_KEY = 'codelens_refresh';
const PROFILE_KEY = 'codelens_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = environment.apiBaseUrl;

  private accessToken: string | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  readonly profile = signal<UserProfile | null>(this.readStoredProfile());
  readonly isAuthenticated = computed(() => !!this.profile());
  readonly role = computed<UserRole | null>(() => this.profile()?.role ?? null);

  private lockoutUntil = 0;
  readonly lockoutRemaining = signal(0);
  private lockoutInterval: ReturnType<typeof setInterval> | null = null;

  getAccessToken(): string | null {
    // Check in-memory token first
    if (this.accessToken) {
      return this.accessToken;
    }
    // Fall back to localStorage (for OAuth login persistence)
    return localStorage.getItem('access_token');
  }

  register(payload: {
    organizationName: string;
    displayName: string;
    email: string;
    password: string;
  }): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.api}/api/auth/register`, payload).pipe(
      tap((res) => this.applyTokens(res))
    );
  }

  peekInvitation(token: string): Observable<{
    email: string;
    role: UserRole;
    organization: string;
    expiresAt: string;
  }> {
    return this.http.get<{ email: string; role: UserRole; organization: string; expiresAt: string }>(
      `${this.api}/api/auth/invitations/${token}`
    );
  }

  acceptInvitation(token: string, displayName: string, password: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.api}/api/auth/accept-invitation`, { token, displayName, password })
      .pipe(tap((res) => this.applyTokens(res)));
  }

  login(email: string, password: string): Observable<TokenResponse> {
    if (Date.now() < this.lockoutUntil) {
      return throwError(() => ({ status: 429, message: 'Account temporarily locked' }));
    }
    return this.http
      .post<TokenResponse>(`${this.api}/api/auth/login`, { email, password })
      .pipe(
        tap((res) => this.applyTokens(res)),
        catchError((err) => {
          if (err?.status === 429 || err?.error?.message?.includes?.('locked')) {
            this.startLockout(60);
          }
          return throwError(() => err);
        })
      );
  }

  refresh(): Observable<TokenResponse | null> {
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken && !environment.useHttpOnlyCookies) {
      return of(null);
    }
    return this.http
      .post<TokenResponse>(`${this.api}/api/auth/refresh`, { refreshToken: refreshToken ?? '' })
      .pipe(
        tap((res) => this.applyTokens(res)),
        catchError(() => {
          this.clearSession();
          return of(null);
        })
      );
  }

  logout(redirectMessage?: string): void {
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      this.http.post(`${this.api}/api/auth/logout`, { refreshToken }).subscribe({
        error: () => undefined,
      });
    }
    this.clearSession();
    void this.router.navigate(['/login'], {
      queryParams: redirectMessage ? { reason: redirectMessage } : {},
    });
  }

  loadMe(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.api}/api/me`).pipe(
      tap((profile) => {
        this.profile.set(profile);
        sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      })
    );
  }

  oauthLoginUrl(provider: 'github' | 'gitlab'): string {
    return `${this.api}/api/auth/oauth/${provider}/login`;
  }

  requestPasswordReset(email: string): Observable<{ message: string }> {
    // Backend password-reset is Phase-aligned; keep UX ready.
    return this.http
      .post<{ message: string }>(`${this.api}/api/auth/forgot-password`, { email })
      .pipe(
        catchError(() =>
          of({ message: 'If an account exists for that email, a reset link has been sent.' })
        )
      );
  }

  resetPassword(token: string, password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/auth/reset-password`, { token, password });
  }

  verifyMfa(code: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.api}/api/auth/mfa/verify`, { code })
      .pipe(tap((res) => this.applyTokens(res)));
  }

  authLockout() {
    return this.lockoutRemaining;
  }

  hasRole(...roles: UserRole[]): boolean {
    const current = this.role();
    return !!current && roles.includes(current);
  }

  restoreSession(): Observable<boolean> {
    if (this.accessToken && this.profile()) {
      return of(true);
    }
    return this.refresh().pipe(
      map((tokens) => !!tokens),
      catchError(() => of(false))
    );
  }

  private applyTokens(res: TokenResponse): void {
    this.accessToken = res.accessToken;
    if (!environment.useHttpOnlyCookies) {
      sessionStorage.setItem(REFRESH_KEY, res.refreshToken);
    }
    const profile: UserProfile = {
      id: '',
      email: res.email,
      displayName: res.displayName,
      role: res.role,
      teamId: '',
      teamName: '',
    };
    this.profile.set(profile);
    sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    this.scheduleRefresh(res.expiresIn);
    this.loadMe().subscribe({ error: () => undefined });
  }

  private scheduleRefresh(expiresInSeconds: number): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    const delayMs = Math.max((expiresInSeconds - 60) * 1000, 30_000);
    this.refreshTimer = setTimeout(() => {
      this.refresh().subscribe();
    }, delayMs);
  }

  private clearSession(): void {
    this.accessToken = null;
    this.profile.set(null);
    sessionStorage.removeItem(REFRESH_KEY);
    sessionStorage.removeItem(PROFILE_KEY);
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private readStoredProfile(): UserProfile | null {
    try {
      const raw = sessionStorage.getItem(PROFILE_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }

  private startLockout(seconds: number): void {
    this.lockoutUntil = Date.now() + seconds * 1000;
    this.lockoutRemaining.set(seconds);
    if (this.lockoutInterval) {
      clearInterval(this.lockoutInterval);
    }
    this.lockoutInterval = setInterval(() => {
      const left = Math.max(0, Math.ceil((this.lockoutUntil - Date.now()) / 1000));
      this.lockoutRemaining.set(left);
      if (left <= 0 && this.lockoutInterval) {
        clearInterval(this.lockoutInterval);
        this.lockoutInterval = null;
      }
    }, 1000);
  }
}
