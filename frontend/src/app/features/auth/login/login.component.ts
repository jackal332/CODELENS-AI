import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { ConnectivityService } from '../../../core/services/connectivity.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly connectivity = inject(ConnectivityService);
  readonly authLockout = this.auth.lockoutRemaining;

  loading = false;
  error = '';
  info = '';

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    const reason = this.route.snapshot.queryParamMap.get('reason');
    if (reason === 'session_expired') {
      this.info = 'Your session expired. Please sign in again.';
    }
  }

  submit(): void {
    if (this.form.invalid || this.connectivity.offline()) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.auth.lockoutRemaining() > 0) {
      this.error = `Account locked. Retry in ${this.auth.lockoutRemaining()}s.`;
      return;
    }
    this.loading = true;
    this.error = '';
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading = false;
        if (this.auth.lockoutRemaining() > 0) {
          this.error = `Too many failed attempts. Retry in ${this.auth.lockoutRemaining()}s.`;
        } else {
          this.error = err?.error?.message || 'Invalid email or password.';
        }
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  sso(provider: 'github' | 'gitlab'): void {
    window.location.href = this.auth.oauthLoginUrl(provider);
  }
}
