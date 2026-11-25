import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface BlockedIP {
  ipAddress: string;
  reason: string;
  attempts: number;
  blocked: string;
  status: string;
}

interface ActiveSession {
  id: string;
  user: string;
  ipAddress: string;
  device: string;
  lastActive: string;
  duration: string;
}

@Component({
  selector: 'app-security-management',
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
    MatCardModule,
    MatMenuModule,
  ],
  template: `
    <div class="security-management">
      <!-- Header Banner -->
      <div class="banner">
        <div class="banner-icon">
          <mat-icon>security</mat-icon>
        </div>
        <div class="banner-content">
          <div class="banner-label">SECURITY & AUDIT</div>
          <h1>Security Management</h1>
          <p>Manage system security settings and monitor security-related activities</p>
          
          <div class="banner-stats">
            <div class="stat-item">
              <mat-icon>shield</mat-icon>
              <span>Security Status</span>
            </div>
            <div class="stat-item">
              <mat-icon>verified_user</mat-icon>
              <span>System Protected</span>
            </div>
            <div class="stat-item">
              <mat-icon>admin_panel_settings</mat-icon>
              <span>Enhanced Security</span>
            </div>
          </div>
        </div>
        <button mat-raised-button color="primary" class="refresh-btn" (click)="refresh()">
          <mat-icon>refresh</mat-icon>
          Refresh
        </button>
      </div>

      <!-- Alert Message -->
      <div class="alert-message">
        <mat-icon>warning</mat-icon>
        <span>Five failed logins within 10 minutes requires a permanent IP or unrecognized browser-fingerprint block. Five successful sign-ins/logins on a user account
         within 30 minutes restricts that account for 10 minutes. Removing an account restriction does not remove security event logs or device blocks.</span>
      </div>

      <!-- Action Buttons -->
      <div class="action-buttons">
        <button mat-raised-button color="primary" (click)="showPermanentBlocks = true">
          <mat-icon>block</mat-icon>
          Permanent Blocks
        </button>
        <button mat-raised-button (click)="showActiveSessions = true">
          <mat-icon>people</mat-icon>
          Active Sessions
        </button>
        <button mat-raised-button (click)="showAccountRestrictions = true">
          <mat-icon>lock</mat-icon>
          Account Restrictions
        </button>
      </div>

      <!-- Block IP Address Section -->
      <div class="section-card">
        <h2>
          <mat-icon>block</mat-icon>
          Block IP Address
        </h2>
        
        <form [formGroup]="blockIPForm" (ngSubmit)="blockIP()">
          <div class="form-row">
            <mat-form-field appearance="outline" class="ip-field">
              <mat-label>IP Address</mat-label>
              <input matInput formControlName="ipAddress" placeholder="e.g. 192.168.1.1" />
            </mat-form-field>
            
            <mat-form-field appearance="outline" class="reason-field">
              <mat-label>Reason to block</mat-label>
              <input matInput formControlName="reason" placeholder="e.g. Suspicious activity, repeated failed logins..." />
            </mat-form-field>
            
            <button mat-raised-button color="warn" type="submit" [disabled]="blockIPForm.invalid">
              <mat-icon>block</mat-icon>
              Block IP
            </button>
          </div>
        </form>
      </div>

      <!-- Permanent Blocks Section -->
      <div class="section-card">
        <div class="section-header">
          <h2>
            <mat-icon>block</mat-icon>
            Permanent Blocks
          </h2>
          <div class="search-box">
            <mat-form-field appearance="outline">
              <mat-label>Search by IP or reason...</mat-label>
              <input matInput [(ngModel)]="searchTerm" />
            </mat-form-field>
          </div>
        </div>

        @if (blockedIPs.length === 0) {
          <p class="no-data">No permanent blocks found</p>
        } @else {
          <table mat-table [dataSource]="blockedIPs" class="data-table">
            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef>TYPE / IDENTIFIER</th>
              <td mat-cell *matCellDef="let row">
                <div class="type-cell">
                  <mat-icon class="type-icon">{{ row.ipAddress.includes(':') ? 'fingerprint' : 'public' }}</mat-icon>
                  <span class="type-text">{{ row.ipAddress }}</span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="reason">
              <th mat-header-cell *matHeaderCellDef>REASON</th>
              <td mat-cell *matCellDef="let row">{{ row.reason }}</td>
            </ng-container>

            <ng-container matColumnDef="attempts">
              <th mat-header-cell *matHeaderCellDef>ATTEMPTS</th>
              <td mat-cell *matCellDef="let row">{{ row.attempts }}</td>
            </ng-container>

            <ng-container matColumnDef="blocked">
              <th mat-header-cell *matHeaderCellDef>STATUS / ADMIN</th>
              <td mat-cell *matCellDef="let row">
                <div class="status-cell">
                  <mat-chip-set>
                    <mat-chip [class]="'status-chip status-' + row.status">{{ row.status }}</mat-chip>
                  </mat-chip-set>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>ACTIONS</th>
              <td mat-cell *matCellDef="let row">
                <button mat-icon-button [matMenuTriggerFor]="menu" class="action-btn">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="unblockIP(row.ipAddress)">
                    <mat-icon>check_circle</mat-icon>
                    <span>Unblock</span>
                  </button>
                  <button mat-menu-item>
                    <mat-icon>info</mat-icon>
                    <span>View Details</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="blockColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: blockColumns;"></tr>
          </table>
        }
      </div>
    </div>
  `,
  styles: [`
    ::ng-deep .content {
      max-width: none !important;
      margin: 0 !important;
    }

    .security-management {
      padding: 0.5cm;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Banner Styles */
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
      display: flex;
      align-items: center;
      justify-content: center;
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
      margin-bottom: 0.5rem;
    }

    .banner h1 {
      margin: 0 0 0.5rem 0;
      font-size: 2rem;
      font-weight: 700;
    }

    .banner p {
      margin: 0;
      opacity: 0.9;
      font-size: 0.95rem;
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
      font-size: 0.9rem;
      opacity: 0.95;
    }

    .stat-item mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .refresh-btn {
      position: absolute;
      top: 2rem;
      right: 2rem;
    }

    /* Alert Message */
    .alert-message {
      background: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      color: #92400e;
    }

    .alert-message mat-icon {
      color: #f59e0b;
      margin-top: 2px;
    }

    /* Action Buttons */
    .action-buttons {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }

    /* Section Card */
    .section-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .section-card h2 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0 0 1.5rem 0;
      font-size: 1.25rem;
      font-weight: 600;
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .section-header h2 {
      margin: 0;
    }

    /* Form Styles */
    .form-row {
      display: flex;
      gap: 1rem;
      align-items: flex-start;
    }

    .ip-field {
      flex: 0 0 200px;
    }

    .reason-field {
      flex: 1;
    }

    /* Table Styles */
    .data-table {
      width: 100%;
      background: white;
    }

    .data-table th {
      background: #f9fafb;
      font-weight: 600;
      font-size: 0.75rem;
      letter-spacing: 0.5px;
      color: #6b7280;
    }

    .data-table td {
      padding: 1rem;
    }

    .type-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .type-icon {
      color: #6b7280;
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .type-text {
      font-family: monospace;
      font-size: 0.9rem;
    }

    .status-cell {
      display: flex;
      align-items: center;
    }

    .status-chip {
      font-size: 0.75rem;
      font-weight: 500;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
    }

    .status-blocked {
      background: #fee2e2;
      color: #991b1b;
    }

    .status-active {
      background: #dcfce7;
      color: #166534;
    }

    .action-btn {
      color: #6b7280;
    }

    .no-data {
      text-align: center;
      padding: 3rem;
      color: #9ca3af;
    }

    .search-box mat-form-field {
      width: 300px;
    }
  `],
})
export class SecurityManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);

  showPermanentBlocks = false;
  showActiveSessions = false;
  showAccountRestrictions = false;
  searchTerm = '';

  blockedIPs: BlockedIP[] = [];
  blockColumns = ['type', 'reason', 'attempts', 'blocked', 'actions'];

  blockIPForm = this.fb.group({
    ipAddress: ['', [Validators.required, Validators.pattern(/^(\d{1,3}\.){3}\d{1,3}$/)]],
    reason: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadBlockedIPs();
  }

  loadBlockedIPs(): void {
    // Mock data - replace with actual API call
    this.blockedIPs = [
      {
        ipAddress: '192.168.1.1',
        reason: 'Repeated failed login attempts',
        attempts: 15,
        blocked: 'Nov 25, 2026',
        status: 'blocked'
      }
    ];
  }

  blockIP(): void {
    if (this.blockIPForm.valid) {
      const { ipAddress, reason } = this.blockIPForm.value;
      console.log('Blocking IP:', ipAddress, 'Reason:', reason);
      this.blockIPForm.reset();
      this.loadBlockedIPs();
    }
  }

  unblockIP(ipAddress: string): void {
    console.log('Unblocking IP:', ipAddress);
    this.loadBlockedIPs();
  }

  refresh(): void {
    this.loadBlockedIPs();
  }
}
