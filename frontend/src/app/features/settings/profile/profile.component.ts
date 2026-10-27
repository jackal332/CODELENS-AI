import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink],
  template: `
    <section class="wrap">
      <nav class="sub">
        <a routerLink="/settings/profile">Profile</a>
        <a routerLink="/settings/notifications">Notifications</a>
        @if (auth.hasRole('ADMIN')) {
          <a routerLink="/settings/organization">Organization</a>
          <a routerLink="/settings/users">People</a>
          <a routerLink="/settings/api-keys">API keys</a>
        }
      </nav>
      <div class="panel">
        <h1>Profile</h1>
        <form [formGroup]="form" (ngSubmit)="save()">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Display name</mat-label>
            <input matInput formControlName="displayName" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Email</mat-label>
            <input matInput formControlName="email" readonly />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Job title</mat-label>
            <input matInput formControlName="jobTitle" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>Timezone</mat-label>
            <input matInput formControlName="timezone" placeholder="Africa/Nairobi" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit">Save profile</button>
        </form>
      </div>
      <div class="panel">
        <h2>Change password</h2>
        <form [formGroup]="password" (ngSubmit)="savePassword()">
          <mat-form-field appearance="outline" class="full">
            <mat-label>Current password</mat-label>
            <input matInput type="password" formControlName="currentPassword" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>New password</mat-label>
            <input matInput type="password" formControlName="newPassword" />
          </mat-form-field>
          <button mat-stroked-button type="submit" [disabled]="password.invalid">Update password</button>
        </form>
      </div>
    </section>
  `,
  styles: [
    `
      .wrap { display: grid; gap: 1rem; max-width: 560px; }
      .sub { display: flex; flex-wrap: wrap; gap: 0.85rem; font-size: 0.9rem; }
      .panel { display: grid; gap: 0.75rem; }
      h1, h2 { font-family: var(--cl-display); margin: 0; }
      .full { width: 100%; }
      form { display: grid; gap: 0.35rem; }
    `,
  ],
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);
  readonly form = this.fb.nonNullable.group({
    displayName: ['', Validators.required],
    email: [''],
    jobTitle: [''],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone],
  });
  readonly password = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(10)]],
  });

  ngOnInit(): void {
    this.auth.loadMe().subscribe({
      next: (p) => {
        this.form.patchValue({
          displayName: p.displayName,
          email: p.email,
          jobTitle: (p as { jobTitle?: string }).jobTitle || '',
          timezone: p.timezone || this.form.controls.timezone.value,
        });
      },
    });
  }

  save(): void {
    const { displayName, jobTitle, timezone } = this.form.getRawValue();
    this.workspace.updateProfile({ displayName, jobTitle, timezone }).subscribe({
      next: () => {
        this.auth.loadMe().subscribe();
        this.toastr.success('Profile saved');
      },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not save profile'),
    });
  }

  savePassword(): void {
    const { currentPassword, newPassword } = this.password.getRawValue();
    this.workspace.changePassword(currentPassword, newPassword).subscribe({
      next: (res) => {
        this.toastr.success(res.message);
        this.password.reset();
      },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not change password'),
    });
  }
}
