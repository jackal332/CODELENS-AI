import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { DatePipe } from '@angular/common';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { AuditService } from '../../../core/services/audit.service';
import { AuditEvent } from '../../../core/models';

interface KpiData {
  totalUsers: number;
  activeUsers7d: number;
  disabledUsers: number;
  pendingInvitations: number;
  reposConnected: number;
  reposFailed: number;
  prsReviewed30d: number;
  openCritical: number;
  failedWebhooks24h: number;
  aiSpendMonth: number;
  aiBudget: number;
}

interface AttentionItem {
  icon: string;
  message: string;
  link: string;
  severity: 'warn' | 'error';
}

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTableModule, DatePipe, StatCardComponent, SkeletonLoaderComponent],
  template: `
    <div class="admin-overview">
      <div class="page-head">
        <h1>Admin Overview</h1>
        <p class="muted">Organization health at a glance.</p>
      </div>

      @if (loading) {
        <app-skeleton-loader rows="4" />
      } @else {
        <div class="kpi-grid">
          <app-stat-card label="Total users" [value]="kpi.totalUsers" icon="group" />
          <app-stat-card label="Active (7 days)" [value]="kpi.activeUsers7d" icon="person_check" />
          <app-stat-card label="Disabled users" [value]="kpi.disabledUsers" icon="person_off" />
          <app-stat-card label="Pending invites" [value]="kpi.pendingInvitations" icon="mail" />
          <app-stat-card label="Connected repos" [value]="kpi.reposConnected" icon="folder_open" />
          <app-stat-card label="Failed repos" [value]="kpi.reposFailed" icon="link_off" [warn]="kpi.reposFailed > 0" />
          <app-stat-card label="PRs reviewed (30d)" [value]="kpi.prsReviewed30d" icon="rate_review" />
          <app-stat-card label="Open critical findings" [value]="kpi.openCritical" icon="bug_report" [warn]="kpi.openCritical > 0" />
          <app-stat-card label="Failed webhooks (24h)" [value]="kpi.failedWebhooks24h" icon="webhook" [warn]="kpi.failedWebhooks24h > 0" />
          <app-stat-card label="AI spend this month" [value]="'$' + kpi.aiSpendMonth.toFixed(2)" icon="smart_toy" />
        </div>

        @if (attentionItems.length > 0) {
          <div class="attention-panel">
            <div class="panel-head"><mat-icon>notification_important</mat-icon><h2>Needs attention</h2></div>
            <ul class="attention-list">
              @for (item of attentionItems; track item.message) {
                <li [attr.data-severity]="item.severity">
                  <mat-icon>{{ item.icon }}</mat-icon>
                  <span>{{ item.message }}</span>
                  <a mat-button [routerLink]="item.link">Fix →</a>
                </li>
              }
            </ul>
          </div>
        }

        <div class="panel">
          <div class="panel-head">
            <h2>Latest audit events</h2>
            <a mat-button routerLink="/audit-log">View all</a>
          </div>
          <table mat-table [dataSource]="latestAudit" class="full">
            <ng-container matColumnDef="time">
              <th mat-header-cell *matHeaderCellDef>Time</th>
              <td mat-cell *matCellDef="let e">{{ e.createdAt | date:'medium' }}</td>
            </ng-container>
            <ng-container matColumnDef="actor">
              <th mat-header-cell *matHeaderCellDef>Actor</th>
              <td mat-cell *matCellDef="let e">{{ e.actorId || 'System' }}</td>
            </ng-container>
            <ng-container matColumnDef="action">
              <th mat-header-cell *matHeaderCellDef>Action</th>
              <td mat-cell *matCellDef="let e"><code>{{ e.action }}</code></td>
            </ng-container>
            <ng-container matColumnDef="entity">
              <th mat-header-cell *matHeaderCellDef>Entity</th>
              <td mat-cell *matCellDef="let e">{{ e.entityType }} {{ e.entityId }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="auditCols"></tr>
            <tr mat-row *matRowDef="let r; columns: auditCols"></tr>
          </table>
        </div>

        <div class="quick-actions">
          <h2>Quick actions</h2>
          <div class="actions-row">
            <a mat-stroked-button routerLink="/repositories/connect">
              <mat-icon>add_circle</mat-icon> Connect repository
            </a>
            <a mat-stroked-button routerLink="/admin/invitations">
              <mat-icon>person_add</mat-icon> Invite team member
            </a>
            <a mat-stroked-button routerLink="/audit-log">
              <mat-icon>history</mat-icon> Audit log
            </a>
            <a mat-stroked-button routerLink="/admin/api-keys">
              <mat-icon>vpn_key</mat-icon> Manage API keys
            </a>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .admin-overview { display: grid; gap: 1.5rem; }
    .page-head h1 { font-family: var(--cl-display); margin: 0 0 0.25rem; font-size: 1.5rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.25rem; display: grid; gap: 0.75rem; }
    .panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
    .panel-head mat-icon { color: var(--cl-primary); }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.1rem; }
    .full { width: 100%; }
    code { font-family: monospace; font-size: 0.85rem; }
    .attention-panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.25rem; }
    .attention-list { list-style: none; padding: 0; margin: 0.75rem 0 0; display: grid; gap: 0.5rem; }
    .attention-list li { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.9rem; }
    .attention-list li[data-severity="warn"] { background: #fef3c7; }
    .attention-list li[data-severity="error"] { background: #fee2e2; }
    .attention-list li mat-icon { font-size: 1.1rem; height: 1.1rem; width: 1.1rem; }
    .attention-list li[data-severity="warn"] mat-icon { color: #d97706; }
    .attention-list li[data-severity="error"] mat-icon { color: #dc2626; }
    .quick-actions { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.25rem; display: grid; gap: 0.75rem; }
    .actions-row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  `],
})
export class AdminOverviewComponent implements OnInit {
  private readonly workspace = inject(WorkspaceService);
  private readonly audit = inject(AuditService);

  loading = true;
  kpi: KpiData = {
    totalUsers: 0, activeUsers7d: 0, disabledUsers: 0, pendingInvitations: 0,
    reposConnected: 0, reposFailed: 0, prsReviewed30d: 0, openCritical: 0,
    failedWebhooks24h: 0, aiSpendMonth: 0, aiBudget: 100,
  };
  attentionItems: AttentionItem[] = [];
  latestAudit: AuditEvent[] = [];
  auditCols = ['time', 'actor', 'action', 'entity'];

  ngOnInit(): void {
    this.workspace.adminOverview?.().subscribe({
      next: (data) => {
        this.loading = false;
        if (data) {
          Object.assign(this.kpi, data);
          this.buildAttentionItems();
        }
      },
      error: () => (this.loading = false),
    });
    this.audit.query({ size: 5 }).subscribe({
      next: (page) => (this.latestAudit = page.content || []),
      error: () => {},
    });
  }

  private buildAttentionItems(): void {
    this.attentionItems = [];
    if (this.kpi.reposFailed > 0) {
      this.attentionItems.push({ icon: 'link_off', message: `${this.kpi.reposFailed} repository connections failed`, link: '/admin/repositories', severity: 'error' });
    }
    if (this.kpi.failedWebhooks24h > 5) {
      this.attentionItems.push({ icon: 'webhook', message: `${this.kpi.failedWebhooks24h} failed webhook deliveries in the last 24 hours`, link: '/admin/repositories', severity: 'warn' });
    }
    if (this.kpi.aiBudget > 0 && this.kpi.aiSpendMonth / this.kpi.aiBudget > 0.8) {
      this.attentionItems.push({ icon: 'smart_toy', message: `AI budget is above 80% this month`, link: '/admin/ai-usage', severity: 'warn' });
    }
  }
}
