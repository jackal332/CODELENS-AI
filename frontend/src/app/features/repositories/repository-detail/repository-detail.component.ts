import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RepositoryService } from '../../../core/services/repository.service';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService } from '../../../core/services/auth.service';
import { FeatureFlagService } from '../../../core/services/feature-flag.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { PullRequest, Repository } from '../../../core/models';

@Component({
  selector: 'app-repository-detail',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatTableModule, SkeletonLoaderComponent, GateBadgeComponent, SecurityBannerComponent],
  templateUrl: './repository-detail.component.html',
  styleUrl: './repository-detail.component.scss',
})
export class RepositoryDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly repos = inject(RepositoryService);
  private readonly reviews = inject(ReviewService);
  private readonly flags = inject(FeatureFlagService);
  readonly auth = inject(AuthService);

  loading = true;
  repo?: Repository;
  prs: PullRequest[] = [];
  columns = ['title', 'authorLogin', 'state', 'gateResult'];
  
  bannerStats: BannerStat[] = [];

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.flags.refreshForRepository(id);
    this.repos.get(id).subscribe({
      next: (repo) => {
        this.repo = repo;
        this.bannerStats = [
          { icon: 'folder_open', label: 'Repository' },
          { icon: 'webhook', label: 'Webhook' },
          { icon: 'assessment', label: 'Reviews' },
        ];
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
    this.reviews.listPullRequests(id).subscribe({ next: (prs) => (this.prs = prs.slice(0, 10)) });
  }

  refresh(): void {
    this.ngOnInit();
  }
}
