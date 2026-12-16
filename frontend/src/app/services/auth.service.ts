import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  email: string;
  role: string;
  displayName: string;
}

export interface OAuthResponse {
  redirectUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8080/api/auth';
  private currentUserSubject = new BehaviorSubject<any>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadCurrentUser();
  }

  /**
   * Email/Password login
   */
  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, {
      email,
      password
    }).pipe(
      tap(response => {
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
        this.currentUserSubject.next({
          email: response.email,
          displayName: response.displayName,
          role: response.role
        });
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Get OAuth login redirect URL for a provider (GitHub, GitLab, Google)
   */
  getOAuthLoginUrl(provider: string): Observable<OAuthResponse> {
    return this.http.get<OAuthResponse>(`${this.apiUrl}/oauth/${provider}/login`).pipe(
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Handle OAuth callback (called after user redirects back from OAuth provider)
   */
  handleOAuthCallback(provider: string, code: string, state: string): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(
      `${this.apiUrl}/oauth/${provider}/callback`,
      {
        params: { code, state }
      }
    ).pipe(
      tap(response => {
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
        this.currentUserSubject.next({
          email: response.email,
          displayName: response.displayName,
          role: response.role
        });
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Register new user
   */
  register(organizationName: string, displayName: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, {
      organizationName,
      displayName,
      email,
      password
    }).pipe(
      tap(response => {
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
        this.currentUserSubject.next({
          email: response.email,
          displayName: response.displayName,
          role: response.role
        });
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Refresh access token
   */
  refreshToken(): Observable<AuthResponse> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }

    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, {
      refreshToken
    }).pipe(
      tap(response => {
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Logout user
   */
  logout(): Observable<void> {
    const refreshToken = localStorage.getItem('refresh_token');
    
    return this.http.post<void>(`${this.apiUrl}/logout`, {
      refreshToken
    }).pipe(
      tap(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        this.currentUserSubject.next(null);
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Forgot password request
   */
  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Reset password with token
   */
  resetPassword(token: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, {
      token,
      password
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Get invitation details (team name, role, invited by, etc.)
   */
  getInvitationDetails(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/invitations/${token}`).pipe(
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Accept team invitation with email/password
   */
  acceptInvitation(token: string, displayName: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/accept-invitation`, {
      token,
      displayName,
      password
    }).pipe(
      tap(response => {
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
        this.currentUserSubject.next({
          email: response.email,
          displayName: response.displayName,
          role: response.role
        });
      }),
      catchError(error => this.handleError(error))
    );
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  }

  /**
   * Get access token
   */
  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * Get refresh token
   */
  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  /**
   * Get current user
   */
  getCurrentUser(): any {
    return this.currentUserSubject.value;
  }

  /**
   * Load current user from localStorage or fetch from server
   */
  private loadCurrentUser(): void {
    const user = localStorage.getItem('current_user');
    if (user) {
      this.currentUserSubject.next(JSON.parse(user));
    }
  }

  /**
   * Handle HTTP errors
   */
  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Server-side error
      errorMessage = error.error?.message || error.statusText || 'Server error';
    }

    console.error('Auth service error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
