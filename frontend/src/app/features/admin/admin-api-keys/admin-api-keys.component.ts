import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { Clipboard } from '@angular/cdk/clipboard';
import { DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface OrgApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  lastUsedAt?: string;
  expiresAt?: string;
}

@Component({
  selector: 'app-admin-api-keys',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
    DatePipe,
  ],
  template: `
    <div class="admin-api-keys">
      <div class="page-head">
        <div>
          <h1>API keys</h1>
          <p class="muted">Organization-level API keys and webhook secret rotation.</p>
        </div>
        <button mat-flat-button color="primary" (click)="showCreate = !showCreate">
          <mat-icon>add</mat-icon>
          Create API key
        </button>
      </div>

      @if (showCreate) {
        <div class="panel">
          <h2>New API key</h2>
          <form [formGroup]="createForm" (ngSubmit)="createKey()">
            <mat-form-field appearance="outline" class="full">
              <mat-label>Key name</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>Scopes</mat-label>
              <mat-select formControlName="scopes" multiple>
                <mat-option value="reviews:read">reviews:read</mat-option>
                <mat-option value="repositories:read">repositories:read</mat-option>
                <mat-option value="findings:read">findings:read</mat-option>
                <mat-option value="analytics:read">analytics:read</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Expiry</mat-label>
              <mat-select formControlName="expiryDays">
                <mat-option [value]="30">30 days</mat-option>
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

      @if (newKey) {
        <div class="new-key-banner" role="alert">
          <mat-icon>warning</mat-icon>
          <div>
            <strong>Copy this key now — it won't be shown again.</strong>
            <div class="key-value">
              <code>{{ newKey }}</code>
              <button mat-icon-button (click)="copyKey()" aria-label="Copy">
                <mat-icon>content_copy</mat-icon>
              </button>
            </div>
          </div>
        </div>
      }

      <div class="panel">
        <h2>Active keys</h2>
        @if (loading) {
          <p class="muted">Loading…</p>
        } @else if (keys.length === 0) {
          <p class="muted">No API keys created yet.</p>
        } @else {
          <table mat-table [dataSource]="keys" class="full">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let k"><strong>{{ k.name }}</strong><div class="prefix muted">{{ k.prefix }}…</div></td>
            </ng-container>
            <ng-container matColumnDef="scopes">
              <th mat-header-cell *matHeaderCellDef>Scopes</th>
              <td mat-cell *matCellDef="let k">{{ k.scopes.join(', ') }}</td>
            </ng-container>
            <ng-container matColumnDef="lastUsed">
              <th mat-header-cell *matHeaderCellDef>Last used</th>
              <td mat-cell *matCellDef="let k">{{ k.lastUsedAt ? (k.lastUsedAt | date:'mediumDate') : 'Never' }}</td>
            </ng-container>
            <ng-container matColumnDef="expires">
              <th mat-header-cell *matHeaderCellDef>Expires</th>
              <td mat-cell *matCellDef="let k">{{ k.expiresAt | date:'mediumDate' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let k">
                <button mat-button color="warn" (click)="revokeKey(k)">Revoke</button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        }
      </div>

      <!-- Webhook secrets -->
      <div class="panel">
        <h2>Webhook secrets</h2>
        <p class="muted">Rotating updates all connected repositories. Repositories that fail to update are listed.</p>
        <button mat-stroked-button color="warn" (click)="rotateWebhookSecrets()" [disabled]="rotating">
          <mat-icon>autorenew</mat-icon>
          {{ rotating ? 'Rotating…' : 'Rotate webhook secrets' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .admin-api-keys { display: grid; gap: 1.25rem; }
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    h2 { font-family: var(--cl-display); margin: 0 0 0.5rem; font-size: 1.1rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 0.75rem; }
    form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .form-actions { display: flex; gap: 0.75rem; }
    .new-key-banner { display: flex; gap: 0.75rem; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 1rem; }
    .new-key-banner mat-icon { color: #d97706; flex-shrink: 0; }
    .key-value { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.4rem; }
    .key-value code { font-family: monospace; font-size: 0.85rem; word-break: break-all; }
    .prefix { font-size: 0.8rem; font-family: monospace; }
  `],
})
export class AdminApiKeysComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly clipboard = inject(Clipboard);
  private readonly toastr = inject(ToastrService);

  keys: OrgApiKey[] = [];
  loading = true;
  showCreate = false;
  creating = false;
  rotating = false;
  newKey = '';
  cols = ['name', 'scopes', 'lastUsed', 'expires', 'actions'];

  readonly createForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    scopes: [['reviews:read'] as string[]],
    expiryDays: [365],
  });

  ngOnInit(): void {
    this.loadKeys();
  }

  loadKeys(): void {
    this.workspace.listOrgApiKeys?.().subscribe({ next: (k) => { this.keys = k.map(item => ({ ...item, scopes: Array.isArray(item.scopes) ? item.scopes : [item.scopes] })); this.loading = false; }, error: () => (this.loading = false) });
  }

  createKey(): void {
    this.creating = true;
    const v = this.createForm.getRawValue();
    this.workspace.createOrgApiKey?.(v.name, v.scopes, v.expiryDays).subscribe({
      next: (res) => {
        this.creating = false;
        this.newKey = res.token;
        this.showCreate = false;
        this.createForm.reset({ name: '', scopes: ['reviews:read'], expiryDays: 365 });
        this.loadKeys();
      },
      error: (err) => { this.creating = false; this.toastr.error(err?.error?.error || 'Could not create key'); },
    });
  }

  copyKey(): void {
    this.clipboard.copy(this.newKey);
    this.toastr.success('Key copied');
  }

  revokeKey(key: OrgApiKey): void {
    if (!confirm(`Revoke key "${key.name}"?`)) return;
    this.workspace.revokeOrgApiKey?.(key.id).subscribe({
      next: () => { this.keys = this.keys.filter(k => k.id !== key.id); this.toastr.success('Key revoked'); },
      error: () => this.toastr.error('Could not revoke key'),
    });
  }

  rotateWebhookSecrets(): void {
    if (!confirm('Rotate webhook secrets for all connected repositories?')) return;
    this.rotating = true;
    this.workspace.rotateWebhookSecrets?.().subscribe({
      next: () => { this.rotating = false; this.toastr.success('Webhook secrets rotated'); },
      error: () => { this.rotating = false; this.toastr.error('Rotation failed for some repositories'); },
    });
  }
}
