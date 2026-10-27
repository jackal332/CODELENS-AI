import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { RepositoryService } from '../../../core/services/repository.service';

interface WebhookDelivery {
  id: string;
  event: string;
  result: 'success' | 'failure' | 'pending';
  responseCode?: number;
  deliveredAt: string;
}

@Component({
  selector: 'app-repository-connection',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    DatePipe,
    TitleCasePipe,
  ],
  template: `
    <div class="connection-wrap">
      <div class="section-head">
        <div>
          <h2>Connection</h2>
          <p class="muted">Webhook status, diagnostics, and connection management.</p>
        </div>
        <div class="head-actions">
          <button mat-stroked-button (click)="testConnection()" [disabled]="testing">
            @if (testing) { <mat-spinner diameter="16" /> } @else { <mat-icon>wifi_tethering</mat-icon> }
            Test connection
          </button>
          <button mat-stroked-button (click)="reconnect()" [disabled]="reconnecting">
            <mat-icon>refresh</mat-icon>
            Reconnect
          </button>
          <button mat-stroked-button color="warn" (click)="disconnect()">
            <mat-icon>link_off</mat-icon>
            Disconnect
          </button>
        </div>
      </div>

      @if (loading) {
        <p class="muted">Loading connection info…</p>
      } @else if (repo) {
        <div class="status-card">
          <div class="status-row">
            <span class="label">Status</span>
            <span class="status-badge" [attr.data-status]="repo.webhookStatus">
              {{ repo.webhookStatus | titlecase }}
            </span>
          </div>
          <div class="status-row">
            <span class="label">Last review</span>
            <span>{{ repo.lastReviewAt ? (repo.lastReviewAt | date:'medium') : '—' }}</span>
          </div>
        </div>
      }

      <mat-divider />

      <h3>Recent webhook deliveries</h3>
      @if (loadingDeliveries) {
        <p class="muted">Loading deliveries…</p>
      } @else if (deliveries.length === 0) {
        <p class="muted">No webhook deliveries yet.</p>
      } @else {
        <table mat-table [dataSource]="deliveries" class="full">
          <ng-container matColumnDef="time">
            <th mat-header-cell *matHeaderCellDef>Time</th>
            <td mat-cell *matCellDef="let d">{{ d.deliveredAt | date:'medium' }}</td>
          </ng-container>
          <ng-container matColumnDef="event">
            <th mat-header-cell *matHeaderCellDef>Event</th>
            <td mat-cell *matCellDef="let d"><code>{{ d.event }}</code></td>
          </ng-container>
          <ng-container matColumnDef="result">
            <th mat-header-cell *matHeaderCellDef>Result</th>
            <td mat-cell *matCellDef="let d">
              <span class="result-badge" [attr.data-result]="d.result">{{ d.result }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="code">
            <th mat-header-cell *matHeaderCellDef>Response</th>
            <td mat-cell *matCellDef="let d">{{ d.responseCode ?? '—' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="deliveryCols"></tr>
          <tr mat-row *matRowDef="let r; columns: deliveryCols"></tr>
        </table>
      }
    </div>
  `,
  styles: [`
    .connection-wrap { display: grid; gap: 1.25rem; }
    .section-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    .head-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.1rem; }
    h3 { font-family: var(--cl-display); margin: 0; font-size: 1rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .status-card { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 8px; padding: 1rem; display: grid; gap: 0.5rem; }
    .status-row { display: flex; align-items: center; gap: 1rem; font-size: 0.9rem; }
    .label { color: var(--cl-muted); min-width: 90px; }
    .status-badge { padding: 3px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 500; }
    .status-badge[data-status="active"] { background: #dcfce7; color: #166534; }
    .status-badge[data-status="failed"] { background: #fee2e2; color: #991b1b; }
    .status-badge[data-status="pending"] { background: #fef3c7; color: #92400e; }
    .result-badge { padding: 2px 8px; border-radius: 9999px; font-size: 0.8rem; }
    .result-badge[data-result="success"] { background: #dcfce7; color: #166534; }
    .result-badge[data-result="failure"] { background: #fee2e2; color: #991b1b; }
    .result-badge[data-result="pending"] { background: #fef3c7; color: #92400e; }
    .full { width: 100%; }
    code { font-family: monospace; font-size: 0.85rem; }
  `],
})
export class RepositoryConnectionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly repoService = inject(RepositoryService);
  private readonly toastr = inject(ToastrService);

  repoId = '';
  loading = true;
  loadingDeliveries = true;
  testing = false;
  reconnecting = false;
  repo: { webhookStatus?: string; lastReviewAt?: string } | null = null;
  deliveries: WebhookDelivery[] = [];
  deliveryCols = ['time', 'event', 'result', 'code'];

  ngOnInit(): void {
    this.repoId = this.route.parent?.snapshot.paramMap.get('id') ?? '';
    this.repoService.getById(this.repoId).subscribe({
      next: (r) => {
        this.loading = false;
        this.repo = r;
      },
      error: () => (this.loading = false),
    });
    this.repoService.webhookDeliveries?.(this.repoId).subscribe({
      next: (d) => {
        this.loadingDeliveries = false;
        this.deliveries = d.map((item: any) => ({ ...item, result: (item.result === 'success' ? 'success' : item.result === 'failure' ? 'failure' : 'pending') as 'success' | 'failure' | 'pending' }));
      },
      error: () => (this.loadingDeliveries = false),
    });
  }

  testConnection(): void {
    this.testing = true;
    this.repoService.testConnection?.(this.repoId).subscribe({
      next: (res) => {
        this.testing = false;
        this.toastr.success(res?.message || 'Connection test successful');
      },
      error: (err) => {
        this.testing = false;
        this.toastr.error(err?.error?.error || 'Connection test failed');
      },
    });
  }

  reconnect(): void {
    this.reconnecting = true;
    this.repoService.reconnect?.(this.repoId).subscribe({
      next: () => {
        this.reconnecting = false;
        this.toastr.success('Reconnected successfully');
      },
      error: (err) => {
        this.reconnecting = false;
        this.toastr.error(err?.error?.error || 'Reconnect failed');
      },
    });
  }

  disconnect(): void {
    const name = prompt('Type the repository name to confirm disconnect:');
    if (!name) return;
    this.repoService.disconnect?.(this.repoId).subscribe({
      next: () => this.toastr.success('Repository disconnected'),
      error: (err) => this.toastr.error(err?.error?.error || 'Disconnect failed'),
    });
  }
}
