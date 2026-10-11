import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';
import { PaginatedTableComponent } from '../../../shared/components/paginated-table/paginated-table.component';
import { DatePipe } from '@angular/common';

interface UserRow {
  id: string;
  email: string;
  role: string;
  enabled: boolean;
  lastActive: string;
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatTableModule, MatSlideToggleModule, PaginatedTableComponent, DatePipe,
  ],
  template: `
    <section>
      <h1 i18n>User & role management</h1>
      <form class="panel row" [formGroup]="invite" (ngSubmit)="sendInvite()">
        <mat-form-field appearance="outline">
          <mat-label i18n>Invite email</mat-label>
          <input matInput formControlName="email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label i18n>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="DEVELOPER">Developer</mat-option>
            <mat-option value="TEAM_LEAD">Team Lead</mat-option>
            <mat-option value="ADMIN">Admin</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="invite.invalid" i18n>Invite</button>
      </form>

      <app-paginated-table [total]="users.length" [pageIndex]="pageIndex" [pageSize]="pageSize" (pageChange)="onPage($event)">
        <table mat-table [dataSource]="pageRows" class="full panel">
          <ng-container matColumnDef="email">
            <th mat-header-cell *matHeaderCellDef i18n>Email</th>
            <td mat-cell *matCellDef="let u">{{ u.email }}</td>
          </ng-container>
          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef i18n>Role</th>
            <td mat-cell *matCellDef="let u">
              <mat-select [value]="u.role" (selectionChange)="changeRole(u, $event.value)">
                <mat-option value="DEVELOPER">Developer</mat-option>
                <mat-option value="TEAM_LEAD">Team Lead</mat-option>
                <mat-option value="ADMIN">Admin</mat-option>
              </mat-select>
            </td>
          </ng-container>
          <ng-container matColumnDef="enabled">
            <th mat-header-cell *matHeaderCellDef i18n>Status</th>
            <td mat-cell *matCellDef="let u">
              <mat-slide-toggle [checked]="u.enabled" (change)="toggle(u, $event.checked)" i18n>
                {{ u.enabled ? 'Enabled' : 'Disabled' }}
              </mat-slide-toggle>
            </td>
          </ng-container>
          <ng-container matColumnDef="lastActive">
            <th mat-header-cell *matHeaderCellDef i18n>Last active</th>
            <td mat-cell *matCellDef="let u">{{ u.lastActive | date: 'mediumDate' }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      </app-paginated-table>
    </section>
  `,
  styles: [
    `
      h1 { font-family: var(--cl-display); }
      .panel { border: 1px solid var(--cl-border); border-radius: 12px; padding: 1rem; margin: 1rem 0; background: color-mix(in srgb, var(--cl-surface) 90%, transparent); }
      .row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
      .full { width: 100%; }
    `,
  ],
})
export class UsersComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  columns = ['email', 'role', 'enabled', 'lastActive'];
  pageIndex = 0;
  pageSize = 25;
  users: UserRow[] = [
    { id: '1', email: 'admin@codebuddies.dev', role: 'ADMIN', enabled: true, lastActive: new Date().toISOString() },
    { id: '2', email: 'lead@codebuddies.dev', role: 'TEAM_LEAD', enabled: true, lastActive: new Date().toISOString() },
    { id: '3', email: 'dev@codebuddies.dev', role: 'DEVELOPER', enabled: true, lastActive: new Date().toISOString() },
  ];
  readonly invite = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER', Validators.required],
  });

  get pageRows(): UserRow[] {
    const start = this.pageIndex * this.pageSize;
    return this.users.slice(start, start + this.pageSize);
  }

  onPage(e: { pageIndex: number; pageSize: number }): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
  }

  sendInvite(): void {
    const { email, role } = this.invite.getRawValue();
    this.users = [
      { id: crypto.randomUUID(), email, role, enabled: true, lastActive: new Date().toISOString() },
      ...this.users,
    ];
    this.toastr.success(`Invite sent to ${email}`);
    this.invite.reset({ email: '', role: 'DEVELOPER' });
  }

  changeRole(user: UserRow, role: string): void {
    user.role = role;
    this.toastr.info(`Updated role for ${user.email}`);
  }

  toggle(user: UserRow, enabled: boolean): void {
    user.enabled = enabled;
    this.toastr.info(`${user.email} ${enabled ? 'enabled' : 'disabled'}`);
  }
}
