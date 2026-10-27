import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { TitleCasePipe } from '@angular/common';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, IssueFrequencyPoint, PullRequest, Repository } from '../../../core/models';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-team-lead-dashboard',
  standalone: true,
  imports: [
    RouterLink, MatButtonModule, MatIconModule, MatTableModule, BaseChartDirective, TitleCasePipe,
    StatCardComponent, SkeletonLoaderComponent, GateBadgeComponent, EmptyStateComponent,
  ],
  templateUrl: './team-lead-dashboard.component.html',
  styleUrl: './team-lead-dashboard.component.scss',
})
export class TeamLeadDashboardComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);
  private readonly repos = inject(RepositoryService);
  private readonly reviews = inject(ReviewService);
  private readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);

  loading = true;
  stats: DashboardStats | null = null;
  flagged: PullRequest[] = [];
  teamRepositories: Repository[] = [];
  teamMembers: any[] = [];
  issueChart: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  throughputChart: ChartConfiguration<'bar'>['data'] = {
    labels: ['Opened', 'Reviewed', 'Merged'],
    datasets: [{ data: [0, 0, 0], label: 'This week', backgroundColor: '#059669' }],
  };
  chartOptions: ChartConfiguration<'bar'>['options'] = { responsive: true, plugins: { legend: { display: false } } };
  columns = ['title', 'authorLogin', 'qualityScore', 'gateResult'];
  repoColumns = ['fullName', 'aiReviewEnabled', 'staticAnalysisEnabled', 'webhookStatus'];
  teamColumns = ['email', 'displayName', 'role', 'status'];

  ngOnInit(): void {
    const currentUser = this.auth.profile();
    const teamId = currentUser?.teamId;

    this.analytics.dashboard().subscribe({
      next: (s) => { this.stats = s; this.loading = false; },
      error: () => (this.loading = false),
    });

    this.analytics.issueFrequency().subscribe({
      next: (points: IssueFrequencyPoint[]) => {
        this.issueChart = {
          labels: points.map((p) => p.category),
          datasets: [{ data: points.map((p) => p.count), backgroundColor: '#047857' }],
        };
      },
    });

    // Load team repositories
    if (teamId) {
      this.repos.list().subscribe({
        next: (allRepos: Repository[]) => {
          this.teamRepositories = allRepos.slice(0, 5);
        },
      });

      // Load team members
      this.workspace.teamMembers?.(teamId).subscribe({
        next: (members) => {
          this.teamMembers = members;
        },
      });
    }

    this.repos.list().pipe(
      switchMap((repos: Repository[]) => {
        if (!repos.length) return of([] as PullRequest[]);
        return forkJoin(
          repos.slice(0, 5).map((r) =>
            this.reviews.listPullRequests(r.id).pipe(catchError(() => of([] as PullRequest[])))
          )
        ).pipe(map((lists) => lists.flat()));
      })
    ).subscribe((prs) => {
      this.flagged = prs.filter((p) => (p.gateResult === 'BLOCK' || p.gateResult === 'WARN')).slice(0, 10);
      const opened = prs.filter((p) => p.state === 'OPEN').length;
      const merged = prs.filter((p) => p.state === 'MERGED').length;
      this.throughputChart = {
        labels: ['Opened', 'Reviewed', 'Merged'],
        datasets: [{
          data: [opened, this.stats?.reviewsCompleted || 0, merged],
          label: 'This week',
          backgroundColor: ['#059669', '#047857', '#34d399'],
        }],
      };
    });
  }
}

  ngOnInit(): void {
    this.analytics.dashboard().subscribe({
      next: (s) => { this.stats = s; this.loading = false; },
      error: () => (this.loading = false),
    });
    this.analytics.issueFrequency().subscribe({
      next: (points: IssueFrequencyPoint[]) => {
        this.issueChart = {
          labels: points.map((p) => p.category),
          datasets: [{ data: points.map((p) => p.count), backgroundColor: '#047857' }],
        };
      },
    });
    this.repos.list().pipe(
      switchMap((repos: Repository[]) => {
        if (!repos.length) return of([] as PullRequest[]);
        return forkJoin(
          repos.slice(0, 5).map((r) =>
            this.reviews.listPullRequests(r.id).pipe(catchError(() => of([] as PullRequest[])))
          )
        ).pipe(map((lists) => lists.flat()));
      })
    ).subscribe((prs) => {
      this.flagged = prs.filter((p) => (p.gateResult === 'BLOCK' || p.gateResult === 'WARN')).slice(0, 10);
      const opened = prs.filter((p) => p.state === 'OPEN').length;
      const merged = prs.filter((p) => p.state === 'MERGED').length;
      this.throughputChart = {
        labels: ['Opened', 'Reviewed', 'Merged'],
        datasets: [{
          data: [opened, this.stats?.reviewsCompleted || 0, merged],
          label: 'This week',
          backgroundColor: ['#059669', '#047857', '#34d399'],
        }],
      };
    });
  }
}
