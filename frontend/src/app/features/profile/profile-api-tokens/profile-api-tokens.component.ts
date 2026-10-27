import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { Clipboard } from '@angular/cdk/clipboard';
import { DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface ApiToken {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string;
  expiresAt?: string;
}

@Component({
  selector: 'app-profile-api-tokens',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatTableModule,
    MatDividerModule,
    DatePipe,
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

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>API tokens</h2>
            <p class="muted">Personal tokens for API access. Maximum 10 active tokens.</p>
          </div>
          @if (tokens.length < 10) {
            <button mat-flat-button color="primary" (click)="showCreate = !showCreate">
              <mat-icon>add</mat-icon>
              Create token
            </button>
          } @else {
            <button mat-flat-button color="primary" disabled matTooltip="Limit of 10 active tokens reached">
              <mat-icon>add</mat-icon>
              Create token
            </button>
          }
        </div>

        @if (showCreate) {
          <div class="create-form">
            <h3>New token</h3>
            <form [formGroup]="createForm" (ngSubmit)="createToken()">
              <mat-form-field appearance="outline" class="full">
                <mat-label>Token name</mat-label>
                <input matInput formControlName="name" placeholder="e.g. CI pipeline" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="full">
                <mat-label>Expiry</mat-label>
                <mat-select formControlName="expiryDays">
                  <mat-option [value]="30">30 days</mat-option>
                  <mat-option [value]="60">60 days</mat-option>
                  <mat-option [value]="90">90 days</mat-option>
                  <mat-option [value]="365">1 year</mat-option>
                </mat-select>
              </mat-form-field>
              <div class="form-actions">
                <button mat-flat-button color="primary" type="submit" [disabled]="createForm.invalid || creating">Generate</button>
                <button mat-button type="button" (click)="showCreate = false">Cancel</button>
              </div>
            </form>
          </div>
        }

        @if (newToken) {
          <div class="new-token-banner" role="alert">
            <mat-icon>warning</mat-icon>
            <div>
              <strong>Copy your token now — it won't be shown again.</strong>
              <div class="token-value">
                <code>{{ newToken }}</code>
                <button mat-icon-button (click)="copyToken()" aria-label="Copy token">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
            </div>
          </div>
        }

        <mat-divider />

        @if (tokens.length === 0) {
          <p class="muted center">No API tokens yet.</p>
        } @else {
          <table mat-table [dataSource]="tokens" class="full">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let t"><strong>{{ t.name }}</strong><div class="prefix muted">{{ t.prefix }}…</div></td>
            </ng-container>
            <ng-container matColumnDef="scopes">
              <th mat-header-cell *matHeaderCellDef>Scopes</th>
              <td mat-cell *matCellDef="let t">{{ t.scopes.join(', ') }}</td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let t">{{ t.createdAt | date:'mediumDate' }}</td>
            </ng-container>
            <ng-container matColumnDef="lastUsed">
              <th mat-header-cell *matHeaderCellDef>Last used</th>
              <td mat-cell *matCellDef="let t">{{ t.lastUsedAt ? (t.lastUsedAt | date:'mediumDate') : 'Never' }}</td>
            </ng-container>
            <ng-container matColumnDef="expires">
              <th mat-header-cell *matHeaderCellDef>Expires</th>
              <td mat-cell *matCellDef="let t">{{ t.expiresAt | date:'mediumDate' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let t">
                <button mat-button color="warn" (click)="revoke(t)">Revoke</button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        }
      </div>
    </section>
  `,
  styles: [`
    .profile-wrap { display: grid; gap: 1.25rem; max-width: 800px; }
    .profile-tabs { display: flex; flex-wrap: wrap; gap: 0.25rem; border-bottom: 1px solid var(--cl-border); padding-bottom: 0.5rem; }
    .profile-tabs a { padding: 0.4rem 0.85rem; border-radius: 6px; font-size: 0.9rem; text-decoration: none; color: var(--cl-muted); }
    .profile-tabs a.active { background: var(--cl-primary); color: #fff; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 1rem; }
    .panel-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem; }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.15rem; }
    h3 { font-family: var(--cl-display); margin: 0 0 0.75rem; font-size: 1rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .create-form { border: 1px solid var(--cl-border); border-radius: 8px; padding: 1rem; background: color-mix(in srgb, var(--cl-primary) 5%, transparent); }
    form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .form-actions { display: flex; gap: 0.75rem; }
    .new-token-banner { display: flex; gap: 0.75rem; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 1rem; }
    .new-token-banner mat-icon { color: #d97706; flex-shrink: 0; }
    .token-value { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.4rem; }
    .token-value code { font-family: monospace; font-size: 0.85rem; word-break: break-all; }
    .center { text-align: center; padding: 1.5rem 0; }
    .prefix { font-size: 0.8rem; font-family: monospace; }
  `],
})
export class ProfileApiTokensComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly clipboard = inject(Clipboard);
  private readonly toastr = inject(ToastrService);

  tokens: ApiToken[] = [];
  showCreate = false;
  creating = false;
  newToken = '';
  cols = ['name', 'scopes', 'created', 'lastUsed', 'expires', 'actions'];

  readonly createForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    expiryDays: [90, Validators.required],
  });

  ngOnInit(): void {
    this.loadTokens();
  }

  loadTokens(): void {
    this.workspace.listApiTokens?.().subscribe({ next: (t) => (this.tokens = t.map(item => ({ ...item, scopes: Array.isArray(item.scopes) ? item.scopes : [item.scopes] }))), error: () => {} });
  }

  createToken(): void {
    this.creating = true;
    const { name, expiryDays } = this.createForm.getRawValue();
    this.workspace.createApiToken?.(name, expiryDays).subscribe({
      next: (res) => {
        this.creating = false;
        this.newToken = res.token;
        this.showCreate = false;
        this.createForm.reset({ name: '', expiryDays: 90 });
        this.loadTokens();
      },
      error: (err) => {
        this.creating = false;
        this.toastr.error(err?.error?.error || 'Could not create token');
      },
    });
  }

  copyToken(): void {
    this.clipboard.copy(this.newToken);
    this.toastr.success('Token copied to clipboard');
  }

  revoke(token: ApiToken): void {
    if (!confirm(`Revoke token "${token.name}"? This cannot be undone.`)) return;
    this.workspace.revokeApiToken?.(token.id).subscribe({
      next: () => {
        this.tokens = this.tokens.filter(t => t.id !== token.id);
        this.toastr.success('Token revoked');
      },
      error: () => this.toastr.error('Could not revoke token'),
    });
  }
}
