import { Component, OnInit, inject, Inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { CommonModule, TitleCasePipe, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { RepositoryService } from '../../../core/services/repository.service';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { DashboardStats, IssueFrequencyPoint, PullRequest, Repository, UserRole } from '../../../core/models';
import { ToastrService } from 'ngx-toastr';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-team-lead-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink, MatButtonModule, MatIconModule, MatTableModule, BaseChartDirective, TitleCasePipe,
    StatCardComponent, SkeletonLoaderComponent, GateBadgeComponent, EmptyStateComponent,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule, MatMenuModule, MatDividerModule,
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
  private readonly dialog = inject(MatDialog);
  private readonly toastr = inject(ToastrService);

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
  teamColumns = ['email', 'displayName', 'role', 'status', 'actions'];

  ngOnInit(): void {
    const currentUser = this.auth.profile();
    const teamId = currentUser?.teamId;

    this.analytics.dashboard().subscribe({
      next: (s: DashboardStats) => { this.stats = s; this.loading = false; },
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
      this.workspace.teamMembers(teamId).subscribe({
        next: (members: any[]) => {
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
    ).subscribe((prs: PullRequest[]) => {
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

  inviteTeamMember(): void {
    const dialogRef = this.dialog.open(InviteTeamMemberDialog, {
      width: '400px',
      data: { workspace: this.workspace, toastr: this.toastr },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        const currentUser = this.auth.profile();
        if (currentUser?.teamId) {
          this.workspace.teamMembers(currentUser.teamId).subscribe({
            next: (members: any[]) => {
              this.teamMembers = members;
              this.toastr.success('Team member invited successfully');
            },
          });
        }
      }
    });
  }

  viewMember(member: any): void {
    // Open member detail view
    this.dialog.open(ViewTeamMemberDialog, {
      width: '500px',
      data: { member },
    });
  }

  deactivateMember(member: any): void {
    if (confirm(`Are you sure you want to deactivate ${member.email}?`)) {
      this.workspace.updateUser(member.id, { status: 'DISABLED' }).subscribe({
        next: () => {
          this.toastr.success('Member deactivated');
          this.reloadTeamMembers();
        },
        error: () => this.toastr.error('Failed to deactivate member'),
      });
    }
  }

  suspendMember(member: any): void {
    if (confirm(`Are you sure you want to suspend ${member.email}?`)) {
      this.workspace.updateUser(member.id, { status: 'SUSPENDED' }).subscribe({
        next: () => {
          this.toastr.success('Member suspended');
          this.reloadTeamMembers();
        },
        error: () => this.toastr.error('Failed to suspend member'),
      });
    }
  }

  deleteMember(member: any): void {
    if (confirm(`Are you sure you want to delete ${member.email}? This cannot be undone.`)) {
      this.workspace.deleteUser(member.id).subscribe({
        next: () => {
          this.toastr.success('Member deleted');
          this.reloadTeamMembers();
        },
        error: () => this.toastr.error('Failed to delete member'),
      });
    }
  }

  private reloadTeamMembers(): void {
    const currentUser = this.auth.profile();
    if (currentUser?.teamId) {
      this.workspace.teamMembers(currentUser.teamId).subscribe({
        next: (members: any[]) => {
          this.teamMembers = members;
        },
      });
    }
  }
}

// Dialog component for inviting team members
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-invite-team-member-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    ReactiveFormsModule, MatDialogModule, MatIconModule,
  ],
  template: `
    <h2 matDialogTitle>Invite Team Member</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="member@example.com" />
          @if (form.get('email')?.hasError('required')) {
            <mat-error>Email is required</mat-error>
          }
          @if (form.get('email')?.hasError('email')) {
            <mat-error>Invalid email</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="DEVELOPER">Developer</mat-option>
            <mat-option value="TEAM_LEAD">Team Lead</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>Message (optional)</mat-label>
          <textarea matInput formControlName="message" placeholder="Welcome to the team..." rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" (click)="onInvite()" [disabled]="form.invalid || sending">
        {{ sending ? 'Sending...' : 'Send Invite' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    mat-dialog-actions { padding: 1rem 0 0; }
  `],
})
export class InviteTeamMemberDialog {
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER', Validators.required],
    message: [''],
  });
  sending = false;

  constructor(
    private dialogRef: MatDialogRef<InviteTeamMemberDialog>,
    @Inject(MAT_DIALOG_DATA) private data: any,
  ) {}

  onCancel(): void {
    this.dialogRef.close();
  }

  onInvite(): void {
    if (this.form.invalid) return;
    this.sending = true;
    const { email, role, message } = this.form.getRawValue();
    this.data.workspace.invite(email, role, message).subscribe({
      next: () => {
        this.sending = false;
        this.data.toastr.success('Invitation sent successfully');
        this.dialogRef.close(true);
      },
      error: (err: any) => {
        this.sending = false;
        this.data.toastr.error(err?.error?.error || 'Failed to send invitation');
      },
    });
  }
}

// Dialog component for viewing team member details
@Component({
  selector: 'app-view-team-member-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, TitleCasePipe, DatePipe],
  template: `
    <h2 matDialogTitle>Member Details</h2>
    <mat-dialog-content>
      <div class="details">
        <div class="detail-row">
          <label>Email</label>
          <strong>{{ member.email }}</strong>
        </div>
        <div class="detail-row">
          <label>Name</label>
          <strong>{{ member.displayName }}</strong>
        </div>
        <div class="detail-row">
          <label>Role</label>
          <strong>{{ member.role }}</strong>
        </div>
        <div class="detail-row">
          <label>Status</label>
          <strong>{{ member.status }}</strong>
        </div>
        <div class="detail-row">
          <label>Joined</label>
          <strong>{{ member.createdAt | date: 'short' }}</strong>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onClose()">Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .details { display: grid; gap: 1rem; }
    .detail-row { display: grid; gap: 0.25rem; }
    .detail-row label { font-size: 0.875rem; color: rgba(0,0,0,0.6); }
    mat-dialog-actions { padding: 1rem 0 0; }
  `],
})
export class ViewTeamMemberDialog {
  member: any;

  constructor(
    private dialogRef: MatDialogRef<ViewTeamMemberDialog>,
    @Inject(MAT_DIALOG_DATA) private data: any,
  ) {
    this.member = data.member;
  }

  onClose(): void {
    this.dialogRef.close();
  }
}

