import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="verify-page">
      <div class="verify-card">
        @if (loading) {
          <mat-spinner diameter="40" />
          <p i18n>Verifying your email address…</p>
        } @else if (success) {
          <mat-icon class="status-icon success">check_circle</mat-icon>
          <h2 i18n>Email verified</h2>
          <p class="muted" i18n>Your email address has been updated successfully.</p>
          <a mat-flat-button color="primary" routerLink="/profile/overview">Go to Profile</a>
        } @else {
          <mat-icon class="status-icon error">error_outline</mat-icon>
          <h2 i18n>Verification failed</h2>
          <p class="muted">{{ errorMsg }}</p>
          <a mat-stroked-button routerLink="/profile/overview">Back to Profile</a>
        }
      </div>
    </div>
  `,
  styles: [`
    .verify-page { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: var(--cl-bg); }
    .verify-card { display: grid; gap: 1rem; text-align: center; padding: 2.5rem; max-width: 400px; background: var(--cl-surface); border-radius: 12px; border: 1px solid var(--cl-border); }
    .status-icon { font-size: 3rem; height: 3rem; width: 3rem; margin: 0 auto; }
    .status-icon.success { color: #059669; }
    .status-icon.error { color: #dc2626; }
    h2 { font-family: var(--cl-display); margin: 0; }
    .muted { color: var(--cl-muted); margin: 0; }
  `],
})
export class VerifyEmailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workspace = inject(WorkspaceService);

  loading = true;
  success = false;
  errorMsg = 'This verification link is invalid or has expired. Request a new email change from your profile.';

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.workspace.verifyEmailToken?.(token).subscribe({
      next: () => {
        this.loading = false;
        this.success = true;
      },
      error: (err) => {
        this.loading = false;
        this.success = false;
        this.errorMsg = err?.error?.error || this.errorMsg;
      },
    });
  }
}
