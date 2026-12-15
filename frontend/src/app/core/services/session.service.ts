import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UserSession {
  id: string;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  ipAddress: string;
  lastActivityAt: string;
  createdAt: string;
  isCurrent: boolean;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  /**
   * Get all active sessions for the current user
   */
  getSessions(): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${this.api}/api/sessions`);
  }

  /**
   * Logout a specific session by ID
   */
  logoutSession(sessionId: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/sessions/${sessionId}/logout`, {});
  }

  /**
   * Logout all other sessions (keep current active)
   */
  logoutAllOtherSessions(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/sessions/logout-others`, {});
  }
}
