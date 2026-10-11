import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <div class="page">
      <mat-card>
        <h1 i18n>Reset password</h1>
        <p i18n>Enter your email and we will send a reset link if an account exists.</p>
        @if (message) {
          <p class="ok" role="status">{{ message }}</p>
        }
        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline" class="full">
            <mat-label i18n>Email</mat-label>
            <input matInput type="email" formControlName="email" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid" i18n>
            Send reset link
          </button>
        </form>
        <a routerLink="/login" i18n>Back to login</a>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1rem;
      }
      mat-card {
        width: min(420px, 100%);
        padding: 1.5rem;
        display: grid;
        gap: 0.75rem;
      }
      .full {
        width: 100%;
      }
      .ok {
        color: #bbf7d0;
      }
    `,
  ],
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  message = '';
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    this.auth.requestPasswordReset(this.form.controls.email.value).subscribe((res) => {
      this.message = res.message;
    });
  }
}
