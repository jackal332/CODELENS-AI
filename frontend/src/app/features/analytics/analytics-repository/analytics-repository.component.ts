import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';

@Component({
  selector: 'app-analytics-repository',
  standalone: true,
  imports: [RouterLink, BaseChartDirective, SkeletonLoaderComponent],
  template: `
    <section>
      <a routerLink="/analytics" i18n>← Analytics</a>
      <h1 i18n>Repository analytics</h1>
      @if (loading) {
        <app-skeleton-loader />
      } @else {
        <div class="panel">
          <canvas baseChart [data]="chart" [options]="options" type="line"></canvas>
        </div>
      }
    </section>
  `,
  styles: [
    `
      h1 { font-family: var(--cl-display); }
      .panel { border: 1px solid var(--cl-border); border-radius: 12px; padding: 1rem; background: color-mix(in srgb, var(--cl-surface) 90%, transparent); }
    `,
  ],
})
export class AnalyticsRepositoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly analytics = inject(AnalyticsService);
  loading = true;
  chart: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  options = { responsive: true };

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.analytics.qualityTrend(id).subscribe({
      next: (points) => {
        this.chart = {
          labels: points.map((p) => p.date),
          datasets: [{ data: points.map((p) => p.avgScore), borderColor: '#22d3ee', tension: 0.3 }],
        };
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }
}
