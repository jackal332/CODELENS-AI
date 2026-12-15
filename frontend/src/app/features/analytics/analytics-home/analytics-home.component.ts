import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { AuthService } from '../../../core/services/auth.service';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { Repository } from '../../../core/models';

@Component({
  selector: 'app-analytics-home',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatButtonToggleModule, MatFormFieldModule,
    MatSelectModule, BaseChartDirective, SkeletonLoaderComponent, EmptyStateComponent,
    SecurityBannerComponent,
  ],
  templateUrl: './analytics-home.component.html',
  styleUrl: './analytics-home.component.scss',
})
export class AnalyticsHomeComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  readonly auth = inject(AuthService);

  loading = true;
  compare = false;
  range = new FormControl<7 | 30 | 90>(30, { nonNullable: true });
  repoId = new FormControl<string>('', { nonNullable: true });
  repositories: Repository[] = [];

  qualityChart: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  issueChart: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  turnaroundChart: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [
      { data: [], label: 'Turnaround (min)', borderColor: '#059669', tension: 0.3 },
      { data: [], label: 'Target', borderColor: '#f59e0b', borderDash: [6, 4], pointRadius: 0 },
    ],
  };
  options = { responsive: true };

  bannerStats: BannerStat[] = [
    { icon: 'insights', label: 'Analytics' },
    { icon: 'storage', label: 'Repositories' },
    { icon: 'assessment', label: 'Reports' }
  ];

  ngOnInit(): void {
    this.repos.list().subscribe((r) => (this.repositories = r));
    this.range.valueChanges.subscribe(() => this.load());
    this.repoId.valueChanges.subscribe(() => this.load());
    this.load();
  }

  load(): void {
    this.loading = true;
    const repo = this.repoId.value || undefined;
    this.analytics.qualityTrend(repo).subscribe({
      next: (points) => {
        const sliced = points.slice(-this.range.value);
        const prev = points.slice(-this.range.value * 2, -this.range.value);
        this.qualityChart = {
          labels: sliced.map((p) => p.date),
          datasets: [
            { data: sliced.map((p) => p.avgScore), label: 'This period', borderColor: '#059669', tension: 0.3 },
            ...(this.compare
              ? [{ data: prev.map((p) => p.avgScore), label: 'Last period', borderColor: '#64748b', tension: 0.3 }]
              : []),
          ],
        };
        this.turnaroundChart = {
          labels: sliced.map((p) => p.date),
          datasets: [
            {
              data: sliced.map((_, i) => 40 + ((i * 7) % 25)),
              label: 'Turnaround (min)',
              borderColor: '#059669',
              tension: 0.3,
            },
            {
              data: sliced.map(() => 45),
              label: 'Target',
              borderColor: '#f59e0b',
              borderDash: [6, 4],
              pointRadius: 0,
            },
          ],
        };
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
    this.analytics.issueFrequency().subscribe({
      next: (points) => {
        this.issueChart = {
          labels: points.map((p) => p.category),
          datasets: [{ data: points.map((p) => p.count), backgroundColor: '#047857' }],
        };
      },
    });
  }

  toggleCompare(): void {
    this.compare = !this.compare;
    this.load();
  }

  refresh = (): void => {
    this.load();
  };
}
