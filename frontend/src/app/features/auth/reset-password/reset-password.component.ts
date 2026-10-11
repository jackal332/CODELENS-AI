import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <div class="page">
      <mat-card>
        <h1 i18n>Set a new password</h1>
        @if (expired) {
          <p class="err" i18n>This reset link is invalid or has expired.</p>
          <a routerLink="/forgot-password" i18n>Request a new link</a>
        } @else {
          @if (message) {
            <p class="ok">{{ message }}</p>
          }
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full">
              <mat-label i18n>New password</mat-label>
              <input matInput type="password" formControlName="password" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label i18n>Confirm password</mat-label>
              <input matInput type="password" formControlName="confirm" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid" i18n>
              Update password
            </button>
          </form>
        }
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        min-height: 100vh;
        display: grid;
        place-items: center;
      }
      mat-card {
        width: min(420px, 92vw);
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
      .err {
        color: #fecaca;
      }
    `,
  ],
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  token = '';
  expired = false;
  message = '';

  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(10)]],
    confirm: ['', Validators.required],
  });

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    this.expired = !this.token || this.token === 'expired';
  }

  submit(): void {
    const { password, confirm } = this.form.getRawValue();
    if (password !== confirm) {
      this.message = 'Passwords do not match.';
      return;
    }
    this.auth.resetPassword(this.token, password).subscribe((res) => {
      this.message = res.message;
    });
  }
}
