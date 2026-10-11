import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { inject } from '@angular/core';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

interface ApiKeyRow {
  id: string;
  name: string;
  scope: string;
  createdAt: string;
  prefix: string;
}

@Component({
  selector: 'app-api-keys',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatTableModule, MatDialogModule,
  ],
  template: `
    <section>
      <h1 i18n>API keys & webhook secrets</h1>
      <form class="panel" [formGroup]="form" (ngSubmit)="generate()">
        <h2 i18n>Generate API key</h2>
        <div class="row">
          <mat-form-field appearance="outline">
            <mat-label i18n>Name</mat-label>
            <input matInput formControlName="name" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label i18n>Scope</mat-label>
            <mat-select formControlName="scope">
              <mat-option value="read" i18n>Read</mat-option>
              <mat-option value="write" i18n>Write</mat-option>
              <mat-option value="admin" i18n>Admin</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid" i18n>Generate</button>
        </div>
        @if (revealed) {
          <code class="secret">{{ revealed }}</code>
        }
      </form>

      <div class="panel">
        <table mat-table [dataSource]="keys" class="full">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef i18n>Name</th>
            <td mat-cell *matCellDef="let k">{{ k.name }}</td>
          </ng-container>
          <ng-container matColumnDef="scope">
            <th mat-header-cell *matHeaderCellDef i18n>Scope</th>
            <td mat-cell *matCellDef="let k">{{ k.scope }}</td>
          </ng-container>
          <ng-container matColumnDef="prefix">
            <th mat-header-cell *matHeaderCellDef i18n>Prefix</th>
            <td mat-cell *matCellDef="let k">{{ k.prefix }}…</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let k">
              <button mat-button color="warn" (click)="revoke(k)" i18n>Revoke</button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      </div>

      <div class="panel">
        <h2 i18n>Webhook secret</h2>
        <p>•••••••••••••••• <button mat-stroked-button type="button" (click)="rotateWebhook()" i18n>Rotate</button></p>
      </div>
    </section>
  `,
  styles: [
    `
      h1 { font-family: var(--cl-display); }
      .panel { border: 1px solid var(--cl-border); border-radius: 12px; padding: 1rem; margin: 1rem 0; background: color-mix(in srgb, var(--cl-surface) 90%, transparent); }
      .row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
      .secret { display: block; margin-top: 0.75rem; padding: 0.75rem; background: #0f172a; border-radius: 8px; word-break: break-all; }
      .full { width: 100%; }
    `,
  ],
})
export class ApiKeysComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  revealed = '';
  keys: ApiKeyRow[] = [];
  columns = ['name', 'scope', 'prefix', 'actions'];
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    scope: ['read', Validators.required],
  });

  generate(): void {
    const { name, scope } = this.form.getRawValue();
    const token = 'cl_' + crypto.randomUUID().replace(/-/g, '');
    this.revealed = token;
    this.keys = [
      {
        id: crypto.randomUUID(),
        name,
        scope,
        createdAt: new Date().toISOString(),
        prefix: token.slice(0, 10),
      },
      ...this.keys,
    ];
    this.toastr.success('API key generated — copy it now');
    this.form.reset({ name: '', scope: 'read' });
  }

  revoke(key: ApiKeyRow): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Revoke API key', message: `Revoke ${key.name}?`, danger: true, confirmLabel: 'Revoke' },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) {
        this.keys = this.keys.filter((k) => k.id !== key.id);
        this.toastr.info('API key revoked');
      }
    });
  }

  rotateWebhook(): void {
    this.toastr.success('Webhook secret rotated (masked view)');
  }
}
