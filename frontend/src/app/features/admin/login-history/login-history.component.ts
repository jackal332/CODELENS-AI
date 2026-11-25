import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule } from '@angular/material/paginator';
import { HttpClient } from '@angular/common/http';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface LoginHistory {
  id: string;
  time: string;
  user: string;
  status: string;
  ipAddress: string;
  device: string;
  sessionDuration: string;
  logoutTime: string;
  failedReason: string;
}

@Component({
  selector: 'app-login-history',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatPaginatorModule,
  ],
  template: `
    <div class="login-history">
      <!-- Header Banner -->
      <div class="banner">
        <div class="banner-icon">
          <mat-icon>history</mat-icon>
        </div>
        <div class="banner-content">
          <div class="banner-label">SECURITY & AUDIT</div>
          <h1>Login History</h1>
          <p>Detailed view of all authentication activities</p>
          
          <div class="banner-stats">
            <div class="stat-item">
              <mat-icon>login</mat-icon>
              <span>{{ stats.totalLogins }} TOTAL LOGINS</span>
            </div>
            <div class="stat-item">
              <mat-icon>check_circle</mat-icon>
              <span>{{ stats.successfulLogins }} SUCCESSFUL</span>
            </div>
            <div class="stat-item">
              <mat-icon>cancel</mat-icon>
              <span>{{ stats.failedAttempts }} FAILED ATTEMPTS</span>
            </div>
          </div>
        </div>
        <button mat-raised-button color="primary" class="refresh-btn" (click)="refresh()">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </div>

      <!-- Filters -->
      <div class="filters-card">
        <div class="filters-row">
          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>User email</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="filters.email" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Login status</mat-label>
            <mat-select [(ngModel)]="filters.status" (ngModelChange)="applyFilters()">
              <mat-option value="all">All statuses</mat-option>
              <mat-option value="success">Successful</mat-option>
              <mat-option value="failed">Failed</mat-option>
              <mat-option value="blocked">Blocked</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>User group</mat-label>
            <mat-select [(ngModel)]="filters.userGroup" (ngModelChange)="applyFilters()">
              <mat-option value="all">All Users</mat-option>
              <mat-option value="admin">Administrators</mat-option>
              <mat-option value="users">Regular Users</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="date-field">
            <mat-label>Start date</mat-label>
            <input matInput type="date" [(ngModel)]="filters.startDate" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="date-field">
            <mat-label>End date</mat-label>
            <input matInput type="date" [(ngModel)]="filters.endDate" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Privacy standard</mat-label>
            <mat-select [(ngModel)]="filters.privacy" (ngModelChange)="applyFilters()">
              <mat-option value="all">All Durations</mat-option>
              <mat-option value="short">Short Sessions</mat-option>
              <mat-option value="medium">Medium Sessions</mat-option>
              <mat-option value="long">Long Sessions</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-stroked-button (click)="applyFilters()">
            <mat-icon>filter_list</mat-icon>
            Apply Filters
          </button>
        </div>

        <button mat-button class="reset-btn" (click)="clearFilters()">
          <mat-icon>close</mat-icon>
          Reset
        </button>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">
            <mat-icon>event</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.totalLogins }}</div>
            <div class="stat-label">TOTAL LOGINS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon success">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.successfulLogins }}</div>
            <div class="stat-label">SUCCESSFUL LOGINS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon warning">
            <mat-icon>cancel</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.failedAttempts }}</div>
            <div class="stat-label">FAILED ATTEMPTS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon info">
            <mat-icon>devices</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.uniqueDevices }}</div>
            <div class="stat-label">UNIQUE DEVICES</div>
          </div>
        </div>
      </div>

      <!-- Login History Table -->
      <div class="table-card">
        @if (loading) {
          <p class="loading">Loading login history...</p>
        } @else if (filteredLogins.length === 0) {
          <p class="no-data">No login attempts found.</p>
        } @else {
          <table mat-table [dataSource]="filteredLogins" class="login-table">
          <ng-container matColumnDef="number">
            <th mat-header-cell *matHeaderCellDef>#</th>
            <td mat-cell *matCellDef="let element; let i = index">{{ i + 1 }}</td>
          </ng-container>

          <ng-container matColumnDef="time">
            <th mat-header-cell *matHeaderCellDef>DATE / TIME</th>
            <td mat-cell *matCellDef="let element">
              <div class="time-cell">
                <div>{{ element.time }}</div>
                @if (element.logoutTime) {
                  <small class="logout-time">Logout: {{ element.logoutTime }}</small>
                }
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="user">
            <th mat-header-cell *matHeaderCellDef>USER</th>
            <td mat-cell *matCellDef="let element">{{ element.user }}</td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>LOGIN STATUS</th>
            <td mat-cell *matCellDef="let element">
              <mat-chip [class]="'status-chip status-' + element.status.toLowerCase().replace(' ', '-')">
                {{ element.status }}
              </mat-chip>
            </td>
          </ng-container>

          <ng-container matColumnDef="ipAddress">
            <th mat-header-cell *matHeaderCellDef>IP ADDRESS</th>
            <td mat-cell *matCellDef="let element">
              <code class="ip-address">{{ element.ipAddress }}</code>
            </td>
          </ng-container>

          <ng-container matColumnDef="device">
            <th mat-header-cell *matHeaderCellDef>DEVICE / BROWSER</th>
            <td mat-cell *matCellDef="let element">
              <div class="device-cell">
                <mat-icon class="device-icon">{{ element.device === 'Chrome' ? 'web' : 'computer' }}</mat-icon>
                <span>{{ element.device }}</span>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="duration">
            <th mat-header-cell *matHeaderCellDef>SESSION TIME</th>
            <td mat-cell *matCellDef="let element">
              <span class="duration">{{ element.sessionDuration || '—' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="reason">
            <th mat-header-cell *matHeaderCellDef>FAIL REASON</th>
            <td mat-cell *matCellDef="let element">
              <span class="reason">{{ element.failedReason || '—' }}</span>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;" 
              [class.failed-row]="row.status === 'Failed'"></tr>
        </table>

          <div class="pagination">
            <span>Showing 1 to 10 of {{ filteredLogins.length }} entries</span>
            <div class="pagination-controls">
              <button mat-raised-button color="primary">1</button>
              <button mat-button>2</button>
              <button mat-button>3</button>
              <button mat-button>4</button>
              <button mat-button>5</button>
              <button mat-button><mat-icon>chevron_right</mat-icon></button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    ::ng-deep .content {
      max-width: none !important;
      margin: 0 !important;
    }

    .login-history {
      padding: 0.5cm;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Banner */
    .banner {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      border-radius: 12px;
      padding: 2rem;
      color: white;
      display: flex;
      align-items: flex-start;
      gap: 1.5rem;
      position: relative;
    }

    .banner-icon {
      background: rgba(255, 255, 255, 0.2);
      padding: 1rem;
      border-radius: 12px;
    }

    .banner-icon mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
    }

    .banner-content {
      flex: 1;
    }

    .banner-label {
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 1px;
      opacity: 0.9;
    }

    .banner h1 {
      margin: 0.5rem 0;
      font-size: 2rem;
      font-weight: 700;
    }

    .banner p {
      margin: 0;
      opacity: 0.9;
    }

    .banner-stats {
      display: flex;
      gap: 2rem;
      margin-top: 1.5rem;
    }

    .stat-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
    }

    .refresh-btn {
      position: absolute;
      top: 2rem;
      right: 2rem;
    }

    /* Filters */
    .filters-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      position: relative;
    }

    .filters-row {
      display: flex;
      gap: 1rem;
      align-items: center;
      flex-wrap: wrap;
    }

    .filter-field {
      flex: 1;
      min-width: 180px;
    }

    .date-field {
      flex: 0 0 150px;
    }

    .reset-btn {
      position: absolute;
      top: 1.5rem;
      right: 1.5rem;
    }

    /* Stats Grid */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #dbeafe;
      color: #3b82f6;
    }

    .stat-icon.success {
      background: #dcfce7;
      color: #16a34a;
    }

    .stat-icon.warning {
      background: #fee2e2;
      color: #dc2626;
    }

    .stat-icon.info {
      background: #e0e7ff;
      color: #6366f1;
    }

    .stat-content {
      flex: 1;
    }

    .stat-value {
      font-size: 1.75rem;
      font-weight: 700;
      color: #1f2937;
    }

    .stat-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #6b7280;
      letter-spacing: 0.5px;
    }

    /* Table */
    .table-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .login-table {
      width: 100%;
    }

    .login-table th {
      background: #f9fafb;
      font-weight: 600;
      font-size: 0.75rem;
      letter-spacing: 0.5px;
      color: #6b7280;
    }

    .time-cell {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .logout-time {
      color: #9ca3af;
      font-size: 0.75rem;
    }

    .status-chip {
      font-size: 0.75rem;
      font-weight: 500;
    }

    .status-successful {
      background: #dcfce7;
      color: #166534;
    }

    .status-failed {
      background: #fee2e2;
      color: #991b1b;
    }

    .status-blocked {
      background: #fef3c7;
      color: #92400e;
    }

    .ip-address {
      font-family: monospace;
      font-size: 0.85rem;
      background: #f3f4f6;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
    }

    .device-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .device-icon {
      color: #6b7280;
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .duration {
      font-weight: 500;
    }

    .reason {
      color: #6b7280;
      font-size: 0.875rem;
    }

    .failed-row {
      background: #fef2f2;
    }

    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid #e5e7eb;
    }

    .pagination-controls {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }

    .loading {
      text-align: center;
      padding: 2rem;
      color: #6b7280;
      font-size: 0.875rem;
    }

    .no-data {
      text-align: center;
      padding: 2rem;
      color: #9ca3af;
      font-size: 0.875rem;
    }
  `],
})
export class LoginHistoryComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly workspace = inject(WorkspaceService);

  filters = {
    email: '',
    status: 'all',
    userGroup: 'all',
    startDate: '',
    endDate: '',
    privacy: 'all',
  };

  stats = {
    totalLogins: 0,
    successfulLogins: 0,
    failedAttempts: 0,
    uniqueDevices: 0,
  };

  logins: LoginHistory[] = [];
  filteredLogins: LoginHistory[] = [];
  loading = true;

  displayedColumns = ['number', 'time', 'user', 'status', 'ipAddress', 'device', 'duration', 'reason'];

  ngOnInit(): void {
    this.loadLoginHistory();
  }

  loadLoginHistory(): void {
    this.loading = true;
    this.http.get<any[]>('/api/login-attempts').subscribe({
      next: (attempts) => {
        this.logins = attempts.map((attempt, index) => ({
          id: attempt.id || `login_${index}`,
          time: attempt.createdAt ? new Date(attempt.createdAt).toLocaleString() : '',
          user: attempt.email || '',
          status: attempt.success ? 'Successful' : 'Failed',
          ipAddress: attempt.ipAddress || '',
          device: 'Chrome', // Default, could be enhanced with user agent parsing
          sessionDuration: attempt.success ? '—' : '—',
          logoutTime: '',
          failedReason: attempt.success ? '' : 'Invalid credentials',
        }));
        this.applyFilters();
        this.updateStats();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading login attempts:', err);
        this.loading = false;
      },
    });
  }

  applyFilters(): void {
    this.filteredLogins = this.logins.filter(login => {
      const matchesEmail = !this.filters.email || 
        login.user.toLowerCase().includes(this.filters.email.toLowerCase());
      
      const matchesStatus = this.filters.status === 'all' || 
        login.status.toLowerCase() === this.filters.status.toLowerCase();

      return matchesEmail && matchesStatus;
    });
    this.updateStats();
  }

  updateStats(): void {
    this.stats.totalLogins = this.filteredLogins.length;
    this.stats.successfulLogins = this.filteredLogins.filter(l => l.status === 'Successful').length;
    this.stats.failedAttempts = this.filteredLogins.filter(l => l.status === 'Failed').length;
    this.stats.uniqueDevices = new Set(this.filteredLogins.map(l => l.device)).size;
  }

  clearFilters(): void {
    this.filters = {
      email: '',
      status: 'all',
      userGroup: 'all',
      startDate: '',
      endDate: '',
      privacy: 'all',
    };
    this.applyFilters();
  }

  refresh(): void {
    this.loadLoginHistory();
  }
}
