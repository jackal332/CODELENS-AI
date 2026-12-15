import { Component, OnInit, inject, Inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { TeamService } from '../../../core/services/team.service';
import { Team } from '../../../core/models';

@Component({
  selector: 'app-admin-teams',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatMenuModule,
    MatDividerModule,
    MatDialogModule,
    DatePipe,
    DecimalPipe,
    SecurityBannerComponent,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Banner -->
      <div class="banner-container">
        <app-security-banner
          icon="groups"
          title="Teams"
          description="Manage teams and their configurations for your organization."
          [stats]="bannerStats"
          [onRefresh]="refresh"
        ></app-security-banner>
      </div>

      <!-- Content -->
      <div class="content-container">
        <div class="admin-teams">
      <div class="panel">
        @if (loading) {
          <p class="muted">Loading teams…</p>
        } @else if (teams.length === 0) {
          <p class="muted">No teams available.</p>
        } @else {
          <table mat-table [dataSource]="teams" class="teams-table">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Team Name</th>
              <td mat-cell *matCellDef="let team">
                <div class="team-name">
                  <strong>{{ team.name }}</strong>
                  @if (team.description) {
                    <span class="desc">{{ team.description }}</span>
                  }
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="teamLead">
              <th mat-header-cell *matHeaderCellDef>Team Lead</th>
              <td mat-cell *matCellDef="let team">
                <span class="badge lead-badge">{{ team.teamLead || 'Not assigned' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="memberCount">
              <th mat-header-cell *matHeaderCellDef>Members</th>
              <td mat-cell *matCellDef="let team">
                <span class="number-cell">{{ team.memberCount || 0 }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="repositoryCount">
              <th mat-header-cell *matHeaderCellDef>Repositories</th>
              <td mat-cell *matCellDef="let team">
                <span class="number-cell">{{ team.repositoryCount || 0 }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="totalReviews">
              <th mat-header-cell *matHeaderCellDef>Total Reviews</th>
              <td mat-cell *matCellDef="let team">
                <span class="number-cell">{{ team.totalReviews || 0 }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="avgQualityScore">
              <th mat-header-cell *matHeaderCellDef>Avg Quality</th>
              <td mat-cell *matCellDef="let team">
                <span class="quality-score" [class.high]="(team.avgQualityScore || 0) >= 80" 
                      [class.medium]="(team.avgQualityScore || 0) >= 60 && (team.avgQualityScore || 0) < 80"
                      [class.low]="(team.avgQualityScore || 0) < 60 && (team.avgQualityScore || 0) > 0">
                  {{ team.avgQualityScore ? (team.avgQualityScore | number:'1.1-1') + '%' : '—' }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="activeProjects">
              <th mat-header-cell *matHeaderCellDef>Active Projects</th>
              <td mat-cell *matCellDef="let team">
                <span class="number-cell">{{ team.activeProjects || 0 }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let team">
                <span class="date-value">{{ team.createdAt | date: 'MMM d, y' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let team">
                <button mat-icon-button [matMenuTriggerFor]="menu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewTeam(team)">
                    <mat-icon>visibility</mat-icon>
                    <span>View details</span>
                  </button>
                  <button mat-menu-item (click)="editTeam(team)">
                    <mat-icon>edit</mat-icon>
                    <span>Edit</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item (click)="deleteTeam(team)" class="warn-action">
                    <mat-icon color="warn">delete</mat-icon>
                    <span>Delete</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        }
        </div>
      </div>
    </div>
  `,
  styles: [`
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
    
    .admin-teams {
      display: flex;
      flex-direction: column;
      gap: 1.2rem;
      padding: 1.5rem;
      width: 100%;
    }
    
    .panel {
      background: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 10px;
      overflow: hidden;
      padding: 0;
    }
    
    .muted {
      color: #999999;
      margin: 0;
      font-size: 0.9rem;
      text-align: center;
      padding: 2rem;
    }
    
    .teams-table {
      width: 100%;
    }
    
    ::ng-deep .teams-table th {
      background: #f9f9f9;
      font-weight: 600;
      color: #666666;
      font-size: 0.8rem;
      padding: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    
    ::ng-deep .teams-table td {
      padding: 0.75rem;
      font-size: 0.9rem;
      vertical-align: middle;
    }
    
    ::ng-deep .teams-table tr:hover {
      background: #f9f9f9;
    }
    
    .team-name {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    
    .team-name strong {
      font-weight: 600;
      color: #1a1a1a;
      font-size: 0.95rem;
    }
    
    .team-name .desc {
      font-size: 0.8rem;
      color: #999999;
    }
    
    .badge {
      display: inline-block;
      padding: 0.3rem 0.6rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    
    .lead-badge {
      background: #f3e8ff;
      color: #7c3aed;
    }
    
    .number-cell {
      font-weight: 600;
      color: #1a1a1a;
      font-size: 0.95rem;
    }
    
    .quality-score {
      font-weight: 700;
      padding: 0.3rem 0.6rem;
      border-radius: 4px;
      font-size: 0.9rem;
    }
    
    .quality-score.high {
      background: #e8f5ef;
      color: #047857;
    }
    
    .quality-score.medium {
      background: #fef3c7;
      color: #b45309;
    }
    
    .quality-score.low {
      background: #fef2f2;
      color: #991b1b;
    }
    
    .date-value {
      color: #666666;
      font-size: 0.85rem;
    }
    
    ::ng-deep .warn-action {
      color: #dc2626 !important;
    }
    
    ::ng-deep .warn-action mat-icon {
      color: #dc2626 !important;
    }
  `],
})
export class AdminTeamsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly teamService = inject(TeamService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  teams: Team[] = [];
  loading = true;
  columns = ['name', 'teamLead', 'memberCount', 'repositoryCount', 'totalReviews', 'avgQualityScore', 'activeProjects', 'createdAt', 'actions'];
  
  bannerStats: BannerStat[] = [
    { icon: 'groups', label: 'Team Collaboration' },
    { icon: 'storage', label: 'Repositories' },
    { icon: 'assessment', label: 'Reviews' }
  ];

  ngOnInit(): void {
    this.loadTeams();
  }

  refresh = (): void => {
    this.ngOnInit();
  };

  loadTeams(): void {
    this.teamService.list().subscribe({
      next: (t) => { this.teams = t; this.loading = false; },
      error: () => (this.loading = false),
    });
  }

  viewTeam(team: Team): void {
    this.dialog.open(TeamDetailsDialogComponent, {
      width: '600px',
      data: team,
    });
  }

  editTeam(team: Team): void {
    this.dialog.open(TeamEditDialogComponent, {
      width: '500px',
      data: team,
    }).afterClosed().subscribe((updated) => {
      if (updated) {
        this.loadTeams();
      }
    });
  }

  deleteTeam(team: Team): void {
    if (!confirm(`Delete team "${team.name}"? Teams with repositories cannot be deleted.`)) return;
    this.teamService.delete(team.id).subscribe({
      next: () => { this.toastr.success('Team deleted'); this.loadTeams(); },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not delete team. Check it has no repositories.'),
    });
  }
}


// Team Details Dialog
@Component({
  selector: 'app-team-details-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatDividerModule, DatePipe],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>groups</mat-icon>
          Team Details
        </h2>
        <button mat-icon-button mat-dialog-close>
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <mat-dialog-content>
        <div class="details-grid">
          <div class="detail-item">
            <span class="label">Team Name</span>
            <span class="value">{{ data.name }}</span>
          </div>
          <div class="detail-item">
            <span class="label">Description</span>
            <span class="value">{{ data.description || 'No description' }}</span>
          </div>
          <mat-divider></mat-divider>
          <div class="detail-item">
            <span class="label">Team ID</span>
            <span class="value mono">{{ data.id }}</span>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container { min-width: 500px; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    h2 { display: flex; align-items: center; gap: 0.5rem; margin: 0; }
    .details-grid { display: flex; flex-direction: column; gap: 1rem; }
    .detail-item { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; }
    .label { font-weight: 600; color: #666; font-size: 0.9rem; }
    .value { color: #1a1a1a; font-size: 0.95rem; }
    .mono { font-family: monospace; font-size: 0.85rem; color: #666; }
  `]
})
export class TeamDetailsDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: Team) {}
}

// Team Edit Dialog
@Component({
  selector: 'app-team-edit-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title>
          <mat-icon>edit</mat-icon>
          Edit Team
        </h2>
        <button mat-icon-button mat-dialog-close>
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <mat-dialog-content>
        <form [formGroup]="editForm">
          <mat-form-field appearance="outline">
            <mat-label>Team Name</mat-label>
            <input matInput formControlName="name" placeholder="Enter team name">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Description</mat-label>
            <textarea matInput formControlName="description" rows="3" placeholder="Enter team description"></textarea>
          </mat-form-field>
        </form>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" (click)="save()" [disabled]="!editForm.valid || saving">
          <mat-icon>{{ saving ? 'hourglass_empty' : 'save' }}</mat-icon>
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container { min-width: 450px; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    h2 { display: flex; align-items: center; gap: 0.5rem; margin: 0; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    mat-form-field { width: 100%; }
  `]
})
export class TeamEditDialogComponent {
  private readonly teamService = inject(TeamService);
  private readonly dialogRef = inject(MatDialogRef<TeamEditDialogComponent>);
  private readonly toastr = inject(ToastrService);
  private readonly fb = inject(FormBuilder);
  
  saving = false;
  editForm = this.fb.group({
    name: ['', Validators.required],
    description: [''],
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: Team) {
    // Initialize form with data after constructor
    this.editForm.patchValue({
      name: data.name,
      description: data.description || ''
    });
  }

  save(): void {
    if (this.editForm.valid) {
      this.saving = true;
      this.teamService.update(this.data.id, this.editForm.value as any).subscribe({
        next: () => {
          this.saving = false;
          this.toastr.success('Team updated successfully');
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.saving = false;
          this.toastr.error(err?.error?.error || 'Failed to update team');
        },
      });
    }
  }
}
