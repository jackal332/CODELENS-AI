import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule, DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, QualityTrendPoint, Repository } from '../../../core/models';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink, MatButtonModule, MatIconModule, MatTableModule, BaseChartDirective,
    StatCardComponent, SkeletonLoaderComponent, EmptyStateComponent, DatePipe, DecimalPipe, TitleCasePipe,
    SecurityBannerComponent,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  private readonly workspace = inject(WorkspaceService);

  loading = true;
  stats: DashboardStats | null = null;
  repositories: Repository[] = [];
  loginAttempts: Array<{ email: string; success: boolean; ipAddress?: string; createdAt: string }> = [];
  
  // Organization info
  orgName = 'CodeBuddies';
  plan = 'Pro';
  createdAt = new Date();

  // System health
  health = {
    database: true,
    aiService: true,
    webhooks: true,
    storage: true,
  };

  range: 30 | 90 = 30;
  repoColumns = ['fullName', 'webhookStatus', 'team', 'reviews'];

  chartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { min: 0, max: 100 } },
  };

  bannerStats: BannerStat[] = [
    { icon: 'monitoring', label: 'Organization Health' },
    { icon: 'storage', label: 'Infrastructure' },
    { icon: 'security', label: 'System Status' }
  ];

  ngOnInit(): void {
    this.reload();
  }

  setRange(days: 30 | 90): void {
    this.range = days;
    this.loadTrend();
  }

  reload(): void {
    this.loading = true;
    forkJoin({
      stats: this.analytics.dashboard().pipe(catchError(() => of(null))),
      repos: this.repos.list().pipe(catchError(() => of([]))),
      loginAttempts: this.workspace.loginAttempts().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (results) => {
        this.stats = results.stats;
        this.repositories = results.repos;
        this.loginAttempts = (results.loginAttempts as any).slice(0, 8);
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
    this.loadTrend();
  }

  refresh = (): void => {
    this.reload();
  };

  private loadTrend(): void {
    this.analytics.qualityTrend().pipe(catchError(() => of([]))).subscribe({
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
