import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserRole } from '../../../core/models';
import { Invitation, WorkspaceService, WorkspaceUser } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    MatSlideToggleModule,
    DatePipe,
  ],
  template: `
    <section>
      <header class="head">
        <div>
          <h1>People & access</h1>
          <p class="muted">Invite teammates, change roles, and disable accounts without deleting audit history.</p>
        </div>
      </header>
      <form class="panel row" [formGroup]="invite" (ngSubmit)="sendInvite()">
        <mat-form-field appearance="outline">
          <mat-label>Invite email</mat-label>
          <input matInput formControlName="email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="DEVELOPER">Developer</mat-option>
            <mat-option value="TEAM_LEAD">Team Lead</mat-option>
            <mat-option value="ADMIN">Admin</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="grow">
          <mat-label>Message (optional)</mat-label>
          <input matInput formControlName="message" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="invite.invalid || inviting">Invite</button>
      </form>
      @if (lastInviteUrl) {
        <p class="invite-url">Invite link (copy now): <code>{{ lastInviteUrl }}</code></p>
      }

      <div class="panel">
        <h2>Members</h2>
        <table mat-table [dataSource]="users" class="full">
          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef>Email</th>
            <td mat-cell *matCellDef="let u">
              <strong>{{ u.displayName }}</strong>
              <div class="muted">{{ u.email }}</div>
            </td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Role</th>
            <td mat-cell *matCellDef="let u">
              <mat-select [value]="u.role" (selectionChange)="changeRole(u, $event.value)">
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
          <ng-container matColumnDef="enabled">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let u">
              <mat-slide-toggle [checked]="u.enabled" (change)="toggle(u, $event.checked)">
                {{ u.enabled ? 'Enabled' : 'Disabled' }}
              </mat-slide-toggle>
            </td>
          </ng-container>
          <ng-container matColumnDef="lastActive">
            <th mat-header-cell *matHeaderCellDef>Last active</th>
            <td mat-cell *matCellDef="let u">{{ u.lastActiveAt | date: 'medium' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      </div>

      <div class="panel">
        <h2>Pending invitations</h2>
        @if (!invitations.length) {
          <p class="muted">No outstanding invites.</p>
        } @else {
          <ul class="invites">
            @for (inv of invitations; track inv.id) {
              <li>
                <div>
                  <strong>{{ inv.email }}</strong>
                  <span class="muted"> · {{ inv.role }} · {{ inv.status }}</span>
                </div>
                <div class="row">
                  <button mat-stroked-button type="button" (click)="resend(inv)">Resend</button>
                  <button mat-button color="warn" type="button" (click)="revoke(inv)">Revoke</button>
                </div>
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  styles: [
    `
      h1, h2 { font-family: var(--cl-display); margin: 0 0 0.4rem; }
      .muted { color: var(--cl-muted); }
      .head { margin-bottom: 1rem; }
      .panel {
        border: 1px solid var(--cl-border);
        border-radius: 12px;
        padding: 1rem;
        margin: 1rem 0;
        background: var(--cl-surface);
      }
      .row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
      .grow { flex: 1; min-width: 180px; }
      .full { width: 100%; }
      .invite-url { word-break: break-all; font-size: 0.85rem; }
      .invites { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
      .invites li { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
    `,
  ],
})
export class UsersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly workspace = inject(WorkspaceService);
  columns = ['email', 'role', 'team', 'enabled', 'lastActive'];
  users: WorkspaceUser[] = [];
  invitations: Invitation[] = [];
  inviting = false;
  lastInviteUrl = '';
  readonly invite = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER' as UserRole, Validators.required],
    message: [''],
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.workspace.listUsers().subscribe({ next: (users) => (this.users = users) });
    this.workspace.listInvitations().subscribe({ next: (inv) => (this.invitations = inv) });
  }

  sendInvite(): void {
    const { email, role, message } = this.invite.getRawValue();
    this.inviting = true;
    this.workspace.invite(email, role as UserRole, message).subscribe({
      next: (created) => {
        this.inviting = false;
        this.lastInviteUrl = created.inviteUrl || '';
        this.toastr.success(`Invite sent to ${email}`);
        this.invite.reset({ email: '', role: 'DEVELOPER', message: '' });
        this.reload();
      },
      error: (err) => {
        this.inviting = false;
        this.toastr.error(err?.error?.error || 'Invite failed');
      },
    });
  }

  changeRole(user: WorkspaceUser, role: UserRole): void {
    this.workspace.updateUser(user.id, { role }).subscribe({
      next: () => this.toastr.info(`Updated role for ${user.email}`),
      error: (err) => this.toastr.error(err?.error?.error || 'Could not update role'),
    });
  }

  toggle(user: WorkspaceUser, enabled: boolean): void {
    this.workspace.updateUser(user.id, { enabled }).subscribe({
      next: () => this.toastr.info(`${user.email} ${enabled ? 'enabled' : 'disabled'}`),
      error: (err) => this.toastr.error(err?.error?.error || 'Could not update status'),
    });
  }

  resend(inv: Invitation): void {
    this.workspace.resendInvitation(inv.id).subscribe({
      next: (created) => {
        this.lastInviteUrl = created.inviteUrl || '';
        this.toastr.success(`Resent invite to ${inv.email}`);
      },
    });
  }

  revoke(inv: Invitation): void {
    this.workspace.revokeInvitation(inv.id).subscribe({
      next: () => {
        this.toastr.info('Invitation revoked');
        this.reload();
      },
    });
  }
}
