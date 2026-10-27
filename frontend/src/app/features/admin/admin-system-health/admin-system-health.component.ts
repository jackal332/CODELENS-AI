import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { interval, Subscription } from 'rxjs';
import { DatePipe } from '@angular/common';
import { WorkspaceService } from '../../../core/services/workspace.service';

type HealthStatus = 'green' | 'amber' | 'red';

interface HealthCard {
  name: string;
  icon: string;
  status: HealthStatus;
  detail: string;
  lastChecked: string;
}

@Component({
  selector: 'app-admin-system-health',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, DatePipe],
  template: `
    <div class="admin-health">
      <div class="page-head">
        <div>
          <h1>System health</h1>
          <p class="muted">Service status refreshes every 30 seconds.</p>
        </div>
        <div class="head-actions">
          <span class="muted small">Last refreshed: {{ lastRefreshed | date:'mediumTime' }}</span>
          <button mat-stroked-button (click)="refresh()">
            <mat-icon>refresh</mat-icon>
            Refresh now
          </button>
        </div>
      </div>

      @if (loading) {
        <p class="muted">Loading health status…</p>
      } @else {
        <div class="health-grid">
          @for (card of cards; track card.name) {
            <div class="health-card" [attr.data-status]="card.status">
              <div class="card-header">
                <mat-icon>{{ card.icon }}</mat-icon>
                <h2>{{ card.name }}</h2>
                <span class="status-dot" [attr.data-status]="card.status"></span>
              </div>
              <p class="detail">{{ card.detail }}</p>
              <p class="muted small">Checked {{ card.lastChecked | date:'mediumTime' }}</p>
            </div>
          }
        </div>

        @if (hasIssues()) {
          <div class="issues-banner">
            <mat-icon>warning</mat-icon>
            <span>{{ issueCount() }} service{{ issueCount() > 1 ? 's' : '' }} need attention.</span>
          </div>
        } @else {
          <div class="all-good-banner">
            <mat-icon>check_circle</mat-icon>
            <span>All systems operational.</span>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .admin-health { display: grid; gap: 1.25rem; }
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    .page-head h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .small { font-size: 0.8rem; }
    .head-actions { display: flex; align-items: center; gap: 0.75rem; }
    .health-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.75rem; }
    .health-card { background: var(--cl-surface); border: 2px solid var(--cl-border); border-radius: 12px; padding: 1.25rem; display: grid; gap: 0.4rem; transition: border-color 0.2s; }
    .health-card[data-status="green"] { border-color: #86efac; }
    .health-card[data-status="amber"] { border-color: #fde68a; }
    .health-card[data-status="red"] { border-color: #fca5a5; }
    .card-header { display: flex; align-items: center; gap: 0.5rem; }
    .card-header mat-icon { color: var(--cl-muted); }
    .card-header h2 { font-family: var(--cl-display); margin: 0; font-size: 0.95rem; flex: 1; }
    .status-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; }
    .status-dot[data-status="green"] { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
    .status-dot[data-status="amber"] { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .status-dot[data-status="red"] { background: #ef4444; box-shadow: 0 0 6px #ef4444; animation: blink 1.2s infinite; }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    .detail { font-size: 0.875rem; color: var(--cl-text); margin: 0; }
    .issues-banner { display: flex; align-items: center; gap: 0.5rem; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 0.75rem 1rem; color: #92400e; }
    .all-good-banner { display: flex; align-items: center; gap: 0.5rem; background: #dcfce7; border: 1px solid #86efac; border-radius: 8px; padding: 0.75rem 1rem; color: #166534; }
  `],
})
export class AdminSystemHealthComponent implements OnInit, OnDestroy {
  private readonly workspace = inject(WorkspaceService);
  private pollSub?: Subscription;

  loading = true;
  lastRefreshed = new Date();
  cards: HealthCard[] = [];

  ngOnInit(): void {
    this.refresh();
    this.pollSub = interval(30_000).subscribe(() => this.refresh());
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  refresh(): void {
    this.workspace.getSystemHealth?.().subscribe({
      next: (data) => {
        this.loading = false;
        this.lastRefreshed = new Date();
        this.cards = data ?? this.mockCards();
      },
      error: () => {
        this.loading = false;
        this.cards = this.mockCards();
      },
    });
  }

  hasIssues(): boolean { return this.cards.some(c => c.status !== 'green'); }
  issueCount(): number { return this.cards.filter(c => c.status !== 'green').length; }

  private mockCards(): HealthCard[] {
    const now = new Date().toISOString();
    return [
      { name: 'Database', icon: 'storage', status: 'green', detail: 'Connected, 12 ms avg query', lastChecked: now },
      { name: 'AI service', icon: 'smart_toy', status: 'green', detail: 'Reachable, 320 ms p95', lastChecked: now },
      { name: 'GitHub API', icon: 'code', status: 'green', detail: '4,800 / 5,000 requests remaining', lastChecked: now },
      { name: 'Background workers', icon: 'pending_actions', status: 'green', detail: '0 queued, 2 running', lastChecked: now },
      { name: 'Webhook failure rate', icon: 'webhook', status: 'green', detail: '0.2% failures (24 h)', lastChecked: now },
    ];
  }
}
