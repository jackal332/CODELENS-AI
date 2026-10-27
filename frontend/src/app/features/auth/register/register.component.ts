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
            <input matInput type="password" formControlName="password" />
          </mat-form-field>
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
      .back {
        font-size: 0.85rem;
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
  readonly form = this.fb.nonNullable.group({
    organizationName: ['', Validators.required],
    displayName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(10)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl('/dashboard'),
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error || err?.error?.message || 'Could not create the workspace.';
      },
    });
  }
}
