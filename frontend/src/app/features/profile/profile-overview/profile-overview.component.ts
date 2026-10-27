import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-profile-overview',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatDividerModule,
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

      <div class="panel">
        <h1>Profile</h1>
        <p class="muted">Update your personal information and preferences.</p>
        <mat-divider />

        <div class="avatar-row">
          <div class="avatar-circle" aria-label="Avatar">
            {{ initials() }}
          </div>
          <div>
            <p class="name">{{ auth.profile()?.displayName }}</p>
            <p class="muted role-badge">{{ auth.role() }}</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="field-row">
            <mat-form-field appearance="outline">
              <mat-label>First name</mat-label>
              <input matInput formControlName="firstName" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Last name</mat-label>
              <input matInput formControlName="lastName" />
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Display name</mat-label>
            <input matInput formControlName="displayName" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Job title</mat-label>
            <input matInput formControlName="jobTitle" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Email</mat-label>
            <input matInput formControlName="email" type="email" />
            <mat-hint>Changing your email will send a verification link to the new address.</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Timezone</mat-label>
            <input matInput formControlName="timezone" placeholder="UTC" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Theme</mat-label>
            <mat-select formControlName="theme">
              <mat-option value="system">System</mat-option>
              <mat-option value="light">Light</mat-option>
              <mat-option value="dark">Dark</mat-option>
            </mat-select>
          </mat-form-field>
          <div class="actions">
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.pristine || saving"
            >
              <mat-icon>save</mat-icon>
              Save changes
            </button>
          </div>
        </form>

        <mat-divider />
        <div class="read-only-row">
          <span class="label">Role</span><span>{{ auth.role() }}</span>
          <span class="label">Organization</span><span>{{ auth.profile()?.teamName || '—' }}</span>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .profile-wrap { display: grid; gap: 1.25rem; max-width: 640px; }
    .profile-tabs {
      display: flex; flex-wrap: wrap; gap: 0.25rem;
      border-bottom: 1px solid var(--cl-border); padding-bottom: 0.5rem;
    }
    .profile-tabs a {
      padding: 0.4rem 0.85rem; border-radius: 6px; font-size: 0.9rem;
      text-decoration: none; color: var(--cl-muted);
    }
    .profile-tabs a.active { background: var(--cl-primary); color: #fff; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 1rem; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .avatar-row { display: flex; align-items: center; gap: 1rem; }
    .avatar-circle {
      width: 56px; height: 56px; border-radius: 50%;
      background: var(--cl-primary); color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.25rem; font-weight: 600; flex-shrink: 0;
    }
    .name { font-weight: 600; margin: 0; }
    .role-badge { font-size: 0.8rem; }
    form { display: grid; gap: 0.5rem; }
    .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .full { width: 100%; }
    .actions { display: flex; gap: 0.75rem; }
    .read-only-row { display: grid; grid-template-columns: max-content 1fr; gap: 0.4rem 1rem; font-size: 0.875rem; }
    .label { color: var(--cl-muted); }
  `],
})
export class ProfileOverviewComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  saving = false;

  readonly form = this.fb.nonNullable.group({
    firstName: [''],
    lastName: [''],
    displayName: ['', Validators.required],
    jobTitle: [''],
    email: ['', [Validators.required, Validators.email]],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone],
    theme: ['system'],
  });

  initials(): string {
    const name = this.auth.profile()?.displayName || '';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  ngOnInit(): void {
    this.auth.loadMe().subscribe({
      next: (p) => {
        const any = p as unknown as Record<string, unknown>;
        this.form.patchValue({
          firstName: (any['firstName'] as string) || '',
          lastName: (any['lastName'] as string) || '',
          displayName: p.displayName || '',
          jobTitle: p.jobTitle || '',
          email: p.email || '',
          timezone: p.timezone || this.form.controls.timezone.value,
        });
        this.form.markAsPristine();
      },
    });
  }

  save(): void {
    this.saving = true;
    const v = this.form.getRawValue();
    this.workspace.updateProfile(v).subscribe({
      next: () => {
        this.saving = false;
        this.auth.loadMe().subscribe();
        this.form.markAsPristine();
        this.toastr.success('Profile saved');
      },
      error: (err) => {
        this.saving = false;
        this.toastr.error(err?.error?.error || 'Could not save profile');
      },
    });
  }
}
