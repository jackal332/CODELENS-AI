import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  providers: [AuthService]
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';

  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  constructor() {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    // Check if user is already logged in
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  /**
   * Email/Password login
   */
  onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: (response) => {
        console.log('✓ Login successful:', {
          email: response.email,
          role: response.role,
          expiresIn: response.expiresIn
        });
        this.isLoading = false;
        // Store tokens and redirect
        localStorage.setItem('access_token', response.accessToken);
        localStorage.setItem('refresh_token', response.refreshToken);
        console.log('✓ Tokens stored in localStorage');
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading = false;
        console.error('✗ Login failed:', {
          status: error.status,
          message: error.message,
          errorResponse: error.error
        });
        this.errorMessage = error.error?.message || error.message || 'Login failed. Please try again.';
        console.error('Full error object:', error);
      }
    });
  }

  /**
   * GitHub OAuth login
   */
  loginWithGithub(): void {
    this.initiateOAuthLogin('github');
  }

  /**
   * GitLab OAuth login
   */
  loginWithGitlab(): void {
    this.initiateOAuthLogin('gitlab');
  }

  /**
   * Google OAuth login
   */
  loginWithGoogle(): void {
    this.initiateOAuthLogin('google');
  }

  /**
   * Generic OAuth login flow
   */
  private initiateOAuthLogin(provider: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getOAuthLoginUrl(provider).subscribe({
      next: (response) => {
        // Redirect to OAuth provider
        window.location.href = response.redirectUrl;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = `Failed to initiate ${provider} login. Please try again.`;
        console.error(`${provider} OAuth error:`, error);
      }
    });
  }

  /**
   * Check if a form field is invalid and touched
   */
  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Navigate to forgot password page
   */
  goToForgotPassword(): void {
    this.router.navigate(['/auth/forgot-password']);
  }

  /**
   * Navigate to registration page
   */
  goToRegister(): void {
    this.router.navigate(['/auth/register']);
  }
}
