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
import { WorkspaceService } from '../../../core/services/workspace.service';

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
  ],
  template: `
    <div class="security-events">
      <!-- Header Banner -->
      <div class="banner">
        <div class="banner-icon">
          <mat-icon>security</mat-icon>
        </div>
        <div class="banner-content">
          <div class="banner-label">SECURITY & EVENTS</div>
          <h1>Security Events</h1>
          <p>Track detailed audit trails of authentication, access changes and system actions</p>
          
          <div class="banner-stats">
            <div class="stat-item">
              <mat-icon>description</mat-icon>
              <span>REAL-TIME MONITORING</span>
            </div>
            <div class="stat-item">
              <mat-icon>security</mat-icon>
              <span>DETAILED LOGGING</span>
            </div>
            <div class="stat-item">
              <mat-icon>verified</mat-icon>
              <span>ENHANCED SECURITY</span>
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
  `,
  styles: [`
    ::ng-deep .content {
      max-width: none !important;
      margin: 0 !important;
    }

    .security-events {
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
  private readonly workspace = inject(WorkspaceService);

  filters = {
    search: '',
    eventType: 'all',
    severity: 'all',
    status: 'all',
  };

  stats = {
    totalEvents: 25,
    failedLogins: 3,
    breachAttempts: 2,
    verifiedUsers: 1,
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
    // Simulate loading with mock data for now
    this.events = Array.from({ length: 25 }, (_, i) => ({
      id: `evt_${i}`,
      time: `Nov ${4 + (i % 20)}, ${10 + (i % 12)}:${28 + (i % 30)}:${12 + (i % 48)}`,
      user: 'mutindaalbunus5@gmail.com',
      eventType: i % 2 === 0 ? 'USER_REGISTER_ATTEST' : 'LOGIN_SUCCESS',
      severity: i % 3 === 0 ? 'Critical' : i % 2 === 0 ? 'Warning' : 'Info',
      description: `User mutindaalbunus5@gmail.com attempted to access GET https://...`,
      ipAddress: `192.168.168.${100 + i}`,
    }));
    this.applyFilters();
    this.loading = false;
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
        (this.filters.status === 'success' && event.severity !== 'Critical') ||
        (this.filters.status === 'failed' && event.severity === 'Critical');

      return matchesSearch && matchesEventType && matchesSeverity && matchesStatus;
    });
    this.updateStats();
  }

  updateStats(): void {
    this.stats.totalEvents = this.filteredEvents.length;
    this.stats.failedLogins = this.filteredEvents.filter(e => e.severity === 'Critical').length;
    this.stats.breachAttempts = this.filteredEvents.filter(e => e.eventType === 'USER_REGISTER_ATTEST').length;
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
