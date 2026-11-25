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
import { MatMenuModule } from '@angular/material/menu';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';

interface SecurityEvent {
  id: string;
  time: string;
  user: string;
  eventType: string;
  severity: string;
  description: string;
  ipAddress: string;
}

@Component({
  selector: 'app-security-events',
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
    MatMenuModule,
    DatePipe,
    SecurityBannerComponent,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Fixed Banner Container -->
      <div class="banner-container">
        <app-security-banner
          icon="warning"
          title="Security Events"
          description="Track detailed audit trails of authentication, access changes and system actions"
          [stats]="bannerStats"
          [onRefresh]="refresh"
        ></app-security-banner>
      </div>

      <!-- Scrollable Content Container -->
      <div class="content-container">

      <!-- Filters -->
      <div class="filters-card">
        <div class="filters-row">
          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>User, email or IP address</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="filters.search" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Event type</mat-label>
            <mat-select [(ngModel)]="filters.eventType" (ngModelChange)="applyFilters()">
              <mat-option value="all">All types</mat-option>
              <mat-option value="login">LOGIN_SUCCESS</mat-option>
              <mat-option value="failed">LOGIN_FAILED</mat-option>
              <mat-option value="logout">LOGOUT</mat-option>
              <mat-option value="password">PASSWORD_CHANGED</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Severity</mat-label>
            <mat-select [(ngModel)]="filters.severity" (ngModelChange)="applyFilters()">
              <mat-option value="all">All severities</mat-option>
              <mat-option value="info">Info</mat-option>
              <mat-option value="warning">Warning</mat-option>
              <mat-option value="critical">Critical</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="filters.status" (ngModelChange)="applyFilters()">
              <mat-option value="all">All statuses</mat-option>
              <mat-option value="success">Success</mat-option>
              <mat-option value="failed">Failed</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-stroked-button (click)="applyFilters()">
            <mat-icon>filter_list</mat-icon>
            Apply Filters
          </button>
          
          <button mat-icon-button (click)="clearFilters()">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon success-icon">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.totalEvents }}</div>
            <div class="stat-label">TOTAL EVENTS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon warning-icon">
            <mat-icon>warning</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.failedLogins }}</div>
            <div class="stat-label">FAILED LOGINS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon info-icon">
            <mat-icon>security</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.breachAttempts }}</div>
            <div class="stat-label">BREACH ATTEMPTS</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon success-icon">
            <mat-icon>verified_user</mat-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.verifiedUsers }}</div>
            <div class="stat-label">VERIFIED USERS</div>
          </div>
        </div>
      </div>

      <!-- Events Table -->
      <div class="table-card">
        @if (loading) {
          <p class="muted">Loading security events...</p>
        } @else if (filteredEvents.length === 0) {
          <p class="muted center">No security events found.</p>
        } @else {
          <table mat-table [dataSource]="filteredEvents" class="events-table">
            <ng-container matColumnDef="number">
              <th mat-header-cell *matHeaderCellDef>#</th>
              <td mat-cell *matCellDef="let element; let i = index">{{ i + 1 }}</td>
            </ng-container>

            <ng-container matColumnDef="time">
              <th mat-header-cell *matHeaderCellDef>DATE / TIME</th>
              <td mat-cell *matCellDef="let element">{{ element.time }}</td>
            </ng-container>

            <ng-container matColumnDef="user">
              <th mat-header-cell *matHeaderCellDef>USER</th>
              <td mat-cell *matCellDef="let element">
                <div class="user-cell">
                  <mat-icon class="user-icon">account_circle</mat-icon>
                  {{ element.user }}
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="eventType">
              <th mat-header-cell *matHeaderCellDef>EVENT TYPE</th>
              <td mat-cell *matCellDef="let element">
                <mat-chip class="event-chip">{{ element.eventType }}</mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="severity">
              <th mat-header-cell *matHeaderCellDef>SEVERITY</th>
              <td mat-cell *matCellDef="let element">
                <mat-chip [class]="'severity-chip severity-' + element.severity.toLowerCase()">
                  {{ element.severity }}
                </mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>DESCRIPTION</th>
              <td mat-cell *matCellDef="let element">{{ element.description }}</td>
            </ng-container>

            <ng-container matColumnDef="ipAddress">
              <th mat-header-cell *matHeaderCellDef>IP ADDRESS</th>
              <td mat-cell *matCellDef="let element">
                <code class="ip-address">{{ element.ipAddress }}</code>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>ACTIONS</th>
              <td mat-cell *matCellDef="let element">
                <button mat-icon-button [matMenuTriggerFor]="menu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item>
                    <mat-icon>visibility</mat-icon>
                    View Details
                  </button>
                  <button mat-menu-item>
                    <mat-icon>block</mat-icon>
                    Block IP
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;" 
                [class.warning-row]="row.severity === 'Warning'"></tr>
          </table>

          <div class="pagination">
            <span>Showing 1 to {{ filteredEvents.length }} of {{ filteredEvents.length }} entries</span>
            <div class="pagination-controls">
              <button mat-icon-button disabled><mat-icon>chevron_left</mat-icon></button>
              <button mat-raised-button color="primary">1</button>
              <button mat-icon-button disabled><mat-icon>chevron_right</mat-icon></button>
            </div>
          </div>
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
      gap: 1.5rem;
      padding: 0.5cm;
    }

    /* Filters */
    .filters-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .filters-row {
      display: flex;
      gap: 1rem;
      align-items: center;
      flex-wrap: wrap;
    }

    .filter-field {
      flex: 1;
      min-width: 200px;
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
    }

    .success-icon {
      background: #dcfce7;
      color: #16a34a;
    }

    .warning-icon {
      background: #fef3c7;
      color: #f59e0b;
    }

    .info-icon {
      background: #dbeafe;
      color: #3b82f6;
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

    .events-table {
      width: 100%;
    }

    .events-table th {
      background: #f9fafb;
      font-weight: 600;
      font-size: 0.75rem;
      letter-spacing: 0.5px;
      color: #6b7280;
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .user-icon {
      color: #6b7280;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .event-chip {
      background: #dbeafe;
      color: #1e40af;
      font-size: 0.75rem;
    }

    .severity-chip {
      font-size: 0.75rem;
      font-weight: 500;
    }

    .severity-warning {
      background: #fef3c7;
      color: #92400e;
    }

    .severity-info {
      background: #dbeafe;
      color: #1e40af;
    }

    .severity-critical {
      background: #fee2e2;
      color: #991b1b;
    }

    .ip-address {
      font-family: monospace;
      font-size: 0.85rem;
      background: #f3f4f6;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
    }

    .warning-row {
      background: #fffbeb;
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

    .muted {
      color: #6b7280;
      margin: 0;
      font-size: 0.875rem;
    }

    .center {
      text-align: center;
      padding: 2rem 0;
    }
  `],
})
export class SecurityEventsComponent implements OnInit {
  private readonly http = inject(HttpClient);

  bannerStats: BannerStat[] = [
    { icon: 'description', label: 'REAL-TIME MONITORING' },
    { icon: 'security', label: 'DETAILED LOGGING' },
    { icon: 'verified', label: 'ENHANCED SECURITY' },
  ];

  filters = {
    search: '',
    eventType: 'all',
    severity: 'all',
    status: 'all',
  };

  stats = {
    totalEvents: 0,
    failedLogins: 0,
    breachAttempts: 0,
    verifiedUsers: 0,
  };

  events: SecurityEvent[] = [];
  filteredEvents: SecurityEvent[] = [];
  loading = true;

  displayedColumns = ['number', 'time', 'user', 'eventType', 'severity', 'description', 'ipAddress', 'actions'];

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading = true;
    this.http.get<any[]>('/api/security/events').subscribe({
      next: (apiEvents) => {
        this.events = apiEvents.map((event, i) => ({
          id: event.id || `evt_${i}`,
          time: event.createdAt ? this.formatDate(event.createdAt) : '',
          user: event.email || 'Unknown',
          eventType: this.formatEventType(event.eventType),
          severity: event.success ? 'Info' : 'Warning',
          description: `User ${event.email} attempted to access ${event.eventType}`,
          ipAddress: event.ipAddress || '—',
        }));
        this.applyFilters();
        this.updateStats();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading security events:', err);
        this.loading = false;
      }
    });
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  formatEventType(type: string): string {
    if (!type) return 'Unknown';
    return type.replace(/_/g, ' ')
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  applyFilters(): void {
    this.filteredEvents = this.events.filter(event => {
      const matchesSearch = !this.filters.search || 
        event.user.toLowerCase().includes(this.filters.search.toLowerCase()) ||
        event.ipAddress.includes(this.filters.search);
      
      const matchesEventType = this.filters.eventType === 'all' || 
        event.eventType.toLowerCase().includes(this.filters.eventType);
      
      const matchesSeverity = this.filters.severity === 'all' || 
        event.severity.toLowerCase() === this.filters.severity.toLowerCase();

      const matchesStatus = this.filters.status === 'all' || 
        (this.filters.status === 'success' && event.severity === 'Info') ||
        (this.filters.status === 'failed' && event.severity === 'Warning');

      return matchesSearch && matchesEventType && matchesSeverity && matchesStatus;
    });
    this.updateStats();
  }

  updateStats(): void {
    this.stats.totalEvents = this.filteredEvents.length;
    this.stats.failedLogins = this.filteredEvents.filter(e => e.severity === 'Warning').length;
    this.stats.breachAttempts = this.filteredEvents.filter(e => e.eventType === 'User Register Attest').length;
    this.stats.verifiedUsers = new Set(this.filteredEvents.map(e => e.user)).size;
  }

  clearFilters(): void {
    this.filters = {
      search: '',
      eventType: 'all',
      severity: 'all',
      status: 'all',
    };
    this.applyFilters();
  }

  refresh(): void {
    this.loadEvents();
  }
}
