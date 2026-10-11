import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';

@Component({
  selector: 'app-analytics-team',
  standalone: true,
  imports: [RouterLink, BaseChartDirective, SkeletonLoaderComponent],
  template: `
    <section>
      <a routerLink="/analytics" i18n>← Analytics</a>
      <h1 i18n>Team analytics</h1>
      <p class="muted">Team {{ teamId }}</p>
      @if (loading) {
        <app-skeleton-loader />
      } @else {
        <div class="panel">
          <canvas baseChart [data]="chart" [options]="options" type="bar"></canvas>
        </div>
      }
    </section>
  `,
  styles: [
    `
      h1 { font-family: var(--cl-display); margin-bottom: 0.25rem; }
      .muted { color: var(--cl-muted); }
      .panel { border: 1px solid var(--cl-border); border-radius: 12px; padding: 1rem; background: color-mix(in srgb, var(--cl-surface) 90%, transparent); }
    `,
  ],
})
export class AnalyticsTeamComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly analytics = inject(AnalyticsService);
  teamId = '';
  loading = true;
  chart: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  options = { responsive: true };

  ngOnInit(): void {
    this.teamId = this.route.snapshot.paramMap.get('id')!;
    this.analytics.issueFrequency().subscribe({
      next: (points) => {
        this.chart = {
          labels: points.map((p) => p.category),
          datasets: [{ data: points.map((p) => p.count), backgroundColor: '#14b8a6' }],
        };
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }
}
