import { Component, OnInit, inject, Inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RepositoryService } from '../../../core/services/repository.service';
import { AuthService } from '../../../core/services/auth.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { DatePipe } from '@angular/common';
import { Repository } from '../../../core/models';
import { combineLatest, startWith } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-repository-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatTableModule, MatDialogModule, MatTooltipModule, MatMenuModule, MatDividerModule,
    MatSlideToggleModule, SkeletonLoaderComponent, EmptyStateComponent, DatePipe, SecurityBannerComponent,
  ],
  templateUrl: './repository-list.component.html',
  styleUrl: './repository-list.component.scss',
})
export class RepositoryListComponent implements OnInit {
  private readonly reposApi = inject(RepositoryService);
  private readonly dialog = inject(MatDialog);
  readonly auth = inject(AuthService);

  bannerStats: BannerStat[] = [
    { icon: 'storage', label: 'Connected Repositories' },
    { icon: 'webhook', label: 'Active Webhooks' },
    { icon: 'assessment', label: 'Quality Tracking' },
  ];

  loading = true;
  all: Repository[] = [];
  filtered: Repository[] = [];
  search = new FormControl('', { nonNullable: true });
  status = new FormControl('all', { nonNullable: true });
  columns = ['fullName', 'teamName', 'language', 'webhookStatus', 'aiReviewEnabled', 'qualityScore', 'gatePassRate', 'lastReviewAt', 'actions'];

  ngOnInit(): void {
    this.reposApi.list().subscribe({
      next: (repos) => {
        this.all = repos;
        this.loading = false;
        this.applyFilters();
      },
      error: () => (this.loading = false),
    });
    combineLatest([
      this.search.valueChanges.pipe(startWith('')),
      this.status.valueChanges.pipe(startWith('all')),
    ]).subscribe(() => this.applyFilters());
  }

  applyFilters(): void {
    const q = this.search.value.toLowerCase();
    const st = this.status.value;
    this.filtered = this.all.filter((r) => {
      const matchesQ = !q || r.fullName.toLowerCase().includes(q);
      const matchesS =
        st === 'all' ||
        (st === 'active' && r.connected) ||
        (st === 'pending' && !r.connected) ||
        r.webhookStatus === st;
      return matchesQ && matchesS;
    });
  }

  retry(repo: Repository): void {
    this.reposApi.update(repo.id, {}).subscribe({
      next: () => this.ngOnInit(),
    });
  }

  toggleAiReview(repo: Repository): void {
    this.reposApi.update(repo.id, { aiReviewEnabled: !repo.aiReviewEnabled }).subscribe({
      next: () => this.ngOnInit(),
    });
  }

  toggleStaticAnalysis(repo: Repository): void {
    this.reposApi.update(repo.id, { staticAnalysisEnabled: !repo.staticAnalysisEnabled }).subscribe({
      next: () => this.ngOnInit(),
    });
  }

  viewDetails(repo: Repository): void {
    this.dialog.open(RepositoryDetailsDialogComponent, {
      width: '800px',
      maxHeight: '90vh',
      data: repo,
    });
  }

  openConfig(repo: Repository): void {
    this.dialog.open(RepositoryConfigDialogComponent, {
      width: '700px',
      maxHeight: '90vh',
      data: repo,
    }).afterClosed().subscribe((updated) => {
      if (updated) {
        this.ngOnInit();
      }
    });
  }

  disconnect(repo: Repository): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Disconnect repository',
        message:
          `Disconnect ${repo.fullName}? Historical reviews are retained, but new webhooks stop and the access token is cleared.`,
        confirmLabel: 'Disconnect',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.reposApi.disconnect(repo.id).subscribe({ next: () => this.ngOnInit() });
    });
  }

  refresh(): void {
    this.ngOnInit();
  }
}


// Helper function to detect provider from URL
function getProviderFromUrl(htmlUrl: string): string {
  if (!htmlUrl) return 'Repository';
  if (htmlUrl.includes('github.com')) return 'GitHub';
  if (htmlUrl.includes('gitlab.com')) return 'GitLab';
  if (htmlUrl.includes('bitbucket.org')) return 'Bitbucket';
  return 'Repository';
}


// Repository Details Dialog
@Component({
  selector: 'app-repository-details-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, DatePipe, MatDividerModule],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>folder_open</mat-icon>
          Repository Details
        </h2>
        <button mat-icon-button mat-dialog-close>
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <mat-dialog-content>
        <div class="details-grid">
          <div class="detail-item">
            <span class="label">Repository</span>
            <span class="value">{{ data.fullName }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Team</span>
            <span class="value">{{ data.teamName || '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Language</span>
            <span class="value">{{ data.language || 'Mixed' }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Webhook Status</span>
            <span class="badge" [class]="data.webhookStatus || 'pending'">{{ data.webhookStatus || 'pending' }}</span>
          </div>
          <mat-divider></mat-divider>
          <div class="detail-item">
            <span class="label">AI Review</span>
            <span class="badge" [class.enabled]="data.aiReviewEnabled" [class.disabled]="!data.aiReviewEnabled">
              {{ data.aiReviewEnabled ? 'Enabled' : 'Disabled' }}
            </span>
          </div>
          <div class="detail-item">
            <span class="label">Static Analysis</span>
            <span class="badge" [class.enabled]="data.staticAnalysisEnabled" [class.disabled]="!data.staticAnalysisEnabled">
              {{ data.staticAnalysisEnabled ? 'Enabled' : 'Disabled' }}
            </span>
          </div>
          <mat-divider></mat-divider>
          <div class="detail-item">
            <span class="label">Quality Score</span>
            <span class="value">{{ data.qualityScore ?? '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Gate Pass Rate</span>
            <span class="value">{{ data.gatePassRate ? data.gatePassRate.toFixed(0) + '%' : '—' }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Last Review</span>
            <span class="value">{{ data.lastReviewAt ? (data.lastReviewAt | date: 'medium') : 'Never' }}</span>
          </div>
          <mat-divider></mat-divider>
          <div class="detail-item full-width">
            <span class="label">{{ getProviderLabel() }} URL</span>
            <a [href]="data.htmlUrl" target="_blank" class="link">{{ data.htmlUrl }}</a>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Close</button>
        <a mat-flat-button color="primary" [href]="data.htmlUrl" target="_blank">
          <mat-icon>open_in_new</mat-icon>
          Open in {{ getProviderLabel() }}
        </a>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      min-width: 500px;
    }
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0;
    }
    .details-grid {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .detail-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0;
    }
    .detail-item.full-width {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .label {
      font-weight: 600;
      color: #666;
      font-size: 0.9rem;
    }
    .value {
      color: #1a1a1a;
      font-size: 0.95rem;
    }
    .badge {
      padding: 0.3rem 0.6rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
    }
    .badge.active {
      background: #e8f5ef;
      color: #047857;
    }
    .badge.failed {
      background: #fef2f2;
      color: #991b1b;
    }
    .badge.pending {
      background: #fef3c7;
      color: #b45309;
    }
    .badge.enabled {
      background: #e8f5ef;
      color: #047857;
    }
    .badge.disabled {
      background: #f3f4f6;
      color: #6b7280;
    }
    .link {
      color: #10b981;
      text-decoration: none;
      word-break: break-all;
    }
    .link:hover {
      text-decoration: underline;
    }
  `]
})
export class RepositoryDetailsDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: Repository) {}
  
  getProviderLabel(): string {
    return getProviderFromUrl(this.data.htmlUrl);
  }
}

// Repository Config Dialog
@Component({
  selector: 'app-repository-config-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatIconModule, MatFormFieldModule, 
    MatInputModule, MatSlideToggleModule, ReactiveFormsModule, MatDividerModule
  ],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>settings</mat-icon>
          Repository Configuration
        </h2>
        <button mat-icon-button mat-dialog-close>
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <mat-dialog-content>
        <p class="subtitle">{{ data.fullName }}</p>
        <form [formGroup]="configForm" class="config-form">
          <h3>Review Settings</h3>
          <mat-slide-toggle formControlName="aiReviewEnabled">
            AI-Powered Code Review
          </mat-slide-toggle>
          <mat-slide-toggle formControlName="staticAnalysisEnabled">
            Static Code Analysis
          </mat-slide-toggle>
          
          <mat-divider></mat-divider>
          <h3>Quality Thresholds</h3>
          
          <mat-form-field appearance="outline">
            <mat-label>Pass Threshold (0-100)</mat-label>
            <input matInput type="number" formControlName="passThreshold" min="0" max="100">
            <mat-hint>Minimum score to pass quality gate</mat-hint>
          </mat-form-field>
          
          <mat-form-field appearance="outline">
            <mat-label>Block Threshold (0-100)</mat-label>
            <input matInput type="number" formControlName="blockThreshold" min="0" max="100">
            <mat-hint>Minimum score to avoid blocking merge</mat-hint>
          </mat-form-field>
        </form>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" (click)="save()" [disabled]="!configForm.valid || saving">
          <mat-icon>{{ saving ? 'hourglass_empty' : 'save' }}</mat-icon>
          {{ saving ? 'Saving...' : 'Save Changes' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      min-width: 550px;
    }
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0;
    }
    .subtitle {
      color: #666;
      margin: 0 0 1.5rem;
      font-size: 0.9rem;
    }
    .config-form {
      display: flex;
      flex-direction: column;
      gap: 1.2rem;
    }
    h3 {
      margin: 0.5rem 0 0.5rem;
      font-size: 1rem;
      color: #1a1a1a;
    }
    mat-slide-toggle {
      margin: 0.3rem 0;
    }
    mat-form-field {
      width: 100%;
    }
  `]
})
export class RepositoryConfigDialogComponent {
  private readonly repoService = inject(RepositoryService);
  private readonly dialogRef = inject(MatDialogRef<RepositoryConfigDialogComponent>);
  private readonly fb = inject(FormBuilder);
  
  saving = false;
  configForm: FormGroup;

  constructor(@Inject(MAT_DIALOG_DATA) public data: Repository) {
    this.configForm = this.fb.group({
      aiReviewEnabled: [data.aiReviewEnabled],
      staticAnalysisEnabled: [data.staticAnalysisEnabled],
      passThreshold: [data.passThreshold, [Validators.required, Validators.min(0), Validators.max(100)]],
      blockThreshold: [data.blockThreshold, [Validators.required, Validators.min(0), Validators.max(100)]],
    });
  }

  save(): void {
    if (this.configForm.valid) {
      this.saving = true;
      this.repoService.update(this.data.id, this.configForm.value).subscribe({
        next: () => {
          this.saving = false;
          this.dialogRef.close(true);
        },
        error: () => {
          this.saving = false;
        },
      });
    }
  }
}
