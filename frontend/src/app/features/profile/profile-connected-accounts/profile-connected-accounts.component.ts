import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { CommonModule } from '@angular/common';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { AuthService } from '../../../core/services/auth.service';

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
  imports: [MatButtonModule, MatIconModule, MatDividerModule, MatTabsModule, DatePipe, CommonModule],
  template: `
    <div class="connected-accounts-wrapper">
      <h2 class="section-heading">Connected accounts</h2>
      <p class="section-description">Manage the external accounts linked to your CodeLens profile.</p>
      <mat-divider />

      <mat-tab-group>
        <!-- GitHub Tab -->
        <mat-tab label="GitHub">
          @if (loadingGithub) {
            <p class="muted">Loading…</p>
          } @else if (!accounts.github) {
            <div class="empty-state">
              <mat-icon class="empty-icon">github</mat-icon>
              <p>No GitHub account connected.</p>
              <button mat-flat-button color="primary" (click)="connectGithub()" [disabled]="workingGithub">
                <mat-icon>code</mat-icon>
                Connect GitHub
              </button>
            </div>
          } @else {
            <div class="account-card">
              <div class="account-header">
                @if (accounts.github.avatarUrl) {
                  <img [src]="accounts.github.avatarUrl" [alt]="accounts.github.login" class="avatar" />
                } @else {
                  <div class="avatar-placeholder"><mat-icon>account_circle</mat-icon></div>
                }
                <div class="account-info">
                  <p class="login">{{ accounts.github.login }}</p>
                  <p class="muted provider">GitHub</p>
                </div>
                <span class="token-badge" [attr.data-status]="accounts.github.tokenStatus">
                  {{ tokenLabel(accounts.github.tokenStatus) }}
                </span>
              </div>
              <mat-divider />
              <div class="permissions">
                <p class="label">Permissions granted</p>
                <ul>
                  @for (scope of accounts.github.scopes; track scope) {
                    <li><mat-icon>check_circle</mat-icon> {{ scope }}</li>
                  }
                </ul>
              </div>
              @if (accounts.github.lastUsedAt) {
                <p class="muted small">Last used {{ accounts.github.lastUsedAt | date:'medium' }}</p>
              }
              <div class="account-actions">
                <button mat-stroked-button (click)="reconnectGithub()" [disabled]="workingGithub">
                  <mat-icon>refresh</mat-icon>
                  Re-authorize
                </button>
                <button mat-button color="warn" (click)="unlinkGithub()" [disabled]="workingGithub">
                  <mat-icon>link_off</mat-icon>
                  Unlink
                </button>
              </div>
            </div>
          }
        </mat-tab>

        <!-- GitLab Tab -->
        <mat-tab label="GitLab">
          <div class="empty-state">
            <mat-icon class="empty-icon">lab_profile</mat-icon>
            <p>GitLab integration coming soon.</p>
          </div>
        </mat-tab>

        <!-- Bitbucket Tab -->
        <mat-tab label="Bitbucket">
          <div class="empty-state">
            <mat-icon class="empty-icon">integration_instructions</mat-icon>
            <p>Bitbucket integration coming soon.</p>
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    .connected-accounts-wrapper {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .section-heading {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
      color: #333;
    }
    .section-description {
      font-size: 0.9rem;
      color: #999;
      margin: 0;
    }
    .muted { color: #999; margin: 0; font-size: 0.875rem; }
    .empty-state { 
      display: flex; 
      flex-direction: column; 
      align-items: center; 
      gap: 0.75rem; 
      padding: 2rem;
      text-align: center;
    }
    .empty-icon { 
      font-size: 3rem; 
      height: 3rem; 
      width: 3rem; 
      color: #ccc; 
    }
    .account-card { 
      display: grid; 
      gap: 1rem; 
      padding: 1rem;
    }
    .account-header { 
      display: flex; 
      align-items: center; 
      gap: 0.75rem; 
    }
    .avatar { 
      width: 48px; 
      height: 48px; 
      border-radius: 50%; 
    }
    .avatar-placeholder { 
      width: 48px; 
      height: 48px; 
      border-radius: 50%; 
      background: #e0e0e0; 
      display: flex; 
      align-items: center; 
      justify-content: center; 
    }
    .account-info { 
      flex: 1; 
    }
    .login { 
      font-weight: 600; 
      margin: 0; 
    }
    .provider { 
      font-size: 0.8rem; 
    }
    .token-badge { 
      padding: 3px 10px; 
      border-radius: 9999px; 
      font-size: 0.8rem; 
      font-weight: 500; 
    }
    .token-badge[data-status="valid"] { 
      background: #dcfce7; 
      color: #166534; 
    }
    .token-badge[data-status="expired"] { 
      background: #fef3c7; 
      color: #92400e; 
    }
    .token-badge[data-status="revoked"] { 
      background: #fee2e2; 
      color: #991b1b; 
    }
    .permissions { 
      display: grid; 
      gap: 0.4rem; 
    }
    .label { 
      font-weight: 600; 
      margin: 0; 
      font-size: 0.875rem; 
    }
    .permissions ul { 
      list-style: none; 
      padding: 0; 
      margin: 0; 
      display: grid; 
      gap: 0.3rem; 
    }
    .permissions li { 
      display: flex; 
      align-items: center; 
      gap: 0.4rem; 
      font-size: 0.875rem; 
      color: #999; 
    }
    .permissions mat-icon { 
      font-size: 1rem; 
      height: 1rem; 
      width: 1rem; 
      color: #059669; 
    }
    .small { 
      font-size: 0.8rem; 
    }
    .account-actions { 
      display: flex; 
      gap: 0.75rem; 
      flex-wrap: wrap; 
    }
    button {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
  `],
})
export class ProfileConnectedAccountsComponent implements OnInit {
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);

  loadingGithub = true;
  workingGithub = false;
  accounts: { github?: ConnectedAccount } = {};

  ngOnInit(): void {
    this.loadAccounts();
  }

  loadAccounts(): void {
    this.loadingGithub = true;
    this.workspace.getConnectedAccounts?.().subscribe({
      next: (acc) => {
        this.loadingGithub = false;
        this.accounts = acc || {};
      },
      error: (err) => {
        this.loadingGithub = false;
        console.error('Failed to load connected accounts:', err);
      },
    });
  }

  tokenLabel(status: string): string {
    return { valid: 'Valid', expired: 'Expired', revoked: 'Revoked' }[status] ?? status;
  }

  connectGithub(): void {
    const profile = this.authService.profile?.();
    if (!profile?.id) {
      this.toastr.error('User profile not loaded');
      return;
    }
    this.workingGithub = true;
    this.http.get<{ redirectUrl: string }>('/api/auth/oauth/github/login', {
      params: { userId: profile.id }
    }).subscribe({
      next: (response) => {
        this.workingGithub = false;
        if (response.redirectUrl) {
          window.location.href = response.redirectUrl;
        }
      },
      error: (err) => {
        this.workingGithub = false;
        this.toastr.error(err?.error?.message || 'Failed to connect GitHub');
      }
    });
  }

  reconnectGithub(): void {
    this.workingGithub = true;
    window.location.href = '/api/auth/oauth/github/login';
  }

  unlinkGithub(): void {
    if (!confirm('Unlink your GitHub account? This may affect connected repositories.')) return;
    this.workingGithub = true;
    this.workspace.unlinkGithub?.().subscribe({
      next: () => {
        this.workingGithub = false;
        this.accounts.github = undefined;
        this.toastr.success('GitHub account unlinked');
      },
      error: (err) => {
        this.workingGithub = false;
        this.toastr.error(err?.error?.error || 'Could not unlink account');
      },
    });
  }
}
