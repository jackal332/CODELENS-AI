import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
  providers: [AuthService]
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  activeTab: 'signup' | 'oauth' = 'signup';

  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  constructor() {
    this.registerForm = this.formBuilder.group({
      organizationName: ['', [Validators.required, Validators.minLength(3)]],
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  /**
   * Validate that passwords match
   */
  passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  /**
   * Email/Password registration
   */
  onSubmit(): void {
    if (this.registerForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { organizationName, displayName, email, password } = this.registerForm.value;

    this.authService.register(organizationName, displayName, email, password).subscribe({
      next: () => {
        this.isLoading = false;
        // Store tokens and redirect
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Registration failed. Please try again.';
        console.error('Registration error:', error);
      }
    });
  }

  /**
   * OAuth registration flows
   */
  registerWithGithub(): void {
    this.initiateOAuthSignup('github');
  }

  registerWithGitlab(): void {
    this.initiateOAuthSignup('gitlab');
  }

  registerWithGoogle(): void {
    this.initiateOAuthSignup('google');
  }

  /**
   * Generic OAuth signup flow
   */
  private initiateOAuthSignup(provider: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    // Use the standard OAuth login endpoint - it handles signup automatically
    this.authService.getOAuthLoginUrl(provider).subscribe({
      next: (response) => {
        window.location.href = response.redirectUrl;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = `Failed to initiate ${provider} signup. Please try again.`;
        console.error(`${provider} OAuth error:`, error);
      }
    });
  }

  /**
   * Check if a form field is invalid and touched
   */
  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Check password mismatch
   */
  passwordsMismatch(): boolean {
    return !!(this.registerForm.errors?.['passwordMismatch'] && 
              (this.registerForm.get('confirmPassword')?.dirty || this.registerForm.get('confirmPassword')?.touched));
  }

  /**
   * Navigate to login
   */
  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
