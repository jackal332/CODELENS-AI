import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  providers: [AuthService],
  template: `
    <div class="callback-container">
      <div class="callback-box">
        <div class="spinner"></div>
        <h2>Signing you in...</h2>
        <p>Please wait while we complete your authentication.</p>
      </div>
    </div>
  `,
  styles: [`
    .callback-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .callback-box {
      background: white;
      border-radius: 12px;
      padding: 40px;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    h2 {
      margin: 20px 0 10px;
      color: #1a1a1a;
    }

    p {
      color: #666;
      font-size: 14px;
      margin: 0;
    }

    .spinner {
      width: 40px;
      height: 40px;
      border: 4px solid rgba(102, 126, 234, 0.1);
      border-top-color: #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `]
})
export class OAuthCallbackComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  ngOnInit(): void {
    this.handleCallback();
  }

  private handleCallback(): void {
    // Extract query parameters
    this.route.queryParams.subscribe(params => {
      const provider = params['provider'];
      const code = params['code'];
      const state = params['state'];
      const error = params['error'];

      // Check for OAuth errors
      if (error) {
        const errorDescription = params['error_description'] || 'OAuth authentication failed';
        console.error(`OAuth error from ${provider}:`, errorDescription);
        this.router.navigate(['/auth/login'], {
          queryParams: { error: errorDescription }
        });
        return;
      }

      // Validate required parameters
      if (!provider || !code || !state) {
        console.error('Missing OAuth parameters');
        this.router.navigate(['/auth/login'], {
          queryParams: { error: 'Missing OAuth parameters' }
        });
        return;
      }

      // Handle OAuth callback
      this.authService.handleOAuthCallback(provider, code, state).subscribe({
        next: () => {
          // Successfully authenticated, redirect to dashboard
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          console.error('OAuth callback error:', error);
          this.router.navigate(['/auth/login'], {
            queryParams: { error: error.message || 'Authentication failed' }
          });
        }
      });
    });
  }
}
