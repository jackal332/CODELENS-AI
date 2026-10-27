import { Component, OnInit } from '@angular/core';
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
import { ApiTokenRow, WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-api-keys',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    MatDialogModule,
  ],
  template: `
    <section>
      <h1>API keys</h1>
      <p class="muted">Tokens are shown once. We store only a SHA-256 hash and a prefix.</p>
      <form class="panel" [formGroup]="form" (ngSubmit)="generate()">
        <h2>Generate API key</h2>
        <div class="row">
          <mat-form-field appearance="outline">
            <mat-label>Name</mat-label>
            <input matInput formControlName="name" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Scope</mat-label>
            <mat-select formControlName="scope">
              <mat-option value="read">Read</mat-option>
              <mat-option value="write">Write</mat-option>
              <mat-option value="admin">Admin</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">Generate</button>
        </div>
        @if (revealed) {
          <code class="secret">{{ revealed }}</code>
        }
      </form>

      <div class="panel">
        <table mat-table [dataSource]="keys" class="full">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let k">{{ k.name }}</td>
          </ng-container>
          <ng-container matColumnDef="scope">
            <th mat-header-cell *matHeaderCellDef>Scope</th>
            <td mat-cell *matCellDef="let k">{{ k.scope || k.scopes }}</td>
          </ng-container>
          <ng-container matColumnDef="prefix">
            <th mat-header-cell *matHeaderCellDef>Prefix</th>
            <td mat-cell *matCellDef="let k">{{ k.prefix }}…</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let k">
              <button mat-button color="warn" (click)="revoke(k)">Revoke</button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
      </div>
    </section>
  `,
  styles: [
    `
      h1, h2 { font-family: var(--cl-display); }
      .muted { color: var(--cl-muted); }
      .panel {
        border: 1px solid var(--cl-border);
        border-radius: 12px;
        padding: 1rem;
        margin: 1rem 0;
        background: var(--cl-surface);
      }
      .row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
      .secret {
        display: block;
        margin-top: 0.75rem;
        padding: 0.75rem;
        background: #0f172a;
        color: #bbf7d0;
        border-radius: 8px;
        word-break: break-all;
      }
      .full { width: 100%; }
    `,
  ],
})
export class ApiKeysComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly workspace = inject(WorkspaceService);
  revealed = '';
  keys: ApiTokenRow[] = [];
  columns = ['name', 'scope', 'prefix', 'actions'];
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    scope: ['read', Validators.required],
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.workspace.listTokens().subscribe({ next: (keys) => (this.keys = keys.filter((k) => !k.revokedAt)) });
  }

  generate(): void {
    const { name, scope } = this.form.getRawValue();
    this.workspace.createToken(name, scope, true).subscribe({
      next: (token) => {
        this.revealed = token.token || '';
        this.toastr.success('API key generated — copy it now');
        this.form.reset({ name: '', scope: 'read' });
        this.reload();
      },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not create token'),
    });
  }

  revoke(key: ApiTokenRow): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Revoke API key', message: `Revoke ${key.name}?`, danger: true, confirmLabel: 'Revoke' },
    });
    ref.afterClosed().subscribe((ok) => {
      if (ok) {
        this.workspace.revokeToken(key.id).subscribe({
          next: () => {
            this.toastr.info('API key revoked');
            this.reload();
          },
        });
      }
    });
  }
}
