import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [MatProgressSpinnerModule, RouterLink],
  template: `
    <div class="wrap">
      @if (error) {
        <h1 i18n>Sign-in failed</h1>
        <p>{{ error }}</p>
        <a routerLink="/login" i18n>Back to login</a>
      } @else {
        <mat-spinner diameter="40"></mat-spinner>
        <p i18n>Completing sign-in…</p>
      }
    </div>
  `,
  styles: [
    `
      .wrap {
        min-height: 100vh;
        display: grid;
        place-content: center;
        gap: 1rem;
        text-align: center;
      }
    `,
  ],
})
export class OauthCallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  error = '';

  ngOnInit(): void {
    const err = this.route.snapshot.queryParamMap.get('error');
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
    if (err) {
      this.error = err;
      return;
    }
    // Backend completes cookie/token exchange; restore session then redirect.
    this.auth.restoreSession().subscribe((ok) => {
      if (ok) {
        void this.router.navigateByUrl(returnUrl);
      } else {
        this.error = 'OAuth callback could not establish a session. Try again or use email login.';
      }
    });
  }
}
