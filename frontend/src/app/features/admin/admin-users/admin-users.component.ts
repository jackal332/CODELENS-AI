import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { DatePipe } from '@angular/common';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { WorkspaceService, WorkspaceUser } from '../../../core/services/workspace.service';
import { UserRole } from '../../../core/models';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatCheckboxModule,
    MatSlideToggleModule,
    MatMenuModule,
    MatChipsModule,
    DatePipe,
    SecurityBannerComponent,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Banner -->
      <div class="banner-container">
        <app-security-banner
          icon="people"
          title="Users"
          description="Manage members, roles, and account status."
          [stats]="bannerStats"
          [onRefresh]="refresh"
        ></app-security-banner>
      </div>

      <!-- Content -->
      <div class="content-container">
        <div class="admin-users">
          <div class="page-head">
            <div>
              <h1>Users</h1>
              <p class="muted">Manage members, roles, and account status.</p>
            </div>
            <a mat-flat-button color="primary" routerLink="/admin/invitations">
              <mat-icon>person_add</mat-icon>
              Invite people
            </a>
          </div>

      <!-- Filter bar -->
      <form class="filters" [formGroup]="filters">
        <mat-form-field appearance="outline" class="search">
          <mat-label>Search</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput formControlName="q" placeholder="Name or email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="">All roles</mat-option>
            <mat-option value="ADMIN">Admin</mat-option>
            <mat-option value="TEAM_LEAD">Team Lead</mat-option>
            <mat-option value="DEVELOPER">Developer</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            <mat-option value="">All</mat-option>
            <mat-option value="active">Active</mat-option>
            <mat-option value="disabled">Disabled</mat-option>
          </mat-select>
        </mat-form-field>
      </form>

      @if (selected.length > 0) {
        <div class="bulk-bar">
          <span>{{ selected.length }} selected</span>
          <button mat-button color="warn" (click)="bulkDisable()">Disable selected</button>
          <button mat-button (click)="clearSelection()">Clear</button>
        </div>
      }

      @if (loading) {
        <p class="muted">Loading users…</p>
      } @else {
        <table mat-table [dataSource]="filtered" class="full">
          <ng-container matColumnDef="select">
            <th mat-header-cell *matHeaderCellDef>
              <mat-checkbox (change)="toggleAll($event.checked)" [checked]="allSelected()" />
            </th>
            <td mat-cell *matCellDef="let u">
              <mat-checkbox [checked]="isSelected(u.id)" (change)="toggleSelect(u.id)" />
            </td>
          </ng-container>
          <ng-container matColumnDef="user">
            <th mat-header-cell *matHeaderCellDef>User</th>
            <td mat-cell *matCellDef="let u">
              <div class="user-cell">
                <div class="avatar-sm">{{ initials(u) }}</div>
                <div>
                  <strong>{{ u.displayName }}</strong>
                  <div class="muted small">{{ u.email }}</div>
                </div>
              </div>
            </td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Role</th>
            <td mat-cell *matCellDef="let u">
              <mat-select [value]="u.role" (selectionChange)="changeRole(u, $event.value)" class="inline-select">
                <mat-option value="DEVELOPER">Developer</mat-option>
                <mat-option value="TEAM_LEAD">Team Lead</mat-option>
                <mat-option value="ADMIN">Admin</mat-option>
              </mat-select>
            </td>
          </ng-container>
          <ng-container matColumnDef="team">
            <th mat-header-cell *matHeaderCellDef>Team</th>
            <td mat-cell *matCellDef="let u">{{ u.teamName || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let u">
              <span class="status-badge" [attr.data-status]="u.enabled ? 'active' : 'disabled'">
                {{ u.enabled ? 'Active' : 'Disabled' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="lastActive">
            <th mat-header-cell *matHeaderCellDef>Last active</th>
            <td mat-cell *matCellDef="let u">{{ u.lastActiveAt ? (u.lastActiveAt | date:'mediumDate') : '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let u">
              <button mat-icon-button [matMenuTriggerFor]="menu" aria-label="Actions">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu">
                <button mat-menu-item (click)="toggleEnabled(u)">
                  <mat-icon>{{ u.enabled ? 'person_off' : 'person_check' }}</mat-icon>
                  {{ u.enabled ? 'Disable' : 'Enable' }}
                </button>
                <button mat-menu-item (click)="sendPasswordReset(u)">
                  <mat-icon>lock_reset</mat-icon>
                  Send password reset
                </button>
                <button mat-menu-item (click)="signOutEverywhere(u)">
                  <mat-icon>logout</mat-icon>
                  Sign out everywhere
                </button>
              </mat-menu>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let r; columns: cols"></tr>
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

    .admin-users { display: grid; gap: 1.25rem; }
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .small { font-size: 0.8rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; }
    .search { flex: 1; min-width: 200px; }
    .bulk-bar { display: flex; align-items: center; gap: 0.75rem; background: color-mix(in srgb, var(--cl-primary) 10%, transparent); padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.9rem; }
    .full { width: 100%; }
    .user-cell { display: flex; align-items: center; gap: 0.75rem; }
    .avatar-sm { width: 32px; height: 32px; border-radius: 50%; background: var(--cl-primary); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 600; flex-shrink: 0; }
    .inline-select { font-size: 0.875rem; }
    .status-badge { padding: 3px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 500; }
    .status-badge[data-status="active"] { background: #dcfce7; color: #166534; }
    .status-badge[data-status="disabled"] { background: #f3f4f6; color: #6b7280; }
  `],
})
export class AdminUsersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  users: WorkspaceUser[] = [];
  filtered: WorkspaceUser[] = [];
  selected: string[] = [];
  loading = true;
  cols = ['select', 'user', 'role', 'team', 'status', 'lastActive', 'actions'];
  
  bannerStats: BannerStat[] = [
    { icon: 'people', label: 'Team Members' },
    { icon: 'admin_panel_settings', label: 'Role Management' },
    { icon: 'verified_user', label: 'User Status' }
  ];

  readonly filters = this.fb.nonNullable.group({ q: [''], role: [''], status: [''] });

  ngOnInit(): void {
    this.filters.valueChanges.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => this.applyFilters());
    this.loadUsers();
  }

  refresh = (): void => {
    this.ngOnInit();
  };

  loadUsers(): void {
    this.loading = true;
    this.workspace.listUsers().subscribe({
      next: (u) => { this.users = u; this.filtered = u; this.loading = false; },
      error: () => (this.loading = false),
    });
  }

  applyFilters(): void {
    const { q, role, status } = this.filters.getRawValue();
    this.filtered = this.users.filter(u => {
      const matchQ = !q || u.email.includes(q) || u.displayName.toLowerCase().includes(q.toLowerCase());
      const matchRole = !role || u.role === role;
      const matchStatus = !status || (status === 'active' ? u.enabled : !u.enabled);
      return matchQ && matchRole && matchStatus;
    });
  }

  initials(u: WorkspaceUser): string {
    return u.displayName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  isSelected(id: string): boolean { return this.selected.includes(id); }
  toggleSelect(id: string): void {
    this.selected = this.isSelected(id) ? this.selected.filter(s => s !== id) : [...this.selected, id];
  }
  allSelected(): boolean { return this.filtered.length > 0 && this.filtered.every(u => this.isSelected(u.id)); }
  toggleAll(checked: boolean): void { this.selected = checked ? this.filtered.map(u => u.id) : []; }
  clearSelection(): void { this.selected = []; }

  changeRole(user: WorkspaceUser, role: UserRole): void {
    if (!confirm(`Change ${user.email}'s role to ${role}?`)) return;
    this.workspace.updateUser(user.id, { role }).subscribe({
      next: () => this.toastr.success('Role updated'),
      error: (err) => this.toastr.error(err?.error?.error || 'Could not update role'),
    });
  }

  toggleEnabled(user: WorkspaceUser): void {
    this.workspace.updateUser(user.id, { enabled: !user.enabled }).subscribe({
      next: () => {
        user.enabled = !user.enabled;
        this.toastr.success(`User ${user.enabled ? 'enabled' : 'disabled'}`);
      },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not update user'),
    });
  }

  sendPasswordReset(user: WorkspaceUser): void {
    this.workspace.sendPasswordReset?.(user.id).subscribe({
      next: () => this.toastr.success(`Password reset sent to ${user.email}`),
      error: () => this.toastr.error('Could not send reset email'),
    });
  }

  signOutEverywhere(user: WorkspaceUser): void {
    this.workspace.adminSignOutUser?.(user.id).subscribe({
      next: () => this.toastr.success(`${user.email} signed out everywhere`),
      error: () => this.toastr.error('Could not sign out user'),
    });
  }

  bulkDisable(): void {
    if (!confirm(`Disable ${this.selected.length} users?`)) return;
    Promise.all(this.selected.map(id =>
      this.workspace.updateUser(id, { enabled: false }).toPromise()
    )).then(() => { this.toastr.success('Users disabled'); this.clearSelection(); this.loadUsers(); });
  }
}
