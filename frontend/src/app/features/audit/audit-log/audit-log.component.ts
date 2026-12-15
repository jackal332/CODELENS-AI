import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatMenuModule } from '@angular/material/menu';
import { HttpClient } from '@angular/common/http';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';

interface AuditLog {
  id: string;
  auditId: string;
  createdAt: string;
  user: string;
  action: string;
  module: string;
  resource: string;
  description: string;
  ipAddress: string;
  correlationId: string;
  status: string;
  details?: any;
}

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatPaginatorModule,
    MatMenuModule,
    SecurityBannerComponent,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Reusable Security Banner -->
      <div class="banner-container">
        <app-security-banner
          icon="security"
          title="Audit Logs"
          description="Track all system activities and monitor comprehensive audit trails"
          [stats]="bannerStats"
          [onRefresh]="refresh"
        ></app-security-banner>
      </div>

      <!-- Scrollable Content Container -->
      <div class="content-container">
        <div class="scrollable-content">
      <!-- Stats Row -->
      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-label">Track Activity</div>
          <div class="stat-value">{{ stats.trackActivity }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Monitor Guides</div>
          <div class="stat-value">{{ stats.securityEvents }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Monitor Security</div>
          <div class="stat-value">{{ stats.systemChanges }}</div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-card">
        <div class="filters-row">
          <mat-form-field appearance="outline" class="filter-field grow">
            <mat-label>Search</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchTerm" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Module</mat-label>
            <mat-select [(ngModel)]="filterModule" (ngModelChange)="applyFilters()">
              <mat-option value="all">All Module</mat-option>
              <mat-option value="user">User</mat-option>
              <mat-option value="repository">Repository</mat-option>
              <mat-option value="review">Review</mat-option>
              <mat-option value="system">System</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Action</mat-label>
            <mat-select [(ngModel)]="filterAction" (ngModelChange)="applyFilters()">
              <mat-option value="all">All Actions</mat-option>
              <mat-option value="create">Create</mat-option>
              <mat-option value="update">Update</mat-option>
              <mat-option value="delete">Delete</mat-option>
              <mat-option value="login">Login</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="filterStatus" (ngModelChange)="applyFilters()">
              <mat-option value="all">All Statuses</mat-option>
              <mat-option value="success">Success</mat-option>
              <mat-option value="failed">Failed</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>From date</mat-label>
            <input matInput type="date" [(ngModel)]="filterDateFrom" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>To date</mat-label>
            <input matInput type="date" [(ngModel)]="filterDateTo" (ngModelChange)="applyFilters()" />
          </mat-form-field>

          <button mat-stroked-button (click)="clearFilters()">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <!-- Main Table -->
      <div class="table-card">
        @if (loading) {
          <p class="loading">Loading audit logs...</p>
        } @else if (rows.length === 0) {
          <p class="no-data">No audit logs found.</p>
        } @else {
          <table mat-table [dataSource]="rows" class="audit-table">
            <!-- Audit ID -->
            <ng-container matColumnDef="auditId">
              <th mat-header-cell *matHeaderCellDef>AUDIT ID</th>
              <td mat-cell *matCellDef="let element">
                <span class="audit-id">{{ element.auditId }}</span>
              </td>
            </ng-container>

            <!-- Date/Time -->
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>DATE / TIME</th>
              <td mat-cell *matCellDef="let element">
                {{ element.createdAt | date:'short' }}
              </td>
            </ng-container>

            <!-- User -->
            <ng-container matColumnDef="user">
              <th mat-header-cell *matHeaderCellDef>USER</th>
              <td mat-cell *matCellDef="let element">
                <div class="user-cell">
                  <mat-icon class="user-icon">person</mat-icon>
                  {{ element.user }}
                </div>
              </td>
            </ng-container>

            <!-- Action -->
            <ng-container matColumnDef="action">
              <th mat-header-cell *matHeaderCellDef>ACTION</th>
              <td mat-cell *matCellDef="let element">
                <mat-chip [class]="'action-chip action-' + element.action.toLowerCase()">
                  {{ element.action }}
                </mat-chip>
              </td>
            </ng-container>

            <!-- Module -->
            <ng-container matColumnDef="module">
              <th mat-header-cell *matHeaderCellDef>MODULE</th>
              <td mat-cell *matCellDef="let element">
                {{ element.module }}
              </td>
            </ng-container>

            <!-- Resource -->
            <ng-container matColumnDef="resource">
              <th mat-header-cell *matHeaderCellDef>RESOURCE</th>
              <td mat-cell *matCellDef="let element">
                {{ element.resource }}
              </td>
            </ng-container>

            <!-- Description -->
            <ng-container matColumnDef="description">
              <th mat-header-cell *matHeaderCellDef>DESCRIPTION / ENDPOINT</th>
              <td mat-cell *matCellDef="let element">
                <code class="endpoint">{{ element.description }}</code>
              </td>
            </ng-container>

            <!-- IP Address -->
            <ng-container matColumnDef="ipAddress">
              <th mat-header-cell *matHeaderCellDef>IP ADDRESS</th>
              <td mat-cell *matCellDef="let element">
                <code class="ip">{{ element.ipAddress }}</code>
              </td>
            </ng-container>

            <!-- Correlation ID -->
            <ng-container matColumnDef="correlationId">
              <th mat-header-cell *matHeaderCellDef>CORRELATION ID</th>
              <td mat-cell *matCellDef="let element">
                <code class="correlation">{{ element.correlationId }}</code>
              </td>
            </ng-container>

            <!-- Status -->
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>STATUS</th>
              <td mat-cell *matCellDef="let element">
                <mat-chip [class]="'status-chip status-' + element.status.toLowerCase()">
                  {{ element.status }}
                </mat-chip>
              </td>
            </ng-container>

            <!-- Actions -->
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>ACTIONS</th>
              <td mat-cell *matCellDef="let element">
                <button mat-icon-button [matMenuTriggerFor]="menu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewDetails(element)">
                    <mat-icon>visibility</mat-icon>
                    <span>View Details</span>
                  </button>
                  <button mat-menu-item (click)="exportRow(element)">
                    <mat-icon>download</mat-icon>
                    <span>Export</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>

          <!-- Pagination -->
          <mat-paginator
            [length]="total"
            [pageSize]="pageSize"
            [pageSizeOptions]="[25, 50, 100]"
            (page)="onPageChange($event)"
            aria-label="Select page of audit logs"
          ></mat-paginator>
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

    .scrollable-content {
      flex: 1;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .audit-logs {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Stats Row */
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 1rem;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      text-align: center;
    }

    .stat-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #6b7280;
      letter-spacing: 0.5px;
      margin-bottom: 0.5rem;
    }

    .stat-value {
      font-size: 2rem;
      font-weight: 700;
      color: #1f2937;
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
      flex-wrap: nowrap;
      width: 100%;
    }

    .filter-field {
      flex: 1;
      min-width: 120px;
    }

    .filter-field.grow {
      flex: 1.5;
    }

    .date-row {
      display: none;
    }

    .date-field {
      display: none;
    }

    /* Table */
    .table-card {
      background: white;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }

    .audit-table {
      width: 100%;
    }

    .audit-table th {
      background: #f9fafb;
      font-weight: 600;
      font-size: 0.75rem;
      letter-spacing: 0.5px;
      color: #6b7280;
      padding: 1rem;
      border-bottom: 1px solid #e5e7eb;
    }

    .audit-table td {
      padding: 1rem;
      border-bottom: 1px solid #e5e7eb;
    }

    .audit-id {
      font-family: monospace;
      font-size: 0.85rem;
      background: #f3f4f6;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      color: #374151;
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .user-icon {
      color: #6b7280;
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .action-chip {
      font-size: 0.75rem;
      font-weight: 500;
    }

    .action-create {
      background: #dcfce7;
      color: #166534;
    }

    .action-update {
      background: #dbeafe;
      color: #1e40af;
    }

    .action-delete {
      background: #fee2e2;
      color: #991b1b;
    }

    .action-login {
      background: #fef3c7;
      color: #92400e;
    }

    .endpoint {
      font-family: monospace;
      font-size: 0.8rem;
      background: #f3f4f6;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      color: #374151;
    }

    .ip, .correlation {
      font-family: monospace;
      font-size: 0.8rem;
      color: #374151;
    }

    .status-chip {
      font-size: 0.75rem;
      font-weight: 500;
    }

    .status-success {
      background: #dcfce7;
      color: #166534;
    }

    .status-failed {
      background: #fee2e2;
      color: #991b1b;
    }

    .loading {
      text-align: center;
      padding: 3rem;
      color: #6b7280;
    }

    .no-data {
      text-align: center;
      padding: 3rem;
      color: #9ca3af;
    }

    ::ng-deep .mat-mdc-paginator {
      border-top: 1px solid #e5e7eb;
    }
  `],
})
export class AuditLogComponent implements OnInit {
  private readonly http = inject(HttpClient);

  bannerStats: BannerStat[] = [
    { icon: 'description', label: 'TRACK ACTIVITY' },
    { icon: 'security', label: 'MONITOR EVENTS' },
    { icon: 'verified', label: 'COMPLIANCE' },
  ];

  loading = true;
  rows: AuditLog[] = [];
  total = 0;
  pageIndex = 0;
  pageSize = 25;

  stats = {
    trackActivity: 32,
    securityEvents: 50,
    systemChanges: 86,
  };

  displayedColumns = ['auditId', 'createdAt', 'user', 'action', 'module', 'resource', 'description', 'ipAddress', 'correlationId', 'status', 'actions'];

  // Filter properties
  searchTerm = '';
  filterModule = 'all';
  filterAction = 'all';
  filterStatus = 'all';
  filterDateFrom = '';
  filterDateTo = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.get<any>('/api/audit-log', {
      params: {
        page: this.pageIndex.toString(),
        size: this.pageSize.toString(),
      },
    }).subscribe({
      next: (page) => {
        this.rows = (page.content || []).map((log: any, i: number) => ({
          id: log.id || `audit_${i}`,
          auditId: log.id ? log.id.substring(0, 8).toUpperCase() : 'UNKNOWN',
          createdAt: log.createdAt || new Date().toISOString(),
          user: log.actorId ? `User ${log.actorId.substring(0, 8)}` : 'System',
          action: this.formatAction(log.action),
          module: this.formatModule(log.entityType),
          resource: log.entityId || '—',
          description: log.action || 'System action',
          ipAddress: log.details?.ipAddress || '—',
          correlationId: log.id ? log.id.substring(0, 12) : '—',
          status: 'Success',
          details: log.details || {},
        }));
        this.total = page.totalElements || this.rows.length;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading audit logs:', err);
        this.loading = false;
      },
    });
  }

  formatAction(action: string): string {
    if (!action) return 'Unknown';
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  formatModule(entityType: string): string {
    if (!entityType) return 'General';
    return entityType.charAt(0).toUpperCase() + entityType.slice(1).toLowerCase();
  }

  applyFilters(): void {
    this.pageIndex = 0;
    this.load();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.filterModule = 'all';
    this.filterAction = 'all';
    this.filterStatus = 'all';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.applyFilters();
  }

  onPageChange(e: PageEvent): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.load();
  }

  refresh(): void {
    this.load();
  }

  viewDetails(log: AuditLog): void {
    console.log('View details:', log);
  }

  exportRow(log: AuditLog): void {
    console.log('Export:', log);
  }
}
