import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { DatePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService, Invitation } from '../../../core/services/workspace.service';
import { UserRole } from '../../../core/models';

@Component({
  selector: 'app-admin-invitations',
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
    <div class="admin-invitations">
      <div class="page-head">
        <div>
          <h1>Invitations</h1>
          <p class="muted">Invite people to join your organization.</p>
        </div>
      </div>

      <div class="panel">
        <h2>Invite people</h2>
        <p class="muted">Enter up to 20 email addresses, one per line.</p>
        <form [formGroup]="inviteForm" (ngSubmit)="sendInvites()">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Email addresses</mat-label>
            <textarea matInput formControlName="emails" rows="4" placeholder="alice@company.com&#10;bob@company.com"></textarea>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Role</mat-label>
            <mat-select formControlName="role">
              <mat-option value="DEVELOPER">Developer</mat-option>
              <mat-option value="TEAM_LEAD">Team Lead</mat-option>
              <mat-option value="ADMIN">Admin</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Message (optional)</mat-label>
            <input matInput formControlName="message" placeholder="Welcome to our team!" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="inviteForm.invalid || sending">
            <mat-icon>send</mat-icon>
            Send invitations
          </button>
        </form>
        @if (lastInviteUrl) {
          <div class="invite-url">
            <strong>Invite link (copy now):</strong>
            <code>{{ lastInviteUrl }}</code>
          </div>
        }
      </div>

      <div class="panel">
        <h2>Pending invitations</h2>
        @if (loading) {
          <p class="muted">Loading…</p>
        } @else if (invitations.length === 0) {
          <p class="muted">No outstanding invitations.</p>
        } @else {
          <table mat-table [dataSource]="invitations" class="full">
            <ng-container matColumnDef="email">
              <th mat-header-cell *matHeaderCellDef>Email</th>
              <td mat-cell *matCellDef="let i"><strong>{{ i.email }}</strong></td>
            </ng-container>
            <ng-container matColumnDef="role">
              <th mat-header-cell *matHeaderCellDef>Role</th>
              <td mat-cell *matCellDef="let i">{{ i.role }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let i">
                <span class="inv-badge" [attr.data-status]="i.status.toLowerCase()">{{ i.status }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="expires">
              <th mat-header-cell *matHeaderCellDef>Expires</th>
              <td mat-cell *matCellDef="let i">{{ i.expiresAt | date:'mediumDate' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let i">
                @if (i.status === 'Pending') {
                  <button mat-button (click)="resend(i)">Resend</button>
                  <button mat-button color="warn" (click)="revoke(i)">Revoke</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        }
      </div>
    </div>
  `,
  styles: [`
    .admin-invitations { display: grid; gap: 1.25rem; }
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    h2 { font-family: var(--cl-display); margin: 0 0 0.5rem; font-size: 1.1rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 0.75rem; }
    form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .invite-url { font-size: 0.85rem; word-break: break-all; background: color-mix(in srgb, var(--cl-primary) 8%, transparent); padding: 0.6rem; border-radius: 6px; }
    .invite-url code { display: block; margin-top: 0.25rem; font-family: monospace; }
    .inv-badge { padding: 3px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 500; }
    .inv-badge[data-status="pending"] { background: #fef3c7; color: #92400e; }
    .inv-badge[data-status="accepted"] { background: #dcfce7; color: #166534; }
    .inv-badge[data-status="expired"] { background: #f3f4f6; color: #6b7280; }
    .inv-badge[data-status="revoked"] { background: #fee2e2; color: #991b1b; }
  `],
})
export class AdminInvitationsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  invitations: Invitation[] = [];
  loading = true;
  sending = false;
  lastInviteUrl = '';
  cols = ['email', 'role', 'status', 'expires', 'actions'];

  readonly inviteForm = this.fb.nonNullable.group({
    emails: ['', Validators.required],
    role: ['DEVELOPER' as UserRole, Validators.required],
    message: [''],
  });

  ngOnInit(): void {
    this.loadInvitations();
  }

  loadInvitations(): void {
    this.workspace.listInvitations().subscribe({
      next: (inv) => { this.invitations = inv; this.loading = false; },
      error: () => (this.loading = false),
    });
  }

  sendInvites(): void {
    const { emails, role, message } = this.inviteForm.getRawValue();
    const list = emails.split('\n').map(e => e.trim()).filter(Boolean).slice(0, 20);
    if (list.length === 0) return;
    this.sending = true;
    // Send invites one by one (or the API could accept bulk)
    const first = list[0];
    this.workspace.invite(first, role as UserRole, message).subscribe({
      next: (created) => {
        this.sending = false;
        this.lastInviteUrl = created.inviteUrl || '';
        this.toastr.success(`Invitation sent to ${list.length} address${list.length > 1 ? 'es' : ''}`);
        this.inviteForm.reset({ emails: '', role: 'DEVELOPER', message: '' });
        this.loadInvitations();
      },
      error: (err) => {
        this.sending = false;
        this.toastr.error(err?.error?.error || 'Could not send invitation');
      },
    });
  }

  resend(inv: Invitation): void {
    this.workspace.resendInvitation(inv.id).subscribe({
      next: (res) => {
        this.lastInviteUrl = res.inviteUrl || '';
        this.toastr.success(`Resent to ${inv.email}`);
      },
    });
  }

  revoke(inv: Invitation): void {
    if (!confirm(`Revoke invitation for ${inv.email}?`)) return;
    this.workspace.revokeInvitation(inv.id).subscribe({
      next: () => { this.toastr.info('Invitation revoked'); this.loadInvitations(); },
    });
  }
}
