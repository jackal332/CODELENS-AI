import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface ConnectedAccount {
  provider: string;
  login: string;
  avatarUrl?: string;
  scopes: string[];
  tokenStatus: 'valid' | 'expired' | 'revoked';
  lastUsedAt?: string;
}

@Component({
  selector: 'app-profile-connected-accounts',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatDividerModule, DatePipe],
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

      <div class="panel">
        <h2>Connected accounts</h2>
        <p class="muted">Manage the external accounts linked to your CodeLens profile.</p>
        <mat-divider />

        @if (loading) {
          <p class="muted">Loading…</p>
        } @else if (!account) {
          <div class="empty-state">
            <mat-icon class="empty-icon">link_off</mat-icon>
            <p>No GitHub account connected.</p>
            <button mat-flat-button color="primary" (click)="connect()">
              <mat-icon>code</mat-icon>
              Connect GitHub
            </button>
          </div>
        } @else {
          <div class="account-card">
            <div class="account-header">
              @if (account.avatarUrl) {
                <img [src]="account.avatarUrl" [alt]="account.login" class="avatar" />
              } @else {
                <div class="avatar-placeholder"><mat-icon>account_circle</mat-icon></div>
              }
              <div class="account-info">
                <p class="login">{{ account.login }}</p>
                <p class="muted provider">GitHub</p>
              </div>
              <span class="token-badge" [attr.data-status]="account.tokenStatus">
                {{ tokenLabel(account.tokenStatus) }}
              </span>
            </div>

            <mat-divider />

            <div class="permissions">
              <p class="label">Permissions granted</p>
              <ul>
                @for (scope of account.scopes; track scope) {
                  <li><mat-icon>check_circle</mat-icon> {{ scope }}</li>
                }
              </ul>
            </div>

            @if (account.lastUsedAt) {
              <p class="muted small">Last used {{ account.lastUsedAt | date:'medium' }}</p>
            }

            <div class="account-actions">
              <button mat-stroked-button (click)="reauthorize()" [disabled]="working">
                <mat-icon>refresh</mat-icon>
                Re-authorize
              </button>
              <button mat-button color="warn" (click)="unlink()" [disabled]="working">
                <mat-icon>link_off</mat-icon>
                Unlink
              </button>
            </div>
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
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.15rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 2rem; }
    .empty-icon { font-size: 3rem; height: 3rem; width: 3rem; color: var(--cl-muted); }
    .account-card { display: grid; gap: 1rem; }
    .account-header { display: flex; align-items: center; gap: 0.75rem; }
    .avatar { width: 48px; height: 48px; border-radius: 50%; }
    .avatar-placeholder { width: 48px; height: 48px; border-radius: 50%; background: var(--cl-border); display: flex; align-items: center; justify-content: center; }
    .account-info { flex: 1; }
    .login { font-weight: 600; margin: 0; }
    .provider { font-size: 0.8rem; }
    .token-badge { padding: 3px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 500; }
    .token-badge[data-status="valid"] { background: #dcfce7; color: #166534; }
    .token-badge[data-status="expired"] { background: #fef3c7; color: #92400e; }
    .token-badge[data-status="revoked"] { background: #fee2e2; color: #991b1b; }
    .permissions { display: grid; gap: 0.4rem; }
    .label { font-weight: 600; margin: 0; font-size: 0.875rem; }
    .permissions ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.3rem; }
    .permissions li { display: flex; align-items: center; gap: 0.4rem; font-size: 0.875rem; color: var(--cl-muted); }
    .permissions mat-icon { font-size: 1rem; height: 1rem; width: 1rem; color: #059669; }
    .small { font-size: 0.8rem; }
    .account-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
  `],
})
export class ProfileConnectedAccountsComponent implements OnInit {
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  loading = true;
  working = false;
  account: ConnectedAccount | null = null;

  ngOnInit(): void {
    this.workspace.getConnectedAccounts?.().subscribe({
      next: (acc) => {
        this.loading = false;
        this.account = acc?.github ?? null;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  tokenLabel(status: string): string {
    return { valid: 'Valid', expired: 'Expired', revoked: 'Revoked' }[status] ?? status;
  }

  connect(): void {
    window.location.href = '/api/v1/auth/oauth/github/login';
  }

  reauthorize(): void {
    window.location.href = '/api/v1/auth/oauth/github/login';
  }

  unlink(): void {
    if (!confirm('Unlink your GitHub account? This may affect connected repositories.')) return;
    this.working = true;
    this.workspace.unlinkGithub?.().subscribe({
      next: () => {
        this.working = false;
        this.account = null;
        this.toastr.success('GitHub account unlinked');
      },
      error: (err) => {
        this.working = false;
        this.toastr.error(err?.error?.error || 'Could not unlink account');
      },
    });
  }
}
