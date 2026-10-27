import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface Session {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  lastActiveAt: string;
  current: boolean;
}

interface LoginAttempt {
  createdAt: string;
  success: boolean;
  ipAddress?: string;
  deviceInfo?: string;
}

@Component({
  selector: 'app-profile-security',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
    MatChipsModule,
    DatePipe,
  ],
  template: `
    <section class="profile-wrap">
      <nav class="profile-tabs" aria-label="Profile navigation">
        <a routerLink="/profile/overview" routerLinkActive="active">Overview</a>
        <a routerLink="/profile/security" routerLinkActive="active">Security</a>
        <a routerLink="/profile/connected-accounts" routerLinkActive="active">Connected accounts</a>
        <a routerLink="/profile/notifications" routerLinkActive="active">Notifications</a>
        <a routerLink="/profile/api-tokens" routerLinkActive="active">API tokens</a>
        <a routerLink="/profile/privacy" routerLinkActive="active">Data & privacy</a>
      </nav>

      <!-- Change Password -->
      <div class="panel">
        <h2>Change password</h2>
        @if (pwSuccess) {
          <p class="success-msg"><mat-icon>check_circle</mat-icon> {{ pwSuccess }}</p>
        }
        <form [formGroup]="pwForm" (ngSubmit)="changePassword()">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Current password</mat-label>
            <input matInput [type]="showCurrent ? 'text' : 'password'" formControlName="currentPassword" />
            <button mat-icon-button matSuffix type="button" (click)="showCurrent = !showCurrent" [attr.aria-label]="showCurrent ? 'Hide' : 'Show'">
              <mat-icon>{{ showCurrent ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>New password</mat-label>
            <input matInput [type]="showNew ? 'text' : 'password'" formControlName="newPassword" (input)="checkStrength()" />
            <button mat-icon-button matSuffix type="button" (click)="showNew = !showNew" [attr.aria-label]="showNew ? 'Hide' : 'Show'">
              <mat-icon>{{ showNew ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-hint>Minimum 10 characters</mat-hint>
          </mat-form-field>
          <div class="strength-bar" [attr.data-level]="strengthLevel">
            <div class="bar-fill"></div>
            <span class="label">{{ strengthLabel }}</span>
          </div>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Confirm new password</mat-label>
            <input matInput [type]="showConfirm ? 'text' : 'password'" formControlName="confirmPassword" />
            <button mat-icon-button matSuffix type="button" (click)="showConfirm = !showConfirm">
              <mat-icon>{{ showConfirm ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            @if (pwForm.errors?.['mismatch'] && pwForm.controls.confirmPassword.touched) {
              <mat-error>Passwords do not match</mat-error>
            }
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="pwForm.invalid || changingPw">Update password</button>
        </form>
      </div>

      <!-- Active Sessions -->
      <div class="panel">
        <div class="panel-head">
          <h2>Active sessions</h2>
          <button mat-stroked-button color="warn" type="button" (click)="signOutAll()" [disabled]="revoking">Sign out all other sessions</button>
        </div>
        <table mat-table [dataSource]="sessions" class="full">
          <ng-container matColumnDef="device">
            <th mat-header-cell *matHeaderCellDef>Device</th>
            <td mat-cell *matCellDef="let s">
              {{ s.deviceInfo }}
              @if (s.current) { <mat-chip color="primary" highlighted>This device</mat-chip> }
            </td>
          </ng-container>
          <ng-container matColumnDef="ip">
            <th mat-header-cell *matHeaderCellDef>IP address</th>
            <td mat-cell *matCellDef="let s">{{ s.ipAddress }}</td>
          </ng-container>
          <ng-container matColumnDef="lastActive">
            <th mat-header-cell *matHeaderCellDef>Last active</th>
            <td mat-cell *matCellDef="let s">{{ s.lastActiveAt | date:'medium' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let s">
              @if (!s.current) {
                <button mat-button color="warn" (click)="revokeSession(s.id)">Revoke</button>
              }
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="sessionCols"></tr>
          <tr mat-row *matRowDef="let r; columns: sessionCols"></tr>
        </table>
      </div>

      <!-- Login History -->
      <div class="panel">
        <h2>Login history</h2>
        <table mat-table [dataSource]="loginHistory" class="full">
          <ng-container matColumnDef="time">
            <th mat-header-cell *matHeaderCellDef>Time</th>
            <td mat-cell *matCellDef="let l">{{ l.createdAt | date:'medium' }}</td>
          </ng-container>
          <ng-container matColumnDef="result">
            <th mat-header-cell *matHeaderCellDef>Result</th>
            <td mat-cell *matCellDef="let l">
              <span [class]="l.success ? 'success-chip' : 'fail-chip'">
                {{ l.success ? 'Success' : 'Failed' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="ip">
            <th mat-header-cell *matHeaderCellDef>IP address</th>
            <td mat-cell *matCellDef="let l">{{ l.ipAddress || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="device">
            <th mat-header-cell *matHeaderCellDef>Device</th>
            <td mat-cell *matCellDef="let l">{{ l.deviceInfo || '—' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="historyCols"></tr>
          <tr mat-row *matRowDef="let r; columns: historyCols" [class.failed-row]="!r.success"></tr>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .profile-wrap { display: grid; gap: 1.25rem; max-width: 720px; }
    .profile-tabs { display: flex; flex-wrap: wrap; gap: 0.25rem; border-bottom: 1px solid var(--cl-border); padding-bottom: 0.5rem; }
    .profile-tabs a { padding: 0.4rem 0.85rem; border-radius: 6px; font-size: 0.9rem; text-decoration: none; color: var(--cl-muted); }
    .profile-tabs a.active { background: var(--cl-primary); color: #fff; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 0.9rem; }
    .panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.15rem; }
    form { display: grid; gap: 0.4rem; }
    .full { width: 100%; }
    .success-msg { display: flex; align-items: center; gap: 0.4rem; color: #059669; margin: 0; }
    .strength-bar { position: relative; height: 6px; background: var(--cl-border); border-radius: 4px; overflow: hidden; margin-bottom: 0.25rem; }
    .strength-bar .bar-fill { height: 100%; width: 0; transition: width 0.3s, background 0.3s; border-radius: 4px; }
    .strength-bar[data-level="1"] .bar-fill { width: 25%; background: #dc2626; }
    .strength-bar[data-level="2"] .bar-fill { width: 50%; background: #f59e0b; }
    .strength-bar[data-level="3"] .bar-fill { width: 75%; background: #3b82f6; }
    .strength-bar[data-level="4"] .bar-fill { width: 100%; background: #059669; }
    .strength-bar .label { position: absolute; right: 0; top: 8px; font-size: 0.75rem; color: var(--cl-muted); }
    .success-chip { background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 9999px; font-size: 0.8rem; }
    .fail-chip { background: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 9999px; font-size: 0.8rem; }
    .failed-row td { color: var(--cl-muted); }
  `],
})
export class ProfileSecurityComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  sessions: Session[] = [];
  loginHistory: LoginAttempt[] = [];
  revoking = false;
  changingPw = false;
  pwSuccess = '';
  showCurrent = false;
  showNew = false;
  showConfirm = false;
  strengthLevel = 0;
  strengthLabel = '';

  readonly sessionCols = ['device', 'ip', 'lastActive', 'actions'];
  readonly historyCols = ['time', 'result', 'ip', 'device'];

  readonly pwForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(10)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: (g) => g.get('newPassword')?.value !== g.get('confirmPassword')?.value ? { mismatch: true } : null }
  );

  ngOnInit(): void {
    this.workspace.listSessions?.().subscribe({ next: (s) => (this.sessions = s), error: () => {} });
    this.workspace.loginAttempts().subscribe({ next: (h) => (this.loginHistory = h.slice(0, 10)), error: () => {} });
  }

  checkStrength(): void {
    const pw = this.pwForm.controls.newPassword.value;
    let level = 0;
    if (pw.length >= 10) level++;
    if (/[A-Z]/.test(pw)) level++;
    if (/[0-9]/.test(pw)) level++;
    if (/[^A-Za-z0-9]/.test(pw)) level++;
    this.strengthLevel = level;
    this.strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][level];
  }

  changePassword(): void {
    if (this.pwForm.invalid) return;
    this.changingPw = true;
    this.pwSuccess = '';
    const { currentPassword, newPassword } = this.pwForm.getRawValue();
    this.workspace.changePassword(currentPassword, newPassword).subscribe({
      next: (res) => {
        this.changingPw = false;
        this.pwSuccess = res.message || 'Password updated successfully.';
        this.pwForm.reset();
      },
      error: (err) => {
        this.changingPw = false;
        this.toastr.error(err?.error?.error || 'Could not change password');
      },
    });
  }

  revokeSession(id: string): void {
    this.workspace.revokeSession?.(id).subscribe({
      next: () => {
        this.sessions = this.sessions.filter(s => s.id !== id);
        this.toastr.success('Session revoked');
      },
      error: () => this.toastr.error('Could not revoke session'),
    });
  }

  signOutAll(): void {
    this.revoking = true;
    this.workspace.signOutAllSessions?.().subscribe({
      next: () => {
        this.revoking = false;
        this.toastr.success('All other sessions signed out');
        this.workspace.listSessions?.().subscribe({ next: (s) => (this.sessions = s) });
      },
      error: () => {
        this.revoking = false;
        this.toastr.error('Could not sign out sessions');
      },
    });
  }
}
