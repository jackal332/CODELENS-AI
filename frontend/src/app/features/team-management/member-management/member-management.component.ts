import { Component, OnInit, inject, Inject } from '@angular/core';
import { CommonModule, TitleCasePipe, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { ToastrService } from 'ngx-toastr';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';

@Component({
  selector: 'app-member-management',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatMenuModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    TitleCasePipe,
    DatePipe,
    SecurityBannerComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
  ],
  templateUrl: './member-management.component.html',
  styleUrl: './member-management.component.scss',
})
export class MemberManagementComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly dialog = inject(MatDialog);
  private readonly toastr = inject(ToastrService);

  loading = true;
  teamMembers: any[] = [];
  displayedColumns = ['email', 'displayName', 'role', 'status', 'createdAt', 'actions'];

  bannerStats: BannerStat[] = [
    { icon: 'people', label: 'Team Members' },
    { icon: 'person_add', label: 'Invite' },
    { icon: 'security', label: 'Manage' }
  ];

  ngOnInit(): void {
    this.loadTeamMembers();
  }

  loadTeamMembers(): void {
    this.loading = true;
    const currentUser = this.auth.profile();
    const teamId = currentUser?.teamId;

    if (teamId) {
      this.workspace.teamMembers(teamId).subscribe({
        next: (members: any[]) => {
          this.teamMembers = members;
          this.loading = false;
        },
        error: () => {
          this.toastr.error('Failed to load team members');
          this.loading = false;
        },
      });
    } else {
      this.loading = false;
    }
  }

  refresh = (): void => {
    this.loadTeamMembers();
  };

  inviteTeamMember(): void {
    const dialogRef = this.dialog.open(InviteTeamMemberDialog, {
      width: '400px',
      data: { workspace: this.workspace, toastr: this.toastr },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTeamMembers();
      }
    });
  }

  viewMember(member: any): void {
    this.dialog.open(ViewTeamMemberDialog, {
      width: '500px',
      data: { member },
    });
  }

  editMember(member: any): void {
    const dialogRef = this.dialog.open(EditTeamMemberDialog, {
      width: '400px',
      data: { member, workspace: this.workspace, toastr: this.toastr },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTeamMembers();
      }
    });
  }

  deactivateMember(member: any): void {
    if (confirm(`Are you sure you want to deactivate ${member.email}?`)) {
      this.workspace.updateUser(member.id, { status: 'DISABLED' }).subscribe({
        next: () => {
          this.toastr.success('Member deactivated');
          this.loadTeamMembers();
        },
        error: () => this.toastr.error('Failed to deactivate member'),
      });
    }
  }

  suspendMember(member: any): void {
    if (confirm(`Are you sure you want to suspend ${member.email}?`)) {
      this.workspace.updateUser(member.id, { status: 'SUSPENDED' }).subscribe({
        next: () => {
          this.toastr.success('Member suspended');
          this.loadTeamMembers();
        },
        error: () => this.toastr.error('Failed to suspend member'),
      });
    }
  }

  deleteMember(member: any): void {
    if (confirm(`Are you sure you want to delete ${member.email}? This cannot be undone.`)) {
      this.workspace.deleteUser(member.id).subscribe({
        next: () => {
          this.toastr.success('Member deleted');
          this.loadTeamMembers();
        },
        error: () => this.toastr.error('Failed to delete member'),
      });
    }
  }

  resendInvite(member: any): void {
    if (member.status !== 'PENDING') {
      this.toastr.warning('Can only resend invites to pending members');
      return;
    }

    this.workspace.invite(member.email, member.role, '').subscribe({
      next: () => {
        this.toastr.success('Invite resent successfully');
      },
      error: () => this.toastr.error('Failed to resend invite'),
    });
  }

  getRoleColor(role: string): string {
    switch (role) {
      case 'ADMIN':
        return '#d32f2f';
      case 'TEAM_LEAD':
        return '#f57c00';
      case 'DEVELOPER':
        return '#1976d2';
      default:
        return '#757575';
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return '#4caf50';
      case 'PENDING':
        return '#ff9800';
      case 'SUSPENDED':
        return '#f57c00';
      case 'DISABLED':
        return '#f44336';
      default:
        return '#757575';
    }
  }
}

// Dialog component for inviting team members
@Component({
  selector: 'app-invite-team-member-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatIconModule,
  ],
  template: `
    <h2 matDialogTitle i18n>Invite Team Member</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Email</mat-label>
          <input matInput type="email" formControlName="email" placeholder="member@example.com" />
          @if (form.get('email')?.hasError('required')) {
            <mat-error i18n>Email is required</mat-error>
          }
          @if (form.get('email')?.hasError('email')) {
            <mat-error i18n>Invalid email</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="DEVELOPER" i18n>Developer</mat-option>
            <mat-option value="TEAM_LEAD" i18n>Team Lead</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Message (optional)</mat-label>
          <textarea matInput formControlName="message" placeholder="Welcome to the team..." rows="3"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()" i18n>Cancel</button>
      <button mat-flat-button color="primary" (click)="onInvite()" [disabled]="form.invalid || sending" i18n>
        {{ sending ? 'Sending...' : 'Send Invite' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    mat-dialog-actions { padding: 1rem 0 0; }
  `],
})
export class InviteTeamMemberDialog {
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    role: ['DEVELOPER', Validators.required],
    message: [''],
  });
  sending = false;

  constructor(
    private dialogRef: MatDialogRef<InviteTeamMemberDialog>,
    @Inject(MAT_DIALOG_DATA) private data: any,
  ) {}

  onCancel(): void {
    this.dialogRef.close();
  }

  onInvite(): void {
    if (this.form.invalid) return;
    this.sending = true;
    const { email, role, message } = this.form.getRawValue();
    this.data.workspace.invite(email, role, message).subscribe({
      next: () => {
        this.sending = false;
        this.data.toastr.success('Invitation sent successfully');
        this.dialogRef.close(true);
      },
      error: (err: any) => {
        this.sending = false;
        this.data.toastr.error(err?.error?.error || 'Failed to send invitation');
      },
    });
  }
}

// Dialog component for viewing team member details
@Component({
  selector: 'app-view-team-member-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, TitleCasePipe, DatePipe],
  template: `
    <h2 matDialogTitle i18n>Member Details</h2>
    <mat-dialog-content>
      <div class="details">
        <div class="detail-row">
          <label i18n>Email</label>
          <strong>{{ member.email }}</strong>
        </div>
        <div class="detail-row">
          <label i18n>Name</label>
          <strong>{{ member.displayName || '—' }}</strong>
        </div>
        <div class="detail-row">
          <label i18n>Role</label>
          <strong>{{ member.role | titlecase }}</strong>
        </div>
        <div class="detail-row">
          <label i18n>Status</label>
          <strong>{{ member.status | titlecase }}</strong>
        </div>
        <div class="detail-row">
          <label i18n>Joined</label>
          <strong>{{ member.createdAt | date: 'short' }}</strong>
        </div>
        @if (member.lastLogin) {
          <div class="detail-row">
            <label i18n>Last Login</label>
            <strong>{{ member.lastLogin | date: 'short' }}</strong>
          </div>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onClose()" i18n>Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .details { display: grid; gap: 1rem; }
    .detail-row { display: grid; gap: 0.25rem; }
    .detail-row label { font-size: 0.875rem; color: rgba(0,0,0,0.6); }
    mat-dialog-actions { padding: 1rem 0 0; }
  `],
})
export class ViewTeamMemberDialog {
  member: any;

  constructor(
    private dialogRef: MatDialogRef<ViewTeamMemberDialog>,
    @Inject(MAT_DIALOG_DATA) private data: any,
  ) {
    this.member = data.member;
  }

  onClose(): void {
    this.dialogRef.close();
  }
}

// Dialog component for editing team member role
@Component({
  selector: 'app-edit-team-member-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatIconModule,
  ],
  template: `
    <h2 matDialogTitle i18n>Edit Team Member</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="form">
        <div class="info">
          <p><strong i18n>Email:</strong> {{ member.email }}</p>
          <p><strong i18n>Name:</strong> {{ member.displayName || '—' }}</p>
        </div>

        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="DEVELOPER" i18n>Developer</mat-option>
            <mat-option value="TEAM_LEAD" i18n>Team Lead</mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()" i18n>Cancel</button>
      <button mat-flat-button color="primary" (click)="onSave()" [disabled]="form.invalid || saving" i18n>
        {{ saving ? 'Saving...' : 'Save Changes' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form { display: grid; gap: 0.5rem; }
    .full { width: 100%; }
    .info { margin-bottom: 1rem; }
    .info p { margin: 0.25rem 0; font-size: 0.875rem; }
    mat-dialog-actions { padding: 1rem 0 0; }
  `],
})
export class EditTeamMemberDialog {
  form = inject(FormBuilder).nonNullable.group({
    role: ['DEVELOPER', Validators.required],
  });
  member: any;
  saving = false;

  constructor(
    private dialogRef: MatDialogRef<EditTeamMemberDialog>,
    @Inject(MAT_DIALOG_DATA) private data: any,
  ) {
    this.member = data.member;
    this.form.patchValue({ role: this.member.role });
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSave(): void {
    if (this.form.invalid) return;
    this.saving = true;
    const { role } = this.form.getRawValue();

    this.data.workspace.updateUser(this.member.id, { role }).subscribe({
      next: () => {
        this.saving = false;
        this.data.toastr.success('Member role updated successfully');
        this.dialogRef.close(true);
      },
      error: (err: any) => {
        this.saving = false;
        this.data.toastr.error(err?.error?.error || 'Failed to update member');
      },
    });
  }
}
