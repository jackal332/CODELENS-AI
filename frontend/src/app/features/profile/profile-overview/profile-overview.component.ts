import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { CommonModule } from '@angular/common';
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
    CommonModule,
  ],
  template: `
    <section class="profile-wrap">
      <nav class="profile-tabs" aria-label="Profile navigation">
        <a routerLink="/profile/overview" routerLinkActive="active">Overview</a>
        <a routerLink="/profile/security" routerLinkActive="active">Security</a>
        <a routerLink="/profile/connected-accounts" routerLinkActive="active">Connected accounts</a>
        <a routerLink="/profile/api-tokens" routerLinkActive="active">API tokens</a>
        <a routerLink="/profile/privacy" routerLinkActive="active">Data & privacy</a>
      </nav>

      <div class="panel">
        <h1>Profile</h1>
        <p class="muted">Update your personal information and preferences.</p>
        <mat-divider />

        <!-- Profile Photo Section -->
        <div class="avatar-section">
          <div class="avatar-container">
            @if (auth.profile()?.avatarUrl) {
              <img [src]="auth.profile()?.avatarUrl" alt="Profile photo" class="avatar-image" />
            } @else {
              <div class="avatar-circle" aria-label="Avatar">
                {{ initials() }}
              </div>
            }
            <div class="avatar-info">
              <div class="profile-header">
                <div>
                  <p class="name">{{ auth.profile()?.displayName }}</p>
                  <p class="muted role-text">{{ auth.role() }}</p>
                </div>
              </div>
              <button 
                mat-stroked-button 
                type="button" 
                (click)="fileInput.click()"
                class="upload-btn"
              >
                <mat-icon>photo_camera</mat-icon>
                Change photo
              </button>
              <input 
                #fileInput 
                type="file" 
                accept="image/*" 
                (change)="onPhotoSelected($event)"
                hidden
              />
              @if (photoUploading) {
                <p class="muted small-text">Uploading...</p>
              }
            </div>
          </div>
        </div>

        <mat-divider />

        <!-- Profile Information Form -->
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="form-section">
            <h3 class="section-title">Personal Information</h3>
            <div class="field-row">
              <mat-form-field appearance="outline" class="full">
                <mat-label>First name</mat-label>
                <input matInput formControlName="firstName" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="full">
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
              <input matInput formControlName="jobTitle" placeholder="e.g., Senior Developer" />
            </mat-form-field>
          </div>

          <div class="form-section">
            <h3 class="section-title">Contact & Preferences</h3>
            <mat-form-field appearance="outline" class="full">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" type="email" />
              <mat-hint>Changing your email will send a verification link to the new address.</mat-hint>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>Timezone</mat-label>
              <input matInput formControlName="timezone" placeholder="e.g., America/New_York" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>Theme</mat-label>
              <mat-select formControlName="theme">
                <mat-option value="system">System</mat-option>
                <mat-option value="light">Light</mat-option>
                <mat-option value="dark">Dark</mat-option>
              </mat-select>
            </mat-form-field>
          </div>

          <div class="form-section">
            <h3 class="section-title">Role & Organization</h3>
            <div class="read-only-fields">
              <div class="read-only-field">
                <span class="label">Role</span>
                <span class="value role-badge">{{ auth.role() }}</span>
              </div>
              <div class="read-only-field">
                <span class="label">Organization</span>
                <span class="value">{{ auth.profile()?.teamName || '—' }}</span>
              </div>
            </div>
          </div>

          <div class="actions">
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.pristine || saving"
              class="save-btn"
            >
              <mat-icon>save</mat-icon>
              {{ saving ? 'Saving...' : 'Save changes' }}
            </button>
            <button
              mat-stroked-button
              type="button"
              (click)="resetForm()"
              [disabled]="form.pristine"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </section>
  `,
  styles: [`
    .profile-wrap {
      display: grid;
      gap: 1.25rem;
      max-width: 720px;
    }

    .profile-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      border-bottom: 1px solid var(--cl-border);
      padding-bottom: 0.75rem;
    }

    .profile-tabs a {
      padding: 0.5rem 1rem;
      border-radius: 8px;
      font-size: 0.9rem;
      text-decoration: none;
      color: var(--cl-muted);
      transition: all 0.2s ease;
      cursor: pointer;

      &:hover {
        color: var(--cl-text);
        background: rgba(0, 0, 0, 0.05);
      }
    }

    .profile-tabs a.active {
      background: var(--cl-primary);
      color: #fff;
    }

    .panel {
      background: var(--cl-surface);
      border: 1px solid var(--cl-border);
      border-radius: 14px;
      padding: 2rem;
      display: grid;
      gap: 1.5rem;
    }

    h1 {
      font-family: var(--cl-display);
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
    }

    .muted {
      color: var(--cl-muted);
      margin: 0;
      font-size: 0.875rem;
    }

    .small-text {
      font-size: 0.75rem;
      margin-top: 0.25rem;
    }

    /* Avatar Section */
    .avatar-section {
      display: grid;
      gap: 0.75rem;
    }

    .avatar-container {
      display: grid;
      grid-template-columns: 100px 1fr;
      gap: 1.5rem;
      align-items: start;
    }

    .avatar-circle {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--cl-primary), #047857);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.75rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .avatar-image {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid var(--cl-primary);
    }

    .profile-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .name {
      font-weight: 700;
      margin: 0 0 0.25rem 0;
      font-size: 1.1rem;
    }

    .role-text {
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .avatar-info {
      display: grid;
      gap: 0.75rem;
    }

    .upload-btn {
      width: fit-content;
      font-size: 0.875rem;
    }

    /* Form Sections */
    form {
      display: grid;
      gap: 1.5rem;
    }

    .form-section {
      display: grid;
      gap: 0.75rem;
    }

    .section-title {
      font-size: 0.95rem;
      font-weight: 600;
      margin: 0 0 0.5rem 0;
      color: var(--cl-text);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      opacity: 0.7;
    }

    .field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .full {
      width: 100%;
    }

    mat-form-field {
      width: 100%;
    }

    /* Read-only Fields */
    .read-only-fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.02);
      border-radius: 8px;
      border: 1px solid var(--cl-border);
    }

    .read-only-field {
      display: grid;
      gap: 0.25rem;
    }

    .label {
      color: var(--cl-muted);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      font-weight: 600;
    }

    .value {
      font-size: 0.95rem;
      font-weight: 500;
    }

    .role-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      background: color-mix(in srgb, var(--cl-primary) 15%, transparent);
      color: var(--cl-primary);
      border-radius: 6px;
      width: fit-content;
      font-weight: 600;
    }

    /* Actions */
    .actions {
      display: flex;
      gap: 0.75rem;
      padding-top: 0.5rem;
    }

    .save-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    /* Responsive */
    @media (max-width: 640px) {
      .panel {
        padding: 1.25rem;
      }

      .avatar-container {
        grid-template-columns: 80px 1fr;
        gap: 1rem;
      }

      .avatar-circle,
      .avatar-image {
        width: 80px;
        height: 80px;
        font-size: 1.5rem;
      }

      .field-row {
        grid-template-columns: 1fr;
      }

      .read-only-fields {
        grid-template-columns: 1fr;
      }

      .actions {
        flex-direction: column;
      }

      button {
        width: 100%;
      }
    }
  `],
})
export class ProfileOverviewComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  saving = false;
  photoUploading = false;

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

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.toastr.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      this.toastr.error('Image must be less than 5MB');
      return;
    }

    this.photoUploading = true;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      this.workspace.updateProfile({ avatarUrl: base64 }).subscribe({
        next: () => {
          this.photoUploading = false;
          // Reload user profile to get updated avatar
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
              this.toastr.success('Profile photo updated');
            },
          });
          input.value = ''; // Reset input
        },
        error: () => {
          this.photoUploading = false;
          this.toastr.error('Could not upload photo');
        },
      });
    };
    reader.readAsDataURL(file);
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    this.workspace.updateProfile(v).subscribe({
      next: () => {
        this.saving = false;
        // Reload user profile and refresh form data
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
            this.toastr.success('Profile saved successfully');
          },
          error: () => {
            this.form.markAsPristine();
            this.toastr.success('Profile saved successfully');
          },
        });
      },
      error: (err) => {
        this.saving = false;
        this.toastr.error(err?.error?.error || 'Could not save profile');
      },
    });
  }

  resetForm(): void {
    this.form.markAsPristine();
  }
}
