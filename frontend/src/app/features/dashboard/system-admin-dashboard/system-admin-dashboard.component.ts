import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { DatePipe } from '@angular/common';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { AuthService } from '../../../core/services/auth.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, Repository } from '../../../core/models';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-system-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    BaseChartDirective,
    DatePipe,
    StatCardComponent,
    SkeletonLoaderComponent,
    EmptyStateComponent,
  ],
  templateUrl: './system-admin-dashboard.component.html',
  styleUrl: './system-admin-dashboard.component.scss',
})
export class SystemAdminDashboardComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  private readonly auth = inject(AuthService);

  loading = true;
  stats: DashboardStats | null = null;
  repositories: Repository[] = [];
  range = 30;

  chartData: ChartConfiguration['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { beginAtZero: true, max: 100 },
    },
  };

  ngOnInit() {
    this.loadData();
  }

  private loadData() {
    this.loading = true;
    forkJoin({
      stats: this.analytics.dashboard().pipe(catchError(() => of(null))),
      repos: this.repos.list().pipe(catchError(() => of([]))),
      trend: this.analytics.qualityTrend().pipe(catchError(() => of([]))),
    }).subscribe({
      next: (results) => {
        this.stats = results.stats;
        this.repositories = results.repos;
        this.updateChart(results.trend);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  setRange(days: number) {
    this.range = days;
    this.loadData();
  }

  private updateChart(trend: any[]) {
    if (!trend.length) {
      this.chartData = { labels: [], datasets: [] };
      return;
    }

    const labels = trend.map((d) => new Date(d.date).toLocaleDateString());
    const scores = trend.map((d) => d.averageScore || 0);

    this.chartData = {
      labels,
      datasets: [
        {
          label: 'Quality Score',
          data: scores,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#10b981',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
        },
      ],
    };
  }
}
