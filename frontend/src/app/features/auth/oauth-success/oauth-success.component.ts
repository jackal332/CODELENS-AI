import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-oauth-success',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="success-container">
      <div class="success-box">
        <div class="spinner"></div>
        <h2>Welcome!</h2>
        <p>Setting up your account...</p>
      </div>
    </div>
  `,
  styles: [`
    .success-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .success-box {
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
export class OAuthSuccessComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  ngOnInit(): void {
    console.log('🔐 OAuth Success Component Starting');
    
    this.route.queryParams.subscribe(params => {
      const accessToken = params['accessToken'];
      const refreshToken = params['refreshToken'];
      const provider = params['provider'];
      
      console.log('📦 OAuth Tokens Received:');
      console.log('  accessToken:', accessToken ? `${accessToken.substring(0, 20)}...` : 'MISSING');
      console.log('  refreshToken:', refreshToken ? `${refreshToken.substring(0, 20)}...` : 'MISSING');
      console.log('  provider:', provider);

      if (!accessToken || !refreshToken) {
        console.error('❌ Missing required tokens');
        this.router.navigate(['/login'], {
          queryParams: { error: 'OAuth failed: missing tokens' }
        });
        return;
      }

      try {
        // Store tokens in sessionStorage
        console.log('💾 Storing tokens in sessionStorage');
        sessionStorage.setItem('codelens_refresh', refreshToken);
        sessionStorage.setItem('codelens_access', accessToken);  // Also store access token in sessionStorage
        
        // For backward compatibility, also store in localStorage if needed
        localStorage.setItem('access_token', accessToken);
        localStorage.setItem('refresh_token', refreshToken);
        
        // Inject access token into AuthService's private field via reflection
        // This allows the auth guard and interceptor to work
        (this.authService as any).accessToken = accessToken;
        
        console.log('✓ AuthService updated with access token');
        console.log('👤 Loading user profile...');
        
        // Load user profile to populate AuthService.profile signal
        this.authService.loadMe().subscribe({
          next: (profile) => {
            console.log('✓ User profile loaded:', {
              email: profile.email,
              displayName: profile.displayName,
              role: profile.role
            });
            
            console.log('🚀 Redirecting to dashboard');
            setTimeout(() => {
              this.router.navigate(['/dashboard']).then(result => {
                console.log(result ? '✓ Navigation successful' : '✗ Navigation failed');
              });
            }, 500);
          },
          error: (err) => {
            console.error('❌ Failed to load profile:', err);
            console.log('⚠️ Attempting navigation anyway with available info');
            setTimeout(() => {
              this.router.navigate(['/dashboard']);
            }, 500);
          }
        });
      } catch (error) {
        console.error('❌ Error processing OAuth response:', error);
        this.router.navigate(['/login'], {
          queryParams: { error: 'Failed to process OAuth response' }
        });
      }
    });
  }
}
