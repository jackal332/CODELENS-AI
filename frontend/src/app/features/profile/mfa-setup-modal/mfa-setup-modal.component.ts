import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { MfaService, MFAStatus } from '../../../core/services/mfa.service';

@Component({
  selector: 'app-mfa-setup-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTabsModule,
    ReactiveFormsModule,
  ],
  template: `
    <div class="mfa-modal-container">
      <!-- Header -->
      <div class="modal-header">
        <div class="header-top">
          <div class="icon-circle">
            <mat-icon class="modal-icon">security</mat-icon>
          </div>
          <div class="header-text">
            <h2 class="modal-title">Two-Factor Authentication</h2>
            <p class="modal-description">Add an extra layer of security to your account</p>
          </div>
          <button mat-icon-button (click)="onClose()" class="close-btn">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="modal-body">
        @if (isLoading) {
          <div class="loading-state">
            <mat-icon>hourglass_empty</mat-icon>
            <p>Loading MFA settings...</p>
          </div>
        } @else {
          <mat-tab-group class="mfa-tabs">
            <!-- Email Tab -->
            <mat-tab>
              <ng-template mat-tab-label>
                <mat-icon class="tab-icon">email</mat-icon>
                <span>Email Verification</span>
              </ng-template>

              <div class="tab-content">
                @if (mfaStatus?.emailEnabled) {
                  <div class="enabled-state">
                    <div class="success-box">
                      <mat-icon class="success-icon">check_circle</mat-icon>
                      <div>
                        <p class="success-title">Email Verification Enabled</p>
                        <p class="success-text">Verification codes are sent to your email address.</p>
                      </div>
                    </div>

                    <div class="form-actions">
                      <button 
                        mat-stroked-button 
                        color="warn" 
                        class="btn-danger"
                        (click)="onDisableEmail()"
                      >
                        <mat-icon>delete</mat-icon>
                        Disable Email Verification
                      </button>
                      <button mat-stroked-button (click)="onClose()" class="btn-secondary">
                        <mat-icon>close</mat-icon>
                        Close
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="setup-state">
                    <div class="setup-info">
                      <h3>Set Up Email Verification</h3>
                      <p>Verification codes will be sent to your registered email address.</p>
                    </div>

                    @if (!emailSetupStarted && !setupError) {
                      <button 
                        mat-flat-button 
                        color="accent"
                        (click)="onSetupEmail()"
                        class="btn-setup"
                      >
                        <mat-icon>add</mat-icon>
                        Send Verification Code
                      </button>
                    }

                    @if (emailSetupStarted) {
                      <form [formGroup]="emailForm" (ngSubmit)="onVerifyEmail()" class="verify-form">
                        <div class="info-box">
                          <mat-icon>info</mat-icon>
                          <p>A verification code has been sent to your email. Enter it below.</p>
                        </div>

                        <mat-form-field appearance="outline" class="form-field-full">
                          <mat-label>Enter verification code</mat-label>
                          <input 
                            matInput 
                            formControlName="code"
                            placeholder="000000"
                            maxlength="6"
                            inputmode="numeric"
                          />
                        </mat-form-field>

                        <div class="form-actions">
                          <button 
                            mat-flat-button 
                            color="accent"
                            type="submit"
                            class="btn-primary"
                            [disabled]="emailForm.invalid || isVerifying"
                          >
                            <mat-icon>{{ isVerifying ? 'hourglass_empty' : 'check' }}</mat-icon>
                            {{ isVerifying ? 'Verifying...' : 'Verify & Enable' }}
                          </button>
                          <button 
                            mat-stroked-button 
                            type="button"
                            (click)="onCancelSetup()"
                            class="btn-secondary"
                          >
                            <mat-icon>close</mat-icon>
                            Cancel
                          </button>
                        </div>
                      </form>
                    }

                    @if (setupError) {
                      <div class="error-message">
                        <mat-icon>error</mat-icon>
                        {{ setupError }}
                      </div>
                    }
                  </div>
                }
              </div>
            </mat-tab>

            <!-- Phone Tab -->
            <mat-tab>
              <ng-template mat-tab-label>
                <mat-icon class="tab-icon">phone</mat-icon>
                <span>Phone Verification</span>
              </ng-template>

              <div class="tab-content">
                @if (mfaStatus?.phoneEnabled) {
                  <div class="enabled-state">
                    <div class="success-box">
                      <mat-icon class="success-icon">check_circle</mat-icon>
                      <div>
                        <p class="success-title">Phone Verification Enabled</p>
                        <p class="success-text">Verification codes are sent to your phone via SMS.</p>
                      </div>
                    </div>

                    <div class="form-actions">
                      <button 
                        mat-stroked-button 
                        color="warn" 
                        class="btn-danger"
                        (click)="onDisablePhone()"
                      >
                        <mat-icon>delete</mat-icon>
                        Disable Phone Verification
                      </button>
                      <button mat-stroked-button (click)="onClose()" class="btn-secondary">
                        <mat-icon>close</mat-icon>
                        Close
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="setup-state">
                    <div class="setup-info">
                      <h3>Set Up Phone Verification</h3>
                      <p>Verification codes will be sent to your phone via SMS.</p>
                    </div>

                    @if (!phoneSetupStarted && !setupError) {
                      <form [formGroup]="phoneForm" class="phone-form">
                        <mat-form-field appearance="outline" class="form-field-full">
                          <mat-label>Phone Number</mat-label>
                          <input 
                            matInput 
                            formControlName="phoneNumber"
                            placeholder="+1 (555) 000-0000"
                            type="tel"
                          />
                          <mat-hint>Include country code (e.g., +1 for USA)</mat-hint>
                        </mat-form-field>

                        <button 
                          mat-flat-button 
                          color="accent"
                          type="button"
                          (click)="onSetupPhone()"
                          class="btn-setup"
                          [disabled]="phoneForm.invalid"
                        >
                          <mat-icon>add</mat-icon>
                          Send Verification Code
                        </button>
                      </form>
                    }

                    @if (phoneSetupStarted) {
                      <form [formGroup]="phoneVerifyForm" (ngSubmit)="onVerifyPhone()" class="verify-form">
                        <div class="info-box">
                          <mat-icon>info</mat-icon>
                          <p>A verification code has been sent to your phone. Enter it below.</p>
                        </div>

                        <mat-form-field appearance="outline" class="form-field-full">
                          <mat-label>Enter verification code</mat-label>
                          <input 
                            matInput 
                            formControlName="code"
                            placeholder="000000"
                            maxlength="6"
                            inputmode="numeric"
                          />
                        </mat-form-field>

                        <div class="form-actions">
                          <button 
                            mat-flat-button 
                            color="accent"
                            type="submit"
                            class="btn-primary"
                            [disabled]="phoneVerifyForm.invalid || isVerifying"
                          >
                            <mat-icon>{{ isVerifying ? 'hourglass_empty' : 'check' }}</mat-icon>
                            {{ isVerifying ? 'Verifying...' : 'Verify & Enable' }}
                          </button>
                          <button 
                            mat-stroked-button 
                            type="button"
                            (click)="onCancelSetup()"
                            class="btn-secondary"
                          >
                            <mat-icon>close</mat-icon>
                            Cancel
                          </button>
                        </div>
                      </form>
                    }

                    @if (setupError) {
                      <div class="error-message">
                        <mat-icon>error</mat-icon>
                        {{ setupError }}
                      </div>
                    }
                  </div>
                }
              </div>
            </mat-tab>
          </mat-tab-group>
        }
      </div>
    </div>
  `,
  styles: [`
    .mfa-modal-container {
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

    /* Loading State */
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 2rem;
      text-align: center;
      color: #999;
    }

    .loading-state mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #ccc;
      margin-bottom: 1rem;
      animation: spin 2s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Tabs */
    .mfa-tabs {
      margin: 0;
    }

    .tab-icon {
      margin-right: 0.5rem;
    }

    .tab-content {
      padding: 2rem 0;
    }

    /* Setup State */
    .setup-state,
    .enabled-state {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .setup-info {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .setup-info h3 {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
      color: #1a1a1a;
    }

    .setup-info p {
      font-size: 0.9rem;
      color: #666;
      margin: 0;
      line-height: 1.5;
    }

    .btn-setup {
      display: flex !important;
      align-items: center;
      gap: 0.5rem;
      background: #22c55e !important;
      color: white !important;
      justify-content: center;
    }

    /* Forms */
    .phone-form,
    .verify-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .form-field-full {
      width: 100%;
    }

    .info-box {
      display: flex;
      gap: 1rem;
      padding: 1rem;
      background: #f0fdf4;
      border-left: 4px solid #22c55e;
      border-radius: 6px;
      align-items: flex-start;
    }

    .info-box mat-icon {
      color: #22c55e;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .info-box p {
      margin: 0;
      font-size: 0.9rem;
      color: #666;
    }

    /* Success Box */
    .success-box {
      display: flex;
      gap: 1rem;
      padding: 1.5rem;
      background: #f0fdf4;
      border: 2px solid #22c55e;
      border-radius: 8px;
      align-items: flex-start;
    }

    .success-icon {
      color: #22c55e;
      font-size: 32px;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
    }

    .success-title {
      font-size: 1rem;
      font-weight: 600;
      margin: 0 0 0.3rem 0;
      color: #1a1a1a;
    }

    .success-text {
      font-size: 0.85rem;
      color: #666;
      margin: 0;
    }

    /* Error Message */
    .error-message {
      display: flex;
      gap: 0.75rem;
      padding: 1rem;
      background: #fef2f2;
      border-left: 4px solid #d32f2f;
      border-radius: 6px;
      color: #d32f2f;
      align-items: flex-start;
    }

    .error-message mat-icon {
      flex-shrink: 0;
      margin-top: 2px;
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

    .btn-primary mat-icon,
    .btn-secondary mat-icon,
    .btn-danger mat-icon,
    .btn-setup mat-icon {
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
      .btn-danger,
      .btn-setup {
        min-width: unset;
      }
    }
  `],
})
export class MfaSetupModalComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<MfaSetupModalComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly mfaService = inject(MfaService);

  isLoading = true;
  isVerifying = false;
  mfaStatus: MFAStatus | null = null;
  setupError: string | null = null;
  emailSetupStarted = false;
  phoneSetupStarted = false;

  emailForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  phoneForm = this.fb.nonNullable.group({
    phoneNumber: ['', [Validators.required, Validators.pattern(/^\+?[1-9]\d{1,14}$/)]],
  });

  phoneVerifyForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  ngOnInit(): void {
    this.loadMFAStatus();
  }

  private loadMFAStatus(): void {
    this.isLoading = true;
    this.mfaService.getMFAStatus().subscribe({
      next: (status) => {
        this.mfaStatus = status;
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to load MFA status');
        this.isLoading = false;
      },
    });
  }

  onSetupEmail(): void {
    this.setupError = null;
    this.mfaService.setupEmailMFA().subscribe({
      next: () => {
        this.emailSetupStarted = true;
      },
      error: () => {
        this.setupError = 'Failed to send verification email';
      },
    });
  }

  onVerifyEmail(): void {
    if (this.emailForm.invalid) return;
    this.isVerifying = true;
    const code = this.emailForm.get('code')?.value || '';

    this.mfaService.verifyEmailMFA(code).subscribe({
      next: () => {
        this.isVerifying = false;
        this.toastr.success('Email verification enabled successfully!');
        this.loadMFAStatus();
        this.emailSetupStarted = false;
        this.emailForm.reset();
      },
      error: () => {
        this.isVerifying = false;
        this.setupError = 'Invalid code. Please try again.';
      },
    });
  }

  onSetupPhone(): void {
    if (this.phoneForm.invalid) return;
    this.setupError = null;
    const phoneNumber = this.phoneForm.get('phoneNumber')?.value || '';

    this.mfaService.setupPhoneMFA(phoneNumber).subscribe({
      next: () => {
        this.phoneSetupStarted = true;
      },
      error: () => {
        this.setupError = 'Failed to send verification code to phone';
      },
    });
  }

  onVerifyPhone(): void {
    if (this.phoneVerifyForm.invalid) return;
    this.isVerifying = true;
    const code = this.phoneVerifyForm.get('code')?.value || '';

    this.mfaService.verifyPhoneMFA(code).subscribe({
      next: () => {
        this.isVerifying = false;
        this.toastr.success('Phone verification enabled successfully!');
        this.loadMFAStatus();
        this.phoneSetupStarted = false;
        this.phoneForm.reset();
        this.phoneVerifyForm.reset();
      },
      error: () => {
        this.isVerifying = false;
        this.setupError = 'Invalid code. Please try again.';
      },
    });
  }

  onDisableEmail(): void {
    if (confirm('Disable email verification? You will need another MFA method enabled.')) {
      this.mfaService.disableMFA('email').subscribe({
        next: () => {
          this.toastr.success('Email verification disabled');
          this.loadMFAStatus();
        },
        error: () => {
          this.toastr.error('Failed to disable email verification');
        },
      });
    }
  }

  onDisablePhone(): void {
    if (confirm('Disable phone verification? You will need another MFA method enabled.')) {
      this.mfaService.disableMFA('phone').subscribe({
        next: () => {
          this.toastr.success('Phone verification disabled');
          this.loadMFAStatus();
        },
        error: () => {
          this.toastr.error('Failed to disable phone verification');
        },
      });
    }
  }

  onCancelSetup(): void {
    this.emailSetupStarted = false;
    this.phoneSetupStarted = false;
    this.setupError = null;
    this.emailForm.reset();
    this.phoneForm.reset();
    this.phoneVerifyForm.reset();
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
