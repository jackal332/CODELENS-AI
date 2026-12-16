import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { SecurityModalComponent } from '../security-modal/security-modal.component';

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
    MatDialogModule,
    CommonModule,
  ],
  template: `
    <div class="profile-container">
      <!-- Top Profile Header Card -->
      <div class="profile-header-card">
        <div class="header-top">
          <div class="avatar-section">
            <div class="avatar-large">
              @if (auth.profile()?.avatarUrl) {
                <img [src]="auth.profile()?.avatarUrl" alt="Profile" class="avatar-image" />
              } @else {
                <div class="avatar-placeholder">
                  {{ initials() }}
                </div>
              }
            </div>
            <div class="user-info">
              <h1 class="user-name">{{ auth.profile()?.displayName || 'User' }}</h1>
              <p class="user-role">
                <span class="role-badge">{{ getRoleBadge() }}</span>
              </p>
              <p class="user-workspace">{{ auth.profile()?.teamName || 'Workspace' }}</p>
            </div>
          </div>
          <button
            mat-icon-button
            (click)="fileInput.click()"
            [disabled]="photoUploading"
            class="edit-photo-btn"
            matTooltip="Upload photo"
          >
            <mat-icon>photo_camera</mat-icon>
          </button>
          <input
            #fileInput
            type="file"
            accept="image/*"
            (change)="onPhotoSelected($event)"
            hidden
          />
        </div>
      </div>

      <!-- Row 1: Personal Information & Contact -->
      <div class="cards-row">
        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">Personal Information</h3>
            <p class="card-subtitle-simple">Profile details you can update</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <form [formGroup]="form" class="form-compact">
              <div class="form-field-group">
                <label class="field-label">First name *</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <input matInput formControlName="firstName" />
                </mat-form-field>
              </div>

              <div class="form-field-group">
                <label class="field-label">Last name *</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <input matInput formControlName="lastName" />
                </mat-form-field>
              </div>

              <div class="form-field-group">
                <label class="field-label">Job title</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <input matInput formControlName="jobTitle" placeholder="e.g., Senior Developer" />
                </mat-form-field>
              </div>

              <div class="form-field-group">
                <label class="field-label">Timezone</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <input matInput formControlName="timezone" />
                </mat-form-field>
              </div>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">Contact & Email</h3>
            <p class="card-subtitle-simple">Communication settings</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <form [formGroup]="form" class="form-compact">
              <div class="form-field-group">
                <label class="field-label">Email *</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <input matInput formControlName="email" type="email" />
                </mat-form-field>
                <mat-hint class="field-hint">Verification sent if changed</mat-hint>
              </div>

              <div class="form-field-group">
                <label class="field-label">Theme</label>
                <mat-form-field appearance="outline" class="form-field-compact">
                  <mat-select formControlName="theme">
                    <mat-option value="system">System</mat-option>
                    <mat-option value="light">Light</mat-option>
                    <mat-option value="dark">Dark</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="card-actions">
                <button
                  mat-flat-button
                  color="primary"
                  (click)="save()"
                  [disabled]="form.pristine || saving"
                  class="btn-compact"
                >
                  <mat-icon>save</mat-icon>
                  {{ saving ? 'Saving...' : 'Save' }}
                </button>
                <button
                  mat-stroked-button
                  (click)="resetForm()"
                  [disabled]="form.pristine"
                  class="btn-compact"
                >
                  <mat-icon>close</mat-icon>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Row 2: Security & Connected Accounts -->
      <div class="cards-row">
        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">Security</h3>
            <p class="card-subtitle-simple">Account protection</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <div class="settings-list">
              <div class="setting-row" (click)="openSecurityModal('2fa')">
                <div class="setting-label">
                  <h4>Two-Factor Auth</h4>
                  <p>Extra security layer</p>
                </div>
                <button mat-icon-button type="button" class="chevron-btn">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </div>

              <div class="setting-row" (click)="openSecurityModal('password')">
                <div class="setting-label">
                  <h4>Change Password</h4>
                  <p>Update your password</p>
                </div>
                <button mat-icon-button type="button" class="chevron-btn">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </div>

              <div class="setting-row" (click)="openSecurityModal('sessions')">
                <div class="setting-label">
                  <h4>Active Sessions</h4>
                  <p>Manage your logins</p>
                </div>
                <button mat-icon-button type="button" class="chevron-btn">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">Connected Accounts</h3>
            <p class="card-subtitle-simple">Link external services</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <div class="settings-list">
              <div class="setting-row">
                <div class="setting-label">
                  <h4>GitHub</h4>
                  <p>Repository access</p>
                </div>
                <button mat-stroked-button type="button" size="small" class="btn-compact" (click)="goToConnectedAccounts()">
                  <mat-icon>link</mat-icon>
                  Manage
                </button>
              </div>

              <div class="setting-row">
                <div class="setting-label">
                  <h4>GitLab</h4>
                  <p>Repository access</p>
                </div>
                <button mat-stroked-button type="button" size="small" class="btn-compact" (click)="goToConnectedAccounts()">
                  <mat-icon>link</mat-icon>
                  Manage
                </button>
              </div>

              <div class="setting-row">
                <div class="setting-label">
                  <h4>Bitbucket</h4>
                  <p>Repository access</p>
                </div>
                <button mat-stroked-button type="button" size="small" class="btn-compact" (click)="goToConnectedAccounts()">
                  <mat-icon>link</mat-icon>
                  Manage
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Row 3: API Tokens & Data Privacy -->
      <div class="cards-row">
        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">API Tokens</h3>
            <p class="card-subtitle-simple">Access management</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <div class="card-actions-top">
              <button mat-flat-button color="primary" type="button" class="btn-compact">
                <mat-icon>add</mat-icon>
                New Token
              </button>
            </div>

            <div class="tokens-list">
              @if (tokens && tokens.length > 0) {
                @for (token of tokens.slice(0, 2); track token.id) {
                  <div class="token-row">
                    <div class="token-info">
                      <h4>{{ token.name }}</h4>
                      <p>Created {{ formatDate(token.createdAt) }}</p>
                    </div>
                    <button mat-icon-button type="button" size="small" class="delete-btn" (click)="deleteToken(token)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                }
              } @else {
                <p class="muted">No API tokens created yet. <a routerLink="/profile/api-tokens">Create one</a></p>
              }
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header-simple">
            <h3 class="card-title-simple">Data & Privacy</h3>
            <p class="card-subtitle-simple">Manage your data</p>
          </div>
          <div class="card-divider"></div>
          <div class="card-content">
            <div class="settings-list">
              <div class="setting-row">
                <div class="setting-label">
                  <h4>Download Your Data</h4>
                  <p>Export in JSON format</p>
                </div>
                <button mat-stroked-button type="button" size="small" class="btn-compact">
                  <mat-icon>download</mat-icon>
                  Export
                </button>
              </div>

              <div class="setting-row danger-row">
                <div class="setting-label">
                  <h4>Delete Account</h4>
                  <p>Permanently delete everything</p>
                </div>
                <button mat-stroked-button color="warn" type="button" size="small" class="btn-compact">
                  <mat-icon>delete_forever</mat-icon>
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-container {
      display: flex;
      flex-direction: column;
      gap: 2rem;
      max-width: 100%;
      padding: 0;
    }

    /* Profile Header Card */
    .profile-header-card {
      background: white;
      border: 1px solid #e8e8e8;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 2rem;
    }

    .avatar-section {
      display: flex;
      align-items: flex-start;
      gap: 1.5rem;
      flex: 1;
    }

    .avatar-large {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      overflow: hidden;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    .avatar-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .avatar-placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 1.8rem;
      font-weight: 700;
    }

    .user-info {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      justify-content: center;
    }

    .user-name {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
      color: #1a1a1a;
    }

    .user-role {
      font-size: 0.95rem;
      color: #666;
      margin: 0.4rem 0 0 0;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .role-badge {
      display: inline-block;
      background: #e3f2fd;
      color: #1976d2;
      padding: 0.3rem 0.8rem;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    }

    .user-workspace {
      font-size: 0.85rem;
      color: #999;
      margin: 0;
    }

    .edit-photo-btn {
      flex-shrink: 0;
      color: #1976d2;
    }

    /* Cards Grid */
    .cards-row {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.5rem;
    }

    /* Card Styling */
    .card {
      background: white;
      border: 1px solid #e8e8e8;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      transition: all 0.3s ease;
      display: flex;
      flex-direction: column;
    }

    .card:hover {
      border-color: #d0d0d0;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }

    .card-header-simple {
      padding: 1.5rem;
      background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
    }

    .card-title-simple {
      font-size: 1rem;
      font-weight: 700;
      margin: 0;
      color: #1a1a1a;
    }

    .card-subtitle-simple {
      font-size: 0.8rem;
      color: #999;
      margin: 0.4rem 0 0 0;
    }

    .card-divider {
      height: 1px;
      background: #e8e8e8;
    }

    .card-content {
      flex: 1;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    /* Forms */
    .form-compact {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .form-field-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .field-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #1a1a1a;
      margin: 0;
    }

    .field-hint {
      font-size: 0.75rem;
      color: #999;
      margin-top: 0.2rem !important;
    }

    .form-row-two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .form-field-compact {
      width: 100%;
    }

    /* Settings List */
    .settings-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .setting-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border: 1px solid #e8e8e8;
      gap: 1rem;
      transition: all 0.2s ease;
      cursor: pointer;
    }

    .setting-row:hover {
      background: #f0f1f3;
      border-color: #d8d8d8;
    }

    .setting-row.danger-row {
      background: #fff5f5;
      border-color: #fecaca;
    }

    .setting-label {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .setting-label h4 {
      font-size: 0.95rem;
      font-weight: 600;
      margin: 0;
      color: #1a1a1a;
    }

    .setting-label p {
      font-size: 0.8rem;
      color: #999;
      margin: 0;
    }

    .chevron-btn {
      color: #999;
    }

    /* Token List */
    .tokens-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-top: 0.5rem;
    }

    .token-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem;
      background: #f8f9fa;
      border-radius: 8px;
      border: 1px solid #e8e8e8;
      gap: 1rem;
      transition: background 0.2s ease;
    }

    .token-row:hover {
      background: #f0f1f3;
    }

    .token-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .token-info h4 {
      font-size: 0.95rem;
      font-weight: 600;
      margin: 0;
      color: #1a1a1a;
    }

    .token-info p {
      font-size: 0.8rem;
      color: #999;
      margin: 0;
    }

    .delete-btn {
      color: #d32f2f;
    }

    /* Button Styles */
    .card-actions {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin-top: 0.5rem;
    }

    .card-actions-top {
      display: flex;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }

    .btn-compact {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.9rem;
      padding: 0.5rem 1rem !important;
    }

    .btn-compact mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }

    /* Responsive Design */
    @media (max-width: 1024px) {
      .cards-row {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 768px) {
      .profile-container {
        gap: 1.5rem;
      }

      .cards-row {
        grid-template-columns: 1fr;
      }

      .header-top {
        flex-direction: column;
        align-items: center;
        gap: 1rem;
      }

      .avatar-section {
        justify-content: center;
        width: 100%;
      }

      .form-row-two {
        grid-template-columns: 1fr;
      }

      .card-content {
        padding: 1rem;
      }

      .card-header-simple {
        padding: 1rem;
      }

      .edit-photo-btn {
        align-self: flex-end;
      }
    }

    @media (max-width: 480px) {
      .cards-row {
        grid-template-columns: 1fr;
        gap: 1rem;
      }

      .profile-header-card {
        padding: 1.5rem;
      }

      .header-top {
        flex-direction: column;
        align-items: center;
      }

      .avatar-section {
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      .user-name {
        font-size: 1.3rem;
      }

      .card-header-simple {
        padding: 1rem;
      }

      .card-content {
        padding: 1rem;
        gap: 0.75rem;
      }

      .setting-row {
        flex-direction: column;
        align-items: flex-start;
        padding: 0.75rem;
      }

      .btn-compact {
        width: 100%;
        justify-content: center;
      }

      .form-row-two {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class ProfileOverviewComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  saving = false;
  photoUploading = false;
  tokens: Array<{ id: string; name: string; createdAt: string }> = [];

  readonly form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    jobTitle: [''],
    email: ['', [Validators.required, Validators.email]],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone],
    theme: ['system'],
  });

  initials(): string {
    const first = this.form.get('firstName')?.value || this.auth.profile()?.displayName?.split(' ')[0] || '';
    const last = this.form.get('lastName')?.value || this.auth.profile()?.displayName?.split(' ')[1] || '';
    return `${first[0] || ''}${last[0] || ''}`.toUpperCase();
  }

  getRoleBadge(): string {
    const role = this.auth.profile()?.role || '';
    return role.toUpperCase();
  }

  ngOnInit(): void {
    this.auth.loadMe().subscribe({
      next: (p) => {
        const names = (p.displayName || '').split(' ');
        this.form.patchValue({
          firstName: names[0] || '',
          lastName: names.slice(1).join(' ') || '',
          jobTitle: p.jobTitle || '',
          email: p.email || '',
          timezone: p.timezone || this.form.controls.timezone.value,
          theme: p.theme || 'system',
        });
        this.form.markAsPristine();
      },
    });
    
    // Load API tokens
    this.workspace.listOrgApiKeys().subscribe({
      next: (keys) => {
        this.tokens = keys.map(k => ({
          id: k.id,
          name: k.name,
          createdAt: k.createdAt || new Date().toISOString()
        }));
      },
      error: () => {
        this.tokens = [];
      }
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
      const displayName = `${this.form.get('firstName')?.value || ''} ${this.form.get('lastName')?.value || ''}`.trim();
      this.workspace.updateProfile({ avatarUrl: base64, displayName }).subscribe({
        next: () => {
          this.photoUploading = false;
          this.auth.loadMe().subscribe({
            next: (p) => {
              const names = (p.displayName || '').split(' ');
              this.form.patchValue({
                firstName: names[0] || '',
                lastName: names.slice(1).join(' ') || '',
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
    const displayName = `${v.firstName} ${v.lastName}`.trim();
    this.workspace.updateProfile({ ...v, displayName }).subscribe({
      next: () => {
        this.saving = false;
        this.auth.loadMe().subscribe({
          next: (p) => {
            const names = (p.displayName || '').split(' ');
            this.form.patchValue({
              firstName: names[0] || '',
              lastName: names.slice(1).join(' ') || '',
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

  openSecurityModal(type: '2fa' | 'password' | 'sessions'): void {
    let title = '';
    let content = '';
    let icon = '';

    switch (type) {
      case '2fa':
        title = 'Two-Factor Authentication';
        icon = 'security';
        content = `
          <div class="modal-content">
            <p>Enable two-factor authentication for added security.</p>
            <div class="modal-actions">
              <button mat-flat-button color="primary">Enable 2FA</button>
              <button mat-stroked-button>Learn More</button>
            </div>
          </div>
        `;
        break;
      case 'password':
        title = 'Change Password';
        icon = 'vpn_key';
        content = `
          <div class="modal-content">
            <p>Update your account password.</p>
            <div class="modal-form">
              <mat-form-field appearance="outline">
                <mat-label>Current Password</mat-label>
                <input matInput type="password" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>New Password</mat-label>
                <input matInput type="password" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Confirm Password</mat-label>
                <input matInput type="password" />
              </mat-form-field>
            </div>
            <div class="modal-actions">
              <button mat-flat-button color="primary">Update Password</button>
              <button mat-stroked-button>Cancel</button>
            </div>
          </div>
        `;
        break;
      case 'sessions':
        title = 'Active Sessions';
        icon = 'devices';
        content = `
          <div class="modal-content">
            <p>Manage your login sessions across devices.</p>
            <div class="sessions-list">
              <div class="session-item">
                <div>
                  <strong>Chrome on Windows</strong>
                  <p>Last active: 2 minutes ago</p>
                </div>
                <button mat-icon-button color="warn">
                  <mat-icon>logout</mat-icon>
                </button>
              </div>
            </div>
            <div class="modal-actions">
              <button mat-stroked-button>Logout All Other Sessions</button>
            </div>
          </div>
        `;
        break;
    }

    this.dialog.open(SecurityModalComponent, {
      width: '500px',
      data: { title, icon, content },
      panelClass: 'security-modal',
    });
  }

  formatDate(dateString: string | null | undefined): string {
    if (!dateString) return 'Recently created';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor(diffMs / (1000 * 60));

      if (diffMinutes < 1) return 'Just now';
      if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
      if (diffDays < 30) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
      if (diffDays < 365) {
        const months = Math.floor(diffDays / 30);
        return `${months} month${months !== 1 ? 's' : ''} ago`;
      }
      const years = Math.floor(diffDays / 365);
      return `${years} year${years !== 1 ? 's' : ''} ago`;
    } catch (e) {
      return 'Unknown date';
    }
  }

  deleteToken(token: { id: string; name: string; createdAt: string }): void {
    // Implement token deletion if backend supports it
    // this.workspace.revokeOrgApiKey(token.id).subscribe({
    //   next: () => {
    //     this.tokens = this.tokens.filter(t => t.id !== token.id);
    //     this.toastr.success('API token deleted');
    //   },
    //   error: () => this.toastr.error('Could not delete token')
    // });
  }

  goToConnectedAccounts(): void {
    this.router.navigate(['/profile/connected-accounts']);
  }
}
