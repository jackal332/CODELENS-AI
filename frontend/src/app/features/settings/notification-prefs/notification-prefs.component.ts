import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';

@Component({
  selector: 'app-notification-prefs',
  standalone: true,
  imports: [ReactiveFormsModule, MatSlideToggleModule, MatButtonModule],
  template: `
    <section class="panel">
      <h1 i18n>Notification preferences</h1>
      <p class="muted" i18n>Toggle in-app alerts by event type. Email delivery is Phase 2.</p>
      <form [formGroup]="form" (ngSubmit)="save()" class="form">
        <mat-slide-toggle formControlName="reviewComplete" i18n>Review complete</mat-slide-toggle>
        <mat-slide-toggle formControlName="criticalFinding" i18n>Critical finding detected</mat-slide-toggle>
        <mat-slide-toggle formControlName="prBlocked" i18n>PR blocked by quality gate</mat-slide-toggle>
        <mat-slide-toggle formControlName="mentioned" i18n>Mentioned in a finding discussion</mat-slide-toggle>
        <mat-slide-toggle formControlName="email" [disabled]="true" i18n>Email delivery (Phase 2)</mat-slide-toggle>
        <button mat-flat-button color="primary" type="submit" i18n>Save preferences</button>
      </form>
    </section>
  `,
  styles: [
    `
      .panel { max-width: 520px; }
      h1 { font-family: var(--cl-display); }
      .muted { color: var(--cl-muted); }
      .form { display: grid; gap: 0.85rem; margin-top: 1rem; }
    `,
  ],
})
export class NotificationPrefsComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  readonly form = this.fb.nonNullable.group({
    reviewComplete: [true],
    criticalFinding: [true],
    prBlocked: [true],
    mentioned: [true],
    email: [false],
  });

  save(): void {
    localStorage.setItem('codelens_notif_prefs', JSON.stringify(this.form.getRawValue()));
    this.toastr.success('Preferences saved');
  }
}
