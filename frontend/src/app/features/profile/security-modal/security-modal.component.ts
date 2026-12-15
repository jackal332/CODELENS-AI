import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { SessionService, UserSession } from '../../../core/services/session.service';
import { MfaService, MFAStatus } from '../../../core/services/mfa.service';
import { MfaSetupModalComponent } from '../mfa-setup-modal/mfa-setup-modal.component';

@Component({
  selector: 'app-security-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <div class="security-modal-container">
      <!-- Header -->
      <div class="modal-header">
        <div class="header-top">
          <div class="icon-circle">
            <mat-icon class="modal-icon">{{ data.icon }}</mat-icon>
          </div>
          <div class="header-text">
            <h2 class="modal-title">{{ data.title }}</h2>
            <p class="modal-description">{{ getDescription() }}</p>
          </div>
          <button mat-icon-button (click)="onClose()" class="close-btn">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="modal-body">
        <!-- Password Change Form -->
        @if (data.icon === 'vpn_key') {
          <form [formGroup]="passwordForm" (ngSubmit)="onSavePassword()" class="password-form">
            <mat-form-field appearance="outline" class="form-field-full">
              <mat-label>Current Password</mat-label>
              <input 
                matInput 
                [type]="showCurrentPassword ? 'text' : 'password'" 
                formControlName="currentPassword"
                required
              />
              <mat-icon matPrefix>lock</mat-icon>
              <button 
                mat-icon-button 
                matSuffix 
                type="button"
                (click)="togglePasswordVisibility('current')"
                class="visibility-toggle"
              >
                <mat-icon>{{ showCurrentPassword ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>
              <mat-error *ngIf="passwordForm.get('currentPassword')?.hasError('required')">
                Current password is required
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field-full">
              <mat-label>New Password</mat-label>
              <input 
                matInput 
                [type]="showNewPassword ? 'text' : 'password'" 
                formControlName="newPassword"
                required
              />
              <mat-icon matPrefix>lock_outline</mat-icon>
              <button 
                mat-icon-button 
                matSuffix 
                type="button"
                (click)="togglePasswordVisibility('new')"
                class="visibility-toggle"
              >
                <mat-icon>{{ showNewPassword ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>
              <mat-error *ngIf="passwordForm.get('newPassword')?.hasError('required')">
                New password is required
              </mat-error>
              <mat-error *ngIf="passwordForm.get('newPassword')?.hasError('minlength')">
                Password must be at least 8 characters
              </mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="form-field-full">
              <mat-label>Confirm Password</mat-label>
              <input 
                matInput 
                [type]="showConfirmPassword ? 'text' : 'password'" 
                formControlName="confirmPassword"
                required
              />
              <mat-icon matPrefix>lock_outline</mat-icon>
              <button 
                mat-icon-button 
                matSuffix 
                type="button"
                (click)="togglePasswordVisibility('confirm')"
                class="visibility-toggle"
              >
                <mat-icon>{{ showConfirmPassword ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>
              <mat-error *ngIf="passwordForm.get('confirmPassword')?.hasError('required')">
                Please confirm your password
              </mat-error>
            </mat-form-field>

            <div class="form-actions">
              <button 
                mat-flat-button 
                color="accent" 
                type="submit" 
                class="btn-primary"
                [disabled]="passwordForm.invalid || isUpdating"
              >
                <mat-icon>{{ isUpdating ? 'hourglass_empty' : 'check' }}</mat-icon>
                {{ isUpdating ? 'Updating...' : 'Update Password' }}
              </button>
              <button mat-stroked-button type="button" (click)="onClose()" class="btn-secondary">
                <mat-icon>close</mat-icon>
                Cancel
              </button>
            </div>
          </form>
        }

        <!-- 2FA Content -->
        @if (data.icon === 'security') {
          <div class="modal-content">
            @if (mfaLoading) {
              <div class="loading-state">
                <mat-icon>hourglass_empty</mat-icon>
                <p>Loading 2FA status...</p>
              </div>
            } @else {
              <div class="info-box">
                <mat-icon class="info-icon">info</mat-icon>
                <div>
                  <p class="info-title">Two-Factor Authentication</p>
                  <p class="info-text">Add an extra layer of security to your account. You'll need to provide a code from email or SMS in addition to your password when logging in.</p>
                </div>
              </div>

              @if (mfaStatus?.emailEnabled || mfaStatus?.phoneEnabled) {
                <div class="status-box enabled">
                  <mat-icon class="status-icon">check_circle</mat-icon>
                  <div>
                    <p class="status-title">2FA is Enabled</p>
                    <p class="status-text">
                      @if (mfaStatus?.emailEnabled) {
                        <span>Email verification active</span>
                      }
                      @if (mfaStatus?.phoneEnabled) {
                        @if (mfaStatus?.emailEnabled) {
                          <span> • </span>
                        }
                        <span>Phone verification active</span>
                      }
                    </p>
                  </div>
                </div>
              } @else {
                <div class="status-box disabled">
                  <mat-icon class="status-icon">warning</mat-icon>
                  <div>
                    <p class="status-title">2FA is Disabled</p>
                    <p class="status-text">Your account is not protected with 2FA</p>
                  </div>
                </div>
              }

              <div class="form-actions">
                <button 
                  mat-flat-button 
                  color="accent" 
                  class="btn-primary"
                  (click)="onOpenFullTFA()"
                >
                  <mat-icon>security</mat-icon>
                  {{ (mfaStatus?.emailEnabled || mfaStatus?.phoneEnabled) ? 'Manage 2FA' : 'Enable 2FA' }}
                </button>
                <button mat-stroked-button type="button" (click)="onClose()" class="btn-secondary">
                  <mat-icon>close</mat-icon>
                  Close
                </button>
              </div>
            }
          </div>
        }

        <!-- Sessions Content -->
        @if (data.icon === 'devices') {
          <div class="modal-content">
            @if (isLoadingSessions) {
              <div class="loading-state">
                <mat-icon class="loading-spinner">hourglass_empty</mat-icon>
                <p>Loading sessions...</p>
              </div>
            } @else if (sessions.length === 0) {
              <div class="empty-state">
                <mat-icon>devices</mat-icon>
                <p>No active sessions found</p>
              </div>
            } @else {
              <div class="sessions-list">
                @for (session of sessions; track session.id) {
                  <div class="session-item">
                    <div class="session-info">
                      <div class="session-device">
                        <mat-icon class="device-icon">{{ getDeviceIcon(session.deviceType) }}</mat-icon>
                        <div class="device-info">
                          <strong>{{ session.deviceName }}</strong>
                          <p>{{ session.browser }} on {{ session.os }}</p>
                          <p class="ip-address">{{ session.ipAddress }}</p>
                          <p class="last-active">Last active: {{ formatDate(session.lastActivityAt) }}</p>
                          @if (session.isCurrent) {
                            <span class="active-badge">Current Device</span>
                          }
                        </div>
                      </div>
                    </div>
                    <button 
                      mat-icon-button 
                      class="logout-btn" 
                      [color]="session.isCurrent ? 'default' : 'warn'"
                      [disabled]="session.isCurrent"
                      (click)="onLogoutSession(session)"
                    >
                      <mat-icon>logout</mat-icon>
                    </button>
                  </div>
                }
              </div>
            }

            <div class="form-actions">
              <button 
                mat-stroked-button 
                color="warn" 
                class="btn-danger"
                (click)="onLogoutAllOthers()"
                [disabled]="sessions.length <= 1"
              >
                <mat-icon>logout</mat-icon>
                Logout All Other Sessions
              </button>
              <button mat-stroked-button type="button" (click)="onClose()" class="btn-secondary">
                <mat-icon>close</mat-icon>
                Close
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .security-modal-container {
      display: flex;
      flex-direction: column;
      min-height: 100%;
      background: white;
    }

    /* Header */
    .modal-header {
      background: linear-gradient(135deg, #f0fdf4 0%, #f8f9fa 100%);
      border-bottom: 2px solid #22c55e;
      padding: 2rem;
    }

    .header-top {
      display: flex;
      align-items: flex-start;
      gap: 1.5rem;
    }

    .icon-circle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 50px;
      height: 50px;
      border-radius: 12px;
      background: white;
      box-shadow: 0 2px 8px rgba(34, 197, 94, 0.15);
      flex-shrink: 0;
    }

    .modal-icon {
      color: #22c55e;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-text {
      flex: 1;
    }

    .modal-title {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
      color: #1a1a1a;
    }

    .modal-description {
      font-size: 0.9rem;
      color: #666;
      margin: 0.5rem 0 0 0;
    }

    .close-btn {
      color: #999;
      align-self: flex-start;
    }

    .close-btn:hover {
      color: #1a1a1a;
    }

    /* Body */
    .modal-body {
      flex: 1;
      padding: 2rem;
      overflow-y: auto;
    }

    /* Password Form */
    .password-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .form-field-full {
      width: 100%;
    }

    .form-field-full ::ng-deep .mat-mdc-form-field {
      width: 100%;
    }

    .form-field-full ::ng-deep .mdc-text-field {
      background: white;
    }

    .visibility-toggle {
      color: #999 !important;
    }

    .visibility-toggle:hover {
      color: #22c55e !important;
    }

    /* Content */
    .modal-content {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Info Box */
    .info-box {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      background: #f0fdf4;
      border-left: 4px solid #22c55e;
      border-radius: 8px;
    }

    .info-icon {
      color: #22c55e;
      font-size: 24px;
      width: 24px;
      height: 24px;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .info-title {
      font-size: 1rem;
      font-weight: 600;
      color: #1a1a1a;
      margin: 0 0 0.5rem 0;
    }

    .info-text {
      font-size: 0.9rem;
      color: #666;
      margin: 0;
      line-height: 1.5;
    }

    /* Status Box */
    .status-box {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      border-radius: 8px;
      border: 2px solid;
      align-items: flex-start;
    }

    .status-box.enabled {
      background: #f0fdf4;
      border-color: #22c55e;
    }

    .status-box.disabled {
      background: #fef2f2;
      border-color: #fca5a5;
    }

    .status-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
    }

    .status-box.enabled .status-icon {
      color: #22c55e;
    }

    .status-box.disabled .status-icon {
      color: #f87171;
    }

    .status-title {
      font-size: 1rem;
      font-weight: 600;
      margin: 0 0 0.3rem 0;
      color: #1a1a1a;
    }

    .status-text {
      font-size: 0.85rem;
      margin: 0;
    }

    .status-box.enabled .status-text {
      color: #15803d;
    }

    .status-box.disabled .status-text {
      color: #991b1b;
    }

    /* Loading State in Modal */
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      text-align: center;
      color: #999;
    }

    .loading-state mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #ccc;
      margin-bottom: 1rem;
      animation: spin 2s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Sessions */
    .sessions-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .session-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      background: #f8f9fa;
      border-radius: 8px;
      border: 1px solid #e8e8e8;
      transition: all 0.2s ease;
    }

    .session-item:hover {
      border-color: #22c55e;
      background: #f9fefb;
    }

    .session-info {
      flex: 1;
    }

    .session-device {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
    }

    .device-icon {
      color: #22c55e;
      font-size: 32px;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
    }

    .device-info {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .device-info strong {
      color: #1a1a1a;
      font-size: 0.95rem;
    }

    .device-info p {
      font-size: 0.85rem;
      color: #999;
      margin: 0;
    }

    .ip-address {
      font-size: 0.75rem;
      color: #bbb;
      margin: 0.2rem 0 0 0;
    }

    .last-active {
      font-size: 0.8rem;
      color: #999;
      margin: 0.2rem 0 0 0;
    }

    .active-badge {
      display: inline-block;
      background: #dcfce7;
      color: #15803d;
      padding: 0.3rem 0.6rem;
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      margin-top: 0.3rem;
    }

    .logout-btn {
      color: #999;
    }

    .logout-btn:not(:disabled):hover {
      color: #d32f2f;
    }

    .logout-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Loading and Empty States */
    .loading-state,
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 2rem;
      text-align: center;
      color: #999;
    }

    .loading-state mat-icon,
    .empty-state mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #ccc;
      margin-bottom: 1rem;
    }

    .loading-spinner {
      animation: spin 2s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .loading-state p,
    .empty-state p {
      margin: 0;
      font-size: 0.95rem;
    }

    /* Form Actions */
    .form-actions {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      padding-top: 1rem;
      border-top: 1px solid #e8e8e8;
    }

    .btn-primary {
      display: flex !important;
      align-items: center;
      gap: 0.5rem;
      background: #22c55e !important;
      color: white !important;
      flex: 1;
      min-width: 150px;
      justify-content: center;
    }

    .btn-primary:hover:not(:disabled) {
      background: #16a34a !important;
    }

    .btn-primary:disabled {
      background: #d1d5db !important;
      cursor: not-allowed;
    }

    .btn-secondary {
      display: flex !important;
      align-items: center;
      gap: 0.5rem;
      flex: 1;
      min-width: 120px;
      justify-content: center;
    }

    .btn-danger {
      display: flex !important;
      align-items: center;
      gap: 0.5rem;
      flex: 1;
      min-width: 150px;
      justify-content: center;
    }

    /* Icons in Buttons */
    .btn-primary mat-icon,
    .btn-secondary mat-icon,
    .btn-danger mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }

    /* Responsive */
    @media (max-width: 600px) {
      .modal-header {
        padding: 1.5rem;
      }

      .header-top {
        gap: 1rem;
      }

      .modal-body {
        padding: 1.5rem;
      }

      .modal-title {
        font-size: 1.2rem;
      }

      .form-actions {
        flex-direction: column;
      }

      .btn-primary,
      .btn-secondary,
      .btn-danger {
        min-width: unset;
      }
    }
  `],
})
export class SecurityModalComponent implements OnInit {
  readonly data = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<SecurityModalComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly sessionService = inject(SessionService);
  private readonly mfaService = inject(MfaService);
  private readonly dialog = inject(MatDialog);

  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  isUpdating = false;
  isLoadingSessions = false;
  sessions: UserSession[] = [];
  mfaLoading = false;
  mfaStatus: MFAStatus | null = null;

  passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  getDescription(): string {
    switch (this.data.icon) {
      case 'vpn_key':
        return 'Update your account password to keep it secure';
      case 'security':
        return 'Add an extra layer of security to your account';
      case 'devices':
        return 'Manage your login sessions across all devices';
      default:
        return '';
    }
  }

  ngOnInit(): void {
    if (this.data.icon === 'devices') {
      this.loadSessions();
    } else if (this.data.icon === 'security') {
      this.loadMFAStatus();
    }
  }

  private loadMFAStatus(): void {
    this.mfaLoading = true;
    this.mfaService.getMFAStatus().subscribe({
      next: (status) => {
        this.mfaStatus = status;
        this.mfaLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to load 2FA status');
        this.mfaLoading = false;
      },
    });
  }

  private loadSessions(): void {
    this.isLoadingSessions = true;
    this.sessionService.getSessions().subscribe({
      next: (sessions) => {
        this.sessions = sessions;
        this.isLoadingSessions = false;
      },
      error: (err) => {
        this.toastr.error('Failed to load sessions');
        this.isLoadingSessions = false;
      },
    });
  }

  getDeviceIcon(deviceType: string): string {
    switch (deviceType) {
      case 'mobile':
        return 'phone_iphone';
      case 'tablet':
        return 'tablet';
      default:
        return 'computer';
    }
  }

  onLogoutSession(session: UserSession): void {
    if (confirm(`Logout ${session.deviceName}?`)) {
      this.sessionService.logoutSession(session.id).subscribe({
        next: () => {
          this.toastr.success('Session logged out');
          this.loadSessions();
        },
        error: () => {
          this.toastr.error('Failed to logout session');
        },
      });
    }
  }

  onLogoutAllOthers(): void {
    if (confirm('Logout all other sessions? You will be logged out on all other devices.')) {
      this.sessionService.logoutAllOtherSessions().subscribe({
        next: () => {
          this.toastr.success('All other sessions logged out');
          this.loadSessions();
        },
        error: () => {
          this.toastr.error('Failed to logout other sessions');
        },
      });
    }
  }

  togglePasswordVisibility(field: 'current' | 'new' | 'confirm'): void {
    if (field === 'current') {
      this.showCurrentPassword = !this.showCurrentPassword;
    } else if (field === 'new') {
      this.showNewPassword = !this.showNewPassword;
    } else if (field === 'confirm') {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  onClose(): void {
    this.dialogRef.close();
  }

  onSavePassword(): void {
    if (this.passwordForm.invalid) {
      this.toastr.error('Please fill all required fields correctly');
      return;
    }

    const values = this.passwordForm.getRawValue();

    // Validate new and confirm passwords match
    if (values.newPassword !== values.confirmPassword) {
      this.toastr.error('New password and confirmation do not match');
      return;
    }

    // Validate new password is different from current
    if (values.newPassword === values.currentPassword) {
      this.toastr.error('New password must be different from current password');
      return;
    }

    this.isUpdating = true;

    // TODO: Call API to verify current password and update to new password
    // For now, simulate API call with timeout
    setTimeout(() => {
      // In a real app, you would verify the current password with backend
      // For demo purposes, we'll accept any input but show validation error on empty
      if (!values.currentPassword) {
        this.toastr.error('Current password is required');
        this.isUpdating = false;
        return;
      }

      this.toastr.success('Password updated successfully');
      this.passwordForm.reset();
      this.isUpdating = false;
      this.dialogRef.close();
    }, 1000);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  }

  onSetupMFA(): void {
    this.dialog.open(MfaSetupModalComponent, {
      width: '600px',
      disableClose: false,
      panelClass: 'mfa-setup-modal',
    });
  }

  onOpenFullTFA(): void {
    this.dialog.open(MfaSetupModalComponent, {
      width: '700px',
      height: '90vh',
      disableClose: false,
      panelClass: 'mfa-full-modal',
    });
    this.onClose();
  }
}
