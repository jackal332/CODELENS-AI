import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-admin-policies',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatDividerModule,
    MatExpansionModule,
  ],
  template: `
    <div class="admin-policies">
      <div class="page-head">
        <div>
          <h1>Policies</h1>
          <p class="muted">Configure organization-wide authentication, review, data retention, and notification settings.</p>
        </div>
      </div>

      <form [formGroup]="policyForm" (ngSubmit)="save()">
        <mat-accordion multi>

          <!-- Authentication -->
          <mat-expansion-panel expanded>
            <mat-expansion-panel-header>
              <mat-panel-title><mat-icon>lock</mat-icon> Authentication</mat-panel-title>
            </mat-expansion-panel-header>
            <div class="fields" formGroupName="auth">
              <mat-form-field appearance="outline">
                <mat-label>Minimum password length</mat-label>
                <input matInput type="number" formControlName="minPasswordLength" min="8" max="128" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Roles that require MFA</mat-label>
                <mat-select formControlName="mfaRequiredRoles" multiple>
                  <mat-option value="ADMIN">Admin</mat-option>
                  <mat-option value="TEAM_LEAD">Team Lead</mat-option>
                  <mat-option value="DEVELOPER">Developer</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Idle timeout (minutes)</mat-label>
                <input matInput type="number" formControlName="idleTimeoutMinutes" min="15" max="120" />
                <mat-hint>15 – 120 minutes</mat-hint>
              </mat-form-field>
              <mat-form-field appearance="outline" class="full">
                <mat-label>Allowed email domains (comma-separated)</mat-label>
                <input matInput formControlName="allowedDomains" placeholder="company.com, contractor.io" />
                <mat-hint>Leave blank to allow all domains.</mat-hint>
              </mat-form-field>
            </div>
          </mat-expansion-panel>

          <!-- Review defaults -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title><mat-icon>rate_review</mat-icon> Review defaults</mat-panel-title>
            </mat-expansion-panel-header>
            <div class="fields" formGroupName="review">
              <mat-form-field appearance="outline">
                <mat-label>Default block threshold (0–100)</mat-label>
                <input matInput type="number" formControlName="defaultBlockThreshold" min="0" max="100" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Default pass threshold (0–100)</mat-label>
                <input matInput type="number" formControlName="defaultPassThreshold" min="0" max="100" />
              </mat-form-field>
              <div class="toggle-row">
                <mat-slide-toggle formControlName="aiReviewDefault">AI review on for new repositories</mat-slide-toggle>
              </div>
              <mat-form-field appearance="outline" class="full">
                <mat-label>Allowed languages (comma-separated, blank = all)</mat-label>
                <input matInput formControlName="allowedLanguages" placeholder="java, typescript, python" />
              </mat-form-field>
            </div>
          </mat-expansion-panel>

          <!-- Data retention -->
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title><mat-icon>storage</mat-icon> Data retention</mat-panel-title>
            </mat-expansion-panel-header>
            <div class="fields" formGroupName="retention">
              <mat-form-field appearance="outline">
                <mat-label>Webhook payload retention (days)</mat-label>
                <input matInput type="number" formControlName="webhookPayloadDays" min="1" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Read notifications retention (days)</mat-label>
                <input matInput type="number" formControlName="readNotificationDays" min="1" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Unread notifications retention (days)</mat-label>
                <input matInput type="number" formControlName="unreadNotificationDays" min="1" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Retention after disconnect (days)</mat-label>
                <input matInput type="number" formControlName="postDisconnectDays" min="1" />
              </mat-form-field>
            </div>
          </mat-expansion-panel>

        </mat-accordion>

        <div class="save-bar">
          <button mat-flat-button color="primary" type="submit" [disabled]="policyForm.pristine || saving">
            <mat-icon>save</mat-icon>
            Save policies
          </button>
          <button mat-button type="button" (click)="reset()" [disabled]="policyForm.pristine">Reset changes</button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .admin-policies { display: grid; gap: 1.25rem; }
    .page-head h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .fields { display: flex; flex-wrap: wrap; gap: 0.75rem; padding: 0.75rem 0; }
    .full { width: 100%; }
    .toggle-row { display: flex; align-items: center; padding: 0.5rem 0; width: 100%; }
    mat-panel-title { display: flex; align-items: center; gap: 0.5rem; font-family: var(--cl-display); }
    .save-bar { display: flex; gap: 0.75rem; margin-top: 0.5rem; }
  `],
})
export class AdminPoliciesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  saving = false;

  readonly policyForm = this.fb.nonNullable.group({
    auth: this.fb.nonNullable.group({
      minPasswordLength: [10],
      mfaRequiredRoles: [['ADMIN'] as string[]],
      idleTimeoutMinutes: [30],
      allowedDomains: [''],
    }),
    review: this.fb.nonNullable.group({
      defaultBlockThreshold: [40],
      defaultPassThreshold: [70],
      aiReviewDefault: [true],
      allowedLanguages: [''],
    }),
    retention: this.fb.nonNullable.group({
      webhookPayloadDays: [30],
      readNotificationDays: [90],
      unreadNotificationDays: [365],
      postDisconnectDays: [90],
    }),
  });

  ngOnInit(): void {
    this.workspace.getPolicies?.().subscribe({
      next: (p) => {
        if (p) {
          this.policyForm.patchValue(p);
          this.policyForm.markAsPristine();
        }
      },
      error: () => {},
    });
  }

  save(): void {
    this.saving = true;
    this.workspace.savePolicies?.(this.policyForm.getRawValue()).subscribe({
      next: () => {
        this.saving = false;
        this.policyForm.markAsPristine();
        this.toastr.success('Policies saved');
      },
      error: (err) => {
        this.saving = false;
        this.toastr.error(err?.error?.error || 'Could not save policies');
      },
    });
  }

  reset(): void {
    this.policyForm.markAsPristine();
    this.ngOnInit();
  }
}
