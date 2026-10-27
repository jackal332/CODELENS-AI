import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { AuditService } from '../../../core/services/audit.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, QualityTrendPoint, Repository, AuditEvent } from '../../../core/models';
import { DatePipe, DecimalPipe } from '@angular/common';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatIconModule, MatTableModule, BaseChartDirective,
    StatCardComponent, SkeletonLoaderComponent, EmptyStateComponent, DatePipe, DecimalPipe,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  private readonly audit = inject(AuditService);
  private readonly workspace = inject(WorkspaceService);

  loading = true;
  stats: DashboardStats | null = null;
  repositories: Repository[] = [];
  activity: AuditEvent[] = [];
  loginAttempts: Array<{ email: string; success: boolean; ipAddress?: string; createdAt: string }> = [];
  range: 30 | 90 = 30;
  displayedColumns = ['fullName', 'qualityScore', 'gatePassRate', 'connected'];

  chartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { min: 0, max: 100 } },
  };

  ngOnInit(): void {
    this.reload();
  }

  setRange(days: 30 | 90): void {
    this.range = days;
    this.loadTrend();
  }

  reload(): void {
    this.loading = true;
    this.analytics.dashboard().subscribe({
      next: (stats) => {
        this.stats = stats;
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
    this.repos.list().subscribe({ next: (r) => (this.repositories = r) });
    this.audit.query({ size: 8 }).subscribe({
      next: (page) => (this.activity = page.content || []),
      error: () => (this.activity = []),
    });
    this.workspace.loginAttempts().subscribe({
      next: (rows) => (this.loginAttempts = rows.slice(0, 8)),
      error: () => (this.loginAttempts = []),
    });
    this.loadTrend();
  }

  private loadTrend(): void {
    this.analytics.qualityTrend().subscribe({
      next: (points: QualityTrendPoint[]) => {
        const sliced = points.slice(-this.range);
        this.chartData = {
          labels: sliced.map((p) => p.date),
          datasets: [
            {
              data: sliced.map((p) => p.avgScore),
              label: 'Avg quality',
              borderColor: '#059669',
              tension: 0.3,
              fill: false,
            },
          ],
        };
      },
    });
  }
}
