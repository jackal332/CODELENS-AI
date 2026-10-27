import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-accept-invitation',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <div class="page">
      <mat-card>
        <h1>Join {{ org }}</h1>
        @if (error) {
          <p class="error">{{ error }}</p>
          <a routerLink="/login">Go to login</a>
        } @else {
          <p class="muted">Invitation for {{ email }} as {{ role }}.</p>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full">
              <mat-label>Display name</mat-label>
              <input matInput formControlName="displayName" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="loading">Accept invitation</button>
          </form>
        }
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #07140f;
        padding: 1rem;
      }
      mat-card {
        width: min(420px, 100%);
        padding: 1.5rem;
        display: grid;
        gap: 0.7rem;
      }
      .full {
        width: 100%;
      }
      .error {
        color: #991b1b;
      }
      .muted {
        color: var(--cl-muted);
      }
    `,
  ],
})
export class AcceptInvitationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  token = '';
  email = '';
  role = '';
  org = 'CodeLens AI';
  error = '';
  loading = false;
  readonly form = this.fb.nonNullable.group({
    displayName: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(10)]],
  });

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    this.auth.peekInvitation(this.token).subscribe({
      next: (inv) => {
        this.email = inv.email;
        this.role = inv.role;
        this.org = inv.organization;
      },
      error: (err) => {
        this.error = err?.error?.error || 'This invitation is invalid, expired, or revoked.';
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    const { displayName, password } = this.form.getRawValue();
    this.auth.acceptInvitation(this.token, displayName, password).subscribe({
      next: () => void this.router.navigateByUrl('/dashboard'),
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.error || 'Could not accept the invitation.';
      },
    });
  }
}
