import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-organization',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSlideToggleModule],
  template: `
    <section class="panel">
      <h1>Organization policy</h1>
      <p class="muted">Name, contact, idle timeout, password floor, and default quality gates for new repositories.</p>
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Organization name</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Contact email</mat-label>
          <input matInput formControlName="contactEmail" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Logo URL</mat-label>
          <input matInput formControlName="logoUrl" />
        </mat-form-field>
        <div class="grid">
          <mat-form-field appearance="outline">
            <mat-label>Idle timeout (minutes)</mat-label>
            <input matInput type="number" formControlName="idleTimeoutMinutes" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Min password length</mat-label>
            <input matInput type="number" formControlName="minPasswordLength" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Default pass threshold</mat-label>
            <input matInput type="number" formControlName="defaultPassThreshold" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Default block threshold</mat-label>
            <input matInput type="number" formControlName="defaultBlockThreshold" />
          </mat-form-field>
        </div>
        <mat-slide-toggle formControlName="aiReviewDefault">AI review on by default</mat-slide-toggle>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">Save policy</button>
      </form>
    </section>
  `,
  styles: [
    `
      .panel { max-width: 640px; display: grid; gap: 0.75rem; }
      h1 { font-family: var(--cl-display); margin: 0; }
      .muted { color: var(--cl-muted); }
      .full { width: 100%; }
      form { display: grid; gap: 0.45rem; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
      @media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class OrganizationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly workspace = inject(WorkspaceService);
  readonly form = this.fb.nonNullable.group({
    name: ['CodeBuddies', Validators.required],
    contactEmail: [''],
    logoUrl: [''],
    idleTimeoutMinutes: [30],
    minPasswordLength: [10],
    defaultPassThreshold: [80],
    defaultBlockThreshold: [50],
    aiReviewDefault: [true],
  });

  ngOnInit(): void {
    this.workspace.organization().subscribe({
      next: (org) => this.form.patchValue(org),
    });
  }

  save(): void {
    this.workspace.updateOrganization(this.form.getRawValue()).subscribe({
      next: () => this.toastr.success('Organization settings saved'),
      error: (err) => this.toastr.error(err?.error?.error || 'Save failed'),
    });
  }
}
