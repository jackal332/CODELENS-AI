import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';

@Component({
  selector: 'app-organization',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <section class="panel">
      <h1 i18n>Organization settings</h1>
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Organization name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label i18n>Logo URL</mat-label>
          <input matInput formControlName="logoUrl" />
        </mat-form-field>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid" i18n>Save</button>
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
export class OrganizationComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  readonly form = this.fb.nonNullable.group({
    name: ['CodeBuddies', Validators.required],
    logoUrl: [''],
  });

  save(): void {
    this.toastr.success('Organization settings saved');
  }
}
