import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService } from '../../../core/services/auth.service';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, IssueFrequencyPoint, PullRequest, QualityTrendPoint } from '../../../core/models';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-developer-dashboard',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatIconModule, MatTableModule, BaseChartDirective,
    StatCardComponent, SkeletonLoaderComponent, GateBadgeComponent, EmptyStateComponent,
    SecurityBannerComponent,
  ],
  templateUrl: './developer-dashboard.component.html',
  styleUrl: './developer-dashboard.component.scss',
})
export class DeveloperDashboardComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  private readonly reviews = inject(ReviewService);
  private readonly auth = inject(AuthService);

  loading = true;
  stats: DashboardStats | null = null;
  openPrs: PullRequest[] = [];
  history: PullRequest[] = [];
  topCategory = '—';
  improvement = 0;
  issueChart: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  trendChart: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  chartOptions = { responsive: true, plugins: { legend: { display: false } } };
  columns = ['title', 'state', 'qualityScore', 'gateResult'];
  
  bannerStats: BannerStat[] = [
    { icon: 'merge', label: 'Pull Requests' },
    { icon: 'grade', label: 'Code Quality' },
    { icon: 'trending_up', label: 'Improvement' }
  ];

  ngOnInit(): void {
    const me = this.auth.profile()?.email?.split('@')[0] || '';
    this.analytics.dashboard().subscribe({
      next: (s) => { this.stats = s; this.loading = false; },
      error: () => (this.loading = false),
    });
    this.analytics.issueFrequency().subscribe({
      next: (points: IssueFrequencyPoint[]) => {
        this.topCategory = points[0]?.category || '—';
        this.issueChart = {
          labels: points.map((p) => p.category),
          datasets: [{ data: points.map((p) => p.count), backgroundColor: '#059669' }],
        };
      },
    });
    this.analytics.qualityTrend().subscribe({
      next: (points: QualityTrendPoint[]) => {
        const last = points.slice(-90);
        this.trendChart = {
          labels: last.map((p) => p.date),
          datasets: [{ data: last.map((p) => p.avgScore), borderColor: '#047857', tension: 0.3 }],
        };
        if (last.length >= 2) {
          this.improvement = Math.round(last[last.length - 1].avgScore - last[0].avgScore);
        }
      },
    });
    this.repos.list().pipe(
      switchMap((repos) => {
        if (!repos.length) return of([] as PullRequest[]);
        return forkJoin(repos.map((r) => this.reviews.listPullRequests(r.id).pipe(catchError(() => of([]))))).pipe(
          map((lists) => lists.flat())
        );
      })
    ).subscribe((prs) => {
      const mine = me ? prs.filter((p) => p.authorLogin?.toLowerCase().includes(me.toLowerCase())) : prs;
      this.openPrs = mine.filter((p) => p.state === 'OPEN');
      this.history = mine.slice(0, 20);
    });
  }

  refresh = (): void => {
    this.ngOnInit();
  };
}
