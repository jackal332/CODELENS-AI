import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-mfa',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    RouterLink,
  ],
  template: `
    <div class="mfa-page">
      <mat-card class="mfa-card">
        <div class="card-head">
          <mat-icon class="card-icon">shield</mat-icon>
          <h2 i18n>Two-factor authentication</h2>
          <p class="sub" i18n>Enter the 6-digit code from your authenticator app.</p>
        </div>

        @if (error) {
          <p class="error" role="alert">
            <mat-icon>error_outline</mat-icon>
            {{ error }}
          </p>
        }

        <form [formGroup]="form" (ngSubmit)="submit()">
          @if (!useRecovery) {
            <mat-form-field appearance="outline" class="full">
              <mat-label i18n>6-digit code</mat-label>
              <mat-icon matPrefix>dialpad</mat-icon>
              <input
                matInput
                type="text"
                inputmode="numeric"
                maxlength="6"
                formControlName="code"
                autocomplete="one-time-code"
                (input)="onCodeInput($event)"
              />
              @if (form.controls.code.touched && form.controls.code.invalid) {
                <mat-error i18n>Enter a valid 6-digit code</mat-error>
              }
            </mat-form-field>
          } @else {
            <mat-form-field appearance="outline" class="full">
              <mat-label i18n>Recovery code</mat-label>
              <mat-icon matPrefix>key</mat-icon>
              <input matInput type="text" formControlName="code" autocomplete="off" />
              @if (form.controls.code.touched && form.controls.code.invalid) {
                <mat-error i18n>Recovery code is required</mat-error>
              }
            </mat-form-field>
          }

          <button
            mat-flat-button
            color="primary"
            class="full submit"
            type="submit"
            [disabled]="loading || form.invalid"
          >
            @if (loading) {
              <mat-spinner diameter="20" />
            } @else {
              <ng-container>
                <mat-icon>verified_user</mat-icon>
                <span i18n>Verify</span>
              </ng-container>
            }
          </button>
        </form>

        <button mat-button class="toggle-link" type="button" (click)="toggleMode()">
          @if (!useRecovery) {
            <span i18n>Use a recovery code instead</span>
          } @else {
            <span i18n>Use authenticator app instead</span>
          }
        </button>

        <a routerLink="/login" class="back-link" i18n>← Back to sign in</a>
      </mat-card>
    </div>
  `,
  styles: [`
    .mfa-page {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: var(--cl-bg);
      padding: 2rem;
    }
    .mfa-card {
      width: 100%;
      max-width: 420px;
      padding: 2rem;
      display: grid;
      gap: 1rem;
    }
    .card-head {
      display: grid;
      gap: 0.4rem;
      text-align: center;
    }
    .card-icon {
      font-size: 2.5rem;
      height: 2.5rem;
      width: 2.5rem;
      color: var(--cl-primary);
      margin: 0 auto;
    }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.5rem; }
    .sub { margin: 0; color: var(--cl-muted); font-size: 0.9rem; }
    .error {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      color: var(--cl-error, #dc2626);
      font-size: 0.875rem;
      background: color-mix(in srgb, var(--cl-error, #dc2626) 10%, transparent);
      padding: 0.6rem 0.75rem;
      border-radius: 6px;
    }
    form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .submit { height: 44px; }
    .toggle-link { text-align: center; font-size: 0.875rem; color: var(--cl-primary); }
    .back-link { display: block; text-align: center; font-size: 0.85rem; color: var(--cl-muted); margin-top: 0.5rem; }
  `],
})
export class MfaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  useRecovery = false;
  loading = false;
  error = '';

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6)]],
  });

  toggleMode(): void {
    this.useRecovery = !this.useRecovery;
    this.form.reset();
    this.error = '';
    if (this.useRecovery) {
      this.form.controls.code.setValidators([Validators.required]);
    } else {
      this.form.controls.code.setValidators([Validators.required, Validators.minLength(6)]);
    }
    this.form.controls.code.updateValueAndValidity();
  }

  onCodeInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    if (!this.useRecovery && val.length === 6) {
      this.submit();
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';
    const { code } = this.form.getRawValue();
    this.auth.verifyMfa(code).subscribe({
      next: () => {
        this.loading = false;
        const returnUrl = new URLSearchParams(window.location.search).get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error || 'Invalid code. Try again.';
      },
    });
  }
}
