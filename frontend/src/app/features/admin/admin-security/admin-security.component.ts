import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { DatePipe } from '@angular/common';
import { debounceTime } from 'rxjs/operators';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface SecurityEvent {
  id: string;
  userId?: string;
  userEmail?: string;
  eventType: string;
  result: 'success' | 'failure' | 'blocked';
  ipAddress?: string;
  deviceInfo?: string;
  createdAt: string;
}

@Component({
  selector: 'app-admin-security',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    DatePipe,
  ],
  template: `
    <div class="admin-security">
      <div class="page-head">
        <div>
          <h1>Security events</h1>
          <p class="muted">Failed logins, lockouts, MFA changes, and new-device access.</p>
        </div>
      </div>

      <form class="filters" [formGroup]="filters">
        <mat-form-field appearance="outline" class="grow">
          <mat-label>User email</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput formControlName="email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Result</mat-label>
          <mat-select formControlName="result">
            <mat-option value="">All</mat-option>
            <mat-option value="success">Success</mat-option>
            <mat-option value="failure">Failure</mat-option>
            <mat-option value="blocked">Blocked</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>From</mat-label>
          <input matInput type="date" formControlName="from" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>To</mat-label>
          <input matInput type="date" formControlName="to" />
        </mat-form-field>
        <button mat-stroked-button type="button" (click)="reload()">
          <mat-icon>search</mat-icon>
          Search
        </button>
      </form>

      @if (loading) {
        <p class="muted">Loading…</p>
      } @else if (events.length === 0) {
        <p class="muted center">No security events match your filters.</p>
      } @else {
        <table mat-table [dataSource]="events" class="full">
          <ng-container matColumnDef="time">
            <th mat-header-cell *matHeaderCellDef>Time</th>
            <td mat-cell *matCellDef="let e">{{ e.createdAt | date:'medium' }}</td>
          </ng-container>
          <ng-container matColumnDef="user">
            <th mat-header-cell *matHeaderCellDef>User</th>
            <td mat-cell *matCellDef="let e">{{ e.userEmail || e.userId || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="event">
            <th mat-header-cell *matHeaderCellDef>Event</th>
            <td mat-cell *matCellDef="let e"><code>{{ e.eventType }}</code></td>
          </ng-container>
          <ng-container matColumnDef="result">
            <th mat-header-cell *matHeaderCellDef>Result</th>
            <td mat-cell *matCellDef="let e">
              <span class="result-badge" [attr.data-result]="e.result">{{ e.result }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="ip">
            <th mat-header-cell *matHeaderCellDef>IP address</th>
            <td mat-cell *matCellDef="let e">{{ e.ipAddress || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="device">
            <th mat-header-cell *matHeaderCellDef>Device</th>
            <td mat-cell *matCellDef="let e">{{ e.deviceInfo || '—' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let r; columns: cols" [class.failed-row]="r.result === 'failure' || r.result === 'blocked'"></tr>
        </table>
      }
    </div>
  `,
  styles: [`
    .admin-security { display: grid; gap: 1.25rem; }
    .page-head h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; }
    .grow { flex: 1; min-width: 200px; }
    .full { width: 100%; }
    .center { text-align: center; padding: 2rem 0; }
    code { font-family: monospace; font-size: 0.85rem; }
    .result-badge { padding: 3px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 500; }
    .result-badge[data-result="success"] { background: #dcfce7; color: #166534; }
    .result-badge[data-result="failure"] { background: #fee2e2; color: #991b1b; }
    .result-badge[data-result="blocked"] { background: #fef3c7; color: #92400e; }
    .failed-row td { background: color-mix(in srgb, #dc2626 4%, transparent); }
  `],
})
export class AdminSecurityComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);

  events: SecurityEvent[] = [];
  loading = true;
  cols = ['time', 'user', 'event', 'result', 'ip', 'device'];

  readonly filters = this.fb.nonNullable.group({
    email: [''],
    result: [''],
    from: [''],
    to: [''],
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading = true;
    const f = this.filters.getRawValue();
    this.workspace.getSecurityEvents?.(f).subscribe({
      next: (evs) => { this.events = evs || []; this.loading = false; },
      error: () => (this.loading = false),
    });
  }
}
