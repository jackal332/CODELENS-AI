import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface MFASetup {
  id: string;
  method: 'email' | 'phone';
  enabled: boolean;
  createdAt: string;
  verifiedAt?: string;
}

export interface MFAVerifyRequest {
  code: string;
  method: 'email' | 'phone';
}

export interface MFAStatus {
  emailEnabled: boolean;
  phoneEnabled: boolean;
  lastVerifiedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class MfaService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  /**
   * Get current MFA status for user
   */
  getMFAStatus(): Observable<MFAStatus> {
    return this.http.get<MFAStatus>(`${this.api}/api/mfa/status`);
  }

  /**
   * Setup email MFA
   * Sends a verification email to the user
   */
  setupEmailMFA(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/mfa/setup/email`, {});
  }

  /**
   * Verify email MFA setup
   * User must provide the code sent to their email
   */
  verifyEmailMFA(code: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/mfa/verify/email`, { code });
  }

  /**
   * Disable a specific MFA method
   */
  disableMFA(method: 'email' | 'phone'): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/mfa/disable/${method}`, {});
  }

  /**
   * Setup phone MFA
   * Sends an OTP to the user's phone
   */
  setupPhoneMFA(phoneNumber: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/mfa/setup/phone`, { phoneNumber });
  }

  /**
   * Verify phone MFA setup
   * User must provide the OTP sent to their phone
   */
  verifyPhoneMFA(code: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/api/mfa/verify/phone`, { code });
  }
}
