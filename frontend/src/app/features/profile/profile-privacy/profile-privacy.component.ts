import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-profile-privacy',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDividerModule,
  ],
  template: `
    <section class="profile-wrap">
      <nav class="profile-tabs" aria-label="Profile navigation">
        <a routerLink="/profile/overview" routerLinkActive="active">Overview</a>
        <a routerLink="/profile/security" routerLinkActive="active">Security</a>
        <a routerLink="/profile/connected-accounts" routerLinkActive="active">Connected accounts</a>
        <a routerLink="/profile/notifications" routerLinkActive="active">Notifications</a>
        <a routerLink="/profile/api-tokens" routerLinkActive="active">API tokens</a>
        <a routerLink="/profile/privacy" routerLinkActive="active">Data & privacy</a>
      </nav>

      <!-- Data Export -->
      <div class="panel">
        <h2>Export my data</h2>
        <p class="muted">Download a copy of your account data, including your profile and activity history.</p>
        <mat-divider />

        @if (exportStatus === 'idle') {
          <button mat-stroked-button (click)="requestExport()" [disabled]="exporting">
            <mat-icon>download</mat-icon>
            Request data export
          </button>
        } @else if (exportStatus === 'requested') {
          <div class="status-row">
            <mat-icon class="status-icon pending">hourglass_empty</mat-icon>
            <div>
              <p class="status-label">Export requested</p>
              <p class="muted">We're preparing your data. You'll be notified when it's ready.</p>
            </div>
          </div>
        } @else if (exportStatus === 'ready') {
          <div class="status-row">
            <mat-icon class="status-icon ready">check_circle</mat-icon>
            <div>
              <p class="status-label">Export ready</p>
              <p class="muted">Your export is available for 24 hours.</p>
              <button mat-flat-button color="primary" (click)="downloadExport()">
                <mat-icon>download</mat-icon>
                Download export
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Danger Zone -->
      <div class="panel danger-panel">
        <div class="danger-head">
          <mat-icon>warning</mat-icon>
          <h2>Danger zone</h2>
        </div>
        <p class="muted">Deleting your account is permanent. Your audit records will be retained as "Deleted user" for compliance purposes. There is a 14-day grace period during which your account can be recovered.</p>

        @if (!showDelete) {
          <button mat-stroked-button color="warn" (click)="showDelete = true">
            <mat-icon>delete_forever</mat-icon>
            Delete my account
          </button>
        } @else {
          <div class="delete-form">
            <p><strong>To confirm, enter your email address and password.</strong></p>
            <form [formGroup]="deleteForm" (ngSubmit)="deleteAccount()">
              <mat-form-field appearance="outline" class="full">
                <mat-label>Your email address</mat-label>
                <input matInput formControlName="email" type="email" autocomplete="off" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="full">
                <mat-label>Your password</mat-label>
                <input matInput formControlName="password" type="password" autocomplete="current-password" />
              </mat-form-field>
              <div class="form-actions">
                <button mat-flat-button color="warn" type="submit" [disabled]="deleteForm.invalid || deleting">
                  <mat-icon>delete_forever</mat-icon>
                  Permanently delete my account
                </button>
                <button mat-button type="button" (click)="showDelete = false">Cancel</button>
              </div>
            </form>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .profile-wrap { display: grid; gap: 1.25rem; max-width: 640px; }
    .profile-tabs { display: flex; flex-wrap: wrap; gap: 0.25rem; border-bottom: 1px solid var(--cl-border); padding-bottom: 0.5rem; }
    .profile-tabs a { padding: 0.4rem 0.85rem; border-radius: 6px; font-size: 0.9rem; text-decoration: none; color: var(--cl-muted); }
    .profile-tabs a.active { background: var(--cl-primary); color: #fff; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 1rem; }
    .danger-panel { border-color: #fca5a5; background: color-mix(in srgb, #dc2626 5%, var(--cl-surface)); }
    .danger-head { display: flex; align-items: center; gap: 0.5rem; color: #dc2626; }
    .danger-head mat-icon { color: #dc2626; }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.15rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .status-row { display: flex; align-items: flex-start; gap: 0.75rem; }
    .status-icon { font-size: 1.5rem; height: 1.5rem; width: 1.5rem; }
    .status-icon.pending { color: #f59e0b; }
    .status-icon.ready { color: #059669; }
    .status-label { font-weight: 600; margin: 0 0 0.25rem; }
    .delete-form { border: 1px solid #fca5a5; border-radius: 8px; padding: 1rem; display: grid; gap: 0.5rem; }
    .delete-form p { margin: 0; }
    form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .form-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
  `],
})
export class ProfilePrivacyComponent {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  exportStatus: 'idle' | 'requested' | 'ready' = 'idle';
  exporting = false;
  showDelete = false;
  deleting = false;
  exportUrl = '';

  readonly deleteForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  requestExport(): void {
    this.exporting = true;
    this.workspace.requestDataExport?.().subscribe({
      next: () => {
        this.exporting = false;
        this.exportStatus = 'requested';
        this.toastr.info('Export requested. We\'ll notify you when it\'s ready.');
      },
      error: () => {
        this.exporting = false;
        this.toastr.error('Could not request export');
      },
    });
  }

  downloadExport(): void {
    if (this.exportUrl) {
      window.open(this.exportUrl, '_blank');
    }
  }

  deleteAccount(): void {
    if (this.deleteForm.invalid) return;
    const { email, password } = this.deleteForm.getRawValue();
    const myEmail = this.auth.profile()?.email;
    if (email !== myEmail) {
      this.toastr.error('Email does not match your account email');
      return;
    }
    this.deleting = true;
    this.workspace.deleteAccount?.(email, password).subscribe({
      next: () => {
        this.deleting = false;
        this.auth.logout();
      },
      error: (err) => {
        this.deleting = false;
        this.toastr.error(err?.error?.error || 'Could not delete account');
      },
    });
  }
}
