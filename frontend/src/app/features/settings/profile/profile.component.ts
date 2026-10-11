import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <section class="panel">
      <h1 i18n>Profile</h1>
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Display name</mat-label>
          <input matInput formControlName="displayName" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Email</mat-label>
          <input matInput formControlName="email" readonly />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Timezone</mat-label>
          <input matInput formControlName="timezone" placeholder="Africa/Nairobi" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Avatar URL</mat-label>
          <input matInput formControlName="avatarUrl" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" i18n>Save profile</button>
      </form>
    </section>
  `,
  styles: [
    `
      .panel { max-width: 480px; display: grid; gap: 0.75rem; }
      h1 { font-family: var(--cl-display); }
      .full { width: 100%; }
      form { display: grid; gap: 0.35rem; }
    `,
  ],
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  readonly form = this.fb.nonNullable.group({
    displayName: ['', Validators.required],
    email: [''],
    timezone: [Intl.DateTimeFormat().resolvedOptions().timeZone],
    avatarUrl: [''],
  });

  ngOnInit(): void {
    const p = this.auth.profile();
    if (p) {
      this.form.patchValue({
        displayName: p.displayName,
        email: p.email,
        timezone: p.timezone || this.form.controls.timezone.value,
        avatarUrl: p.avatarUrl || '',
      });
    }
  }

  save(): void {
    this.toastr.success('Profile saved locally — wire to profile API when available');
  }
}
