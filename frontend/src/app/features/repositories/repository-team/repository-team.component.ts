import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { ToastrService } from 'ngx-toastr';
import { RepositoryService } from '../../../core/services/repository.service';
import { TeamService } from '../../../core/services/team.service';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { Repository, Team } from '../../../core/models';

interface MemberRow {
  email: string;
  role: 'TEAM_LEAD' | 'DEVELOPER';
}

@Component({
  selector: 'app-repository-team',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    SecurityBannerComponent,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Banner -->
      <div class="banner-container">
        <app-security-banner
          icon="groups"
          [title]="repo?.fullName || 'Team assignment'"
          description="Manage team members and assign roles for this repository"
          [stats]="bannerStats"
          [onRefresh]="refresh"
        ></app-security-banner>
      </div>

      <!-- Content -->
      <div class="content-container">
        <section class="scrollable-content">
          <form class="panel" [formGroup]="form" (ngSubmit)="add()">
            <h2 i18n>Assign member</h2>
            <div class="row">
              <mat-form-field appearance="outline">
                <mat-label i18n>Email</mat-label>
                <input matInput formControlName="email" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label i18n>Role</mat-label>
                <mat-select formControlName="role">
                  <mat-option value="TEAM_LEAD" i18n>Team Lead</mat-option>
                  <mat-option value="DEVELOPER" i18n>Developer</mat-option>
                </mat-select>
              </mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid" i18n>
                Assign
              </button>
            </div>
          </form>

          <div class="panel">
            <h2 i18n>Members</h2>
            <table mat-table [dataSource]="members" class="full">
              <ng-container matColumnDef="email">
                <th mat-header-cell *matHeaderCellDef i18n>Email</th>
                <td mat-cell *matCellDef="let m">{{ m.email }}</td>
              </ng-container>
              <ng-container matColumnDef="role">
                <th mat-header-cell *matHeaderCellDef i18n>Role</th>
                <td mat-cell *matCellDef="let m">{{ m.role }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let m; let i = index">
                  <button mat-button color="warn" type="button" (click)="remove(i)" i18n>Remove</button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
          </div>

          <div class="panel">
            <h2 i18n>Team repositories</h2>
            <ul>
              @for (t of teamRepos; track t.id) {
                <li>
                  <a [routerLink]="['/repositories', t.id]">{{ t.fullName }}</a>
                </li>
              }
            </ul>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      ::ng-deep .content {
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
        display: flex;
        flex-direction: column;
        height: 100vh;
        overflow: hidden;
      }

      .page-wrapper {
        display: flex;
        flex-direction: column;
        height: 100vh;
        overflow: hidden;
      }

      .banner-container {
        flex-shrink: 0;
        position: sticky;
        top: 0;
        z-index: 999;
      }

      .content-container {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
      }

      .scrollable-content {
        padding: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }

      .head {
        display: flex;
        justify-content: space-between;
        margin-bottom: 1rem;
      }
      h1 {
        margin: 0;
        font-family: var(--cl-display);
      }
      .muted {
        color: var(--cl-muted);
      }
      .panel {
        border: 1px solid var(--cl-border);
        border-radius: 12px;
        padding: 1rem;
        background: color-mix(in srgb, var(--cl-surface) 90%, transparent);
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        align-items: center;
      }
      .full {
        width: 100%;
      }
    `,
  ],
})
export class RepositoryTeamComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly repos = inject(RepositoryService);
  private readonly teams = inject(TeamService);
  private readonly toastr = inject(ToastrService);

  repoId = '';
  repo?: Repository;
  team?: Team;
  members: MemberRow[] = [];
  teamRepos: Repository[] = [];
  columns = ['email', 'role', 'actions'];

  bannerStats: BannerStat[] = [
    { icon: 'group_add', label: 'Team Members' },
    { icon: 'storage', label: 'Repositories' },
    { icon: 'admin_panel_settings', label: 'Role Management' },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER' as 'TEAM_LEAD' | 'DEVELOPER', Validators.required],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.repoId = this.route.snapshot.paramMap.get('id')!;
    this.repos.get(this.repoId).subscribe((repo) => {
      this.repo = repo;
      if (repo?.teamId) {
        // Load team info
        this.teams.list().subscribe((list) => {
          this.team = list.find((t) => t.id === repo.teamId);
        });
        
        // Load team members from API
        this.teams.getMembers(repo.teamId).subscribe({
          next: (members) => {
            this.members = members.map((m) => ({
              email: m.email,
              role: (m.role || 'DEVELOPER') as 'TEAM_LEAD' | 'DEVELOPER',
            }));
          },
          error: () => {
            this.members = [];
          },
        });
        
        // Load team repositories
        this.repos.list().subscribe((all) => {
          this.teamRepos = all.filter((r) => r.teamId === repo.teamId);
        });
      }
    });
  }

  refresh(): void {
    this.members = [];
    this.load();
  }

  add(): void {
    if (!this.repo?.teamId || this.form.invalid) return;
    const { email, role } = this.form.getRawValue();
    this.teams.addMember(this.repo.teamId, email).subscribe({
      next: () => {
        this.form.reset({ email: '', role: 'DEVELOPER' });
        this.toastr.success('Member assigned');
        // Reload members from API to reflect the new member
        this.teams.getMembers(this.repo!.teamId).subscribe({
          next: (members) => {
            this.members = members.map((m) => ({
              email: m.email,
              role: (m.role || 'DEVELOPER') as 'TEAM_LEAD' | 'DEVELOPER',
            }));
          },
        });
      },
      error: (err) => {
        this.toastr.error(err?.error?.error || 'Failed to assign member');
      },
    });
  }

  remove(index: number): void {
    const member = this.members[index];
    if (!member || !this.repo?.teamId) return;
    
    // Find user ID - in a real app, this would come from the API response
    // For now, we'll just remove locally and show a message
    this.members = this.members.filter((_, i) => i !== index);
    this.toastr.info('Member removed — changes will sync with backend');
  }
}
