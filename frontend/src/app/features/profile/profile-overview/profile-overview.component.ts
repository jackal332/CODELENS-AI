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
    <div class="profile-overview">
      <!-- Personal Information Section -->
      <div class="content-section">
        <h2 class="section-heading">Personal Information</h2>
        <p class="section-description">Update details you can see on your profile.</p>

        <form [formGroup]="form" (ngSubmit)="save()" class="form-layout">
          <div class="form-row">
            <mat-form-field appearance="outline">
              <mat-label>Display name</mat-label>
              <input matInput formControlName="displayName" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Job title</mat-label>
              <input matInput formControlName="jobTitle" placeholder="e.g., Senior Developer" />
            </mat-form-field>
          </div>

          <div class="form-row">
            <mat-form-field appearance="outline">
              <mat-label>Timezone</mat-label>
              <input matInput formControlName="timezone" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Theme</mat-label>
              <mat-select formControlName="theme">
                <mat-option value="system">System</mat-option>
                <mat-option value="light">Light</mat-option>
                <mat-option value="dark">Dark</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </form>
      </div>

      <mat-divider class="section-divider"></mat-divider>

      <!-- Contact & Preferences -->
      <div class="content-section">
        <h3 class="form-heading">Contact & Preferences</h3>
        <p class="section-description">Changing your email will send a verification link to the new address.</p>

        <form [formGroup]="form" (ngSubmit)="save()" class="form-layout">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email</mat-label>
            <input matInput formControlName="email" type="email" />
          </mat-form-field>

          <div class="form-actions">
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.pristine || saving"
            >
              <mat-icon>save</mat-icon>
              {{ saving ? 'Saving...' : 'Save' }}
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

      <mat-divider class="section-divider"></mat-divider>

      <!-- Photo Upload -->
      <div class="content-section">
        <h2 class="section-heading">Profile Photo</h2>
        <p class="section-description">Upload a photo to appear on your profile</p>

        <div class="photo-container">
          <div class="photo-preview">
            @if (auth.profile()?.avatarUrl) {
              <img [src]="auth.profile()?.avatarUrl" alt="Profile photo" />
            } @else {
              <div class="photo-placeholder">
                <mat-icon>photo_camera</mat-icon>
              </div>
            }
          </div>

          <div class="photo-actions">
            <button
              mat-flat-button
              type="button"
              (click)="fileInput.click()"
              [disabled]="photoUploading"
            >
              <mat-icon>photo_camera</mat-icon>
              {{ photoUploading ? 'Uploading...' : 'Choose Photo' }}
            </button>
            <input
              #fileInput
              type="file"
              accept="image/*"
              (change)="onPhotoSelected($event)"
              hidden
            />
            <p class="photo-info">JPG, PNG or GIF • Up to 5MB</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-overview {
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .content-section {
      padding: 1.5rem 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .section-heading {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
      color: #333;
    }

    .section-description {
      font-size: 0.9rem;
      color: #999;
      margin: 0;
    }

    .section-divider {
      margin: 1rem 0;
    }

    .form-layout {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      margin-top: 1rem;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .full-width {
      grid-column: 1 / -1;
    }

    mat-form-field {
      width: 100%;
    }

    .form-actions {
      display: flex;
      gap: 0.75rem;
      padding-top: 0.5rem;
    }

    button {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    /* Photo Section */
    .photo-container {
      display: grid;
      grid-template-columns: 150px 1fr;
      gap: 2rem;
      align-items: start;
      margin-top: 1rem;
    }

    .photo-preview {
      width: 150px;
      height: 150px;
      border-radius: 8px;
      overflow: hidden;
      border: 2px solid #e0e0e0;
      background: #f5f5f5;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .photo-preview img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .photo-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ccc;

      mat-icon {
        font-size: 2rem;
        width: 2rem;
        height: 2rem;
      }
    }

    .photo-actions {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .photo-info {
      font-size: 0.8rem;
      color: #999;
      margin: 0;
    }

    /* Responsive */
    @media (max-width: 640px) {
      .form-row {
        grid-template-columns: 1fr;
      }

      .photo-container {
        grid-template-columns: 1fr;
      }

      .photo-preview {
        width: 100%;
        height: auto;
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
    displayName: ['', Validators.required],
    jobTitle: [''],
    email: ['', [Validators.required, Validators.email]],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone],
    theme: ['system'],
  });

  initials(): string {
    const name = this.auth.profile()?.displayName || '';
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  ngOnInit(): void {
    this.auth.loadMe().subscribe({
      next: (p) => {
        this.form.patchValue({
          displayName: p.displayName || '',
          jobTitle: p.jobTitle || '',
          email: p.email || '',
          timezone: p.timezone || this.form.controls.timezone.value,
          theme: p.theme || 'system',
        });
        this.form.markAsPristine();
      },
    });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.toastr.error('Please select an image file');
      return;
    }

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
          this.auth.loadMe().subscribe({
            next: (p) => {
              this.form.patchValue({
                displayName: p.displayName || '',
                jobTitle: p.jobTitle || '',
                email: p.email || '',
                timezone: p.timezone || this.form.controls.timezone.value,
                theme: p.theme || 'system',
              });
              this.toastr.success('Profile photo updated');
            },
          });
          input.value = '';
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
        this.auth.loadMe().subscribe({
          next: (p) => {
            this.form.patchValue({
              displayName: p.displayName || '',
              jobTitle: p.jobTitle || '',
              email: p.email || '',
              timezone: p.timezone || this.form.controls.timezone.value,
              theme: p.theme || 'system',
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
