import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="page">
      <mat-card>
        <a routerLink="/" class="back">← CodeLens AI</a>
        <h1>Create a workspace</h1>
        <p class="muted">First user becomes the organization admin. Password must be at least 10 characters.</p>
        @if (error) {
          <p class="error" role="alert">{{ error }}</p>
        }
        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Organization</mat-label>
            <input matInput formControlName="organizationName" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Your name</mat-label>
            <input matInput formControlName="displayName" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Work email</mat-label>
            <input matInput type="email" formControlName="email" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Password</mat-label>
            <input matInput [type]="showPassword ? 'text' : 'password'" formControlName="password" />
            <button mat-icon-button matSuffix type="button" (click)="togglePasswordVisibility()" [attr.aria-label]="'Toggle password visibility'">
              <mat-icon>{{ showPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Confirm password</mat-label>
            <input matInput [type]="showConfirmPassword ? 'text' : 'password'" formControlName="confirmPassword" />
            <button mat-icon-button matSuffix type="button" (click)="toggleConfirmPasswordVisibility()" [attr.aria-label]="'Toggle confirm password visibility'">
              <mat-icon>{{ showConfirmPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>
          @if (form.get('confirmPassword')?.touched && form.hasError('passwordMismatch')) {
            <p class="error-small">Passwords do not match</p>
          }
          <button mat-flat-button color="primary" class="full" type="submit" [disabled]="loading">
            {{ loading ? 'Creating…' : 'Create workspace' }}
          </button>
        </form>
        <p class="switch">Already have an account? <a routerLink="/login">Log in</a></p>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1.5rem;
        background: #07140f;
      }
      mat-card {
        width: min(440px, 100%);
        padding: 1.6rem;
        display: grid;
        gap: 0.7rem;
      }
      h1 {
        margin: 0;
        font-family: var(--cl-display);
      }
      .full {
        width: 100%;
      }
      .muted,
      .switch {
        color: var(--cl-muted);
        margin: 0;
      }
      .error {
        color: #991b1b;
        background: #fef2f2;
        padding: 0.6rem 0.75rem;
        border-radius: 8px;
      }
      .error-small {
        color: #991b1b;
        font-size: 0.75rem;
        margin: -0.5rem 0 0.5rem 0;
      }
      .back {
        font-size: 0.85rem;
      }
      mat-form-field {
        position: relative;
      }
      button[matSuffix] {
        margin-right: -0.5rem;
      }
    `,
  ],
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  loading = false;
  error = '';
  showPassword = false;
  showConfirmPassword = false;

  readonly form = this.fb.nonNullable.group(
    {
      organizationName: ['', Validators.required],
      displayName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(10)]],
      confirmPassword: ['', [Validators.required, Validators.minLength(10)]],
    },
    { validators: this.passwordMatchValidator }
  );

  passwordMatchValidator(group: any): { [key: string]: boolean } | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    const { confirmPassword, ...registerData } = this.form.getRawValue();
    this.auth.register(registerData).subscribe({
      next: () => {
        // Redirect to the dashboard redirect component which will route based on role
        void this.router.navigateByUrl('/dashboard');
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error || err?.error?.message || 'Could not create the workspace.';
      },
    });
  }
}
