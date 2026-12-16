import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-accept-invitation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './accept-invitation.component.html',
  styleUrls: ['./accept-invitation.component.css'],
  providers: [AuthService]
})
export class AcceptInvitationComponent implements OnInit {
  acceptForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  invitationToken = '';
  invitationData: any = null;
  activeTab: 'oauth' | 'email' = 'oauth';

  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  constructor() {
    this.acceptForm = this.formBuilder.group({
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    // Get invitation token from URL
    this.invitationToken = this.route.snapshot.paramMap.get('token') || '';

    if (!this.invitationToken) {
      this.errorMessage = 'Invalid invitation link';
      return;
    }

    // Fetch invitation details
    this.loadInvitationDetails();
  }

  /**
   * Load invitation details to show team/workspace info
   */
  loadInvitationDetails(): void {
    this.authService.getInvitationDetails(this.invitationToken).subscribe({
      next: (data: any) => {
        this.invitationData = data;
      },
      error: (error: any) => {
        this.errorMessage = error.error?.message || 'Invalid or expired invitation';
        console.error('Failed to load invitation:', error);
      }
    });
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
   * Email/Password acceptance
   */
  onSubmit(): void {
    if (this.acceptForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { displayName, password } = this.acceptForm.value;

    this.authService.acceptInvitation(this.invitationToken, displayName, password).subscribe({
      next: () => {
        this.isLoading = false;
        // Store tokens and redirect
        this.router.navigate(['/dashboard']);
      },
      error: (error: any) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to accept invitation. Please try again.';
        console.error('Accept invitation error:', error);
      }
    });
  }

  /**
   * OAuth invitation acceptance flows
   */
  acceptWithGithub(): void {
    this.acceptWithOAuth('github');
  }

  acceptWithGitlab(): void {
    this.acceptWithOAuth('gitlab');
  }

  acceptWithGoogle(): void {
    this.acceptWithOAuth('google');
  }

  /**
   * Generic OAuth acceptance flow
   */
  private acceptWithOAuth(provider: string): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getOAuthLoginUrl(provider).subscribe({
      next: (response) => {
        // Store invitation token in session storage to retrieve after OAuth callback
        sessionStorage.setItem('invitationToken', this.invitationToken);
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
    const field = this.acceptForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Check password mismatch
   */
  passwordsMismatch(): boolean {
    return !!(this.acceptForm.errors?.['passwordMismatch'] && 
              (this.acceptForm.get('confirmPassword')?.dirty || this.acceptForm.get('confirmPassword')?.touched));
  }

  /**
   * Navigate to login
   */
  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
