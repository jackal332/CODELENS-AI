import { Component, inject } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Clipboard } from '@angular/cdk/clipboard';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="error-page">
      <div class="error-card">
        <mat-icon class="error-icon">error_outline</mat-icon>
        <h1 i18n>Something went wrong</h1>
        <p class="muted" i18n>An unexpected error occurred. If the problem persists, quote the trace ID below when contacting support.</p>
        @if (traceId) {
          <div class="trace-row">
            <code>{{ traceId }}</code>
            <button mat-icon-button (click)="copyTrace()" aria-label="Copy trace ID">
              <mat-icon>content_copy</mat-icon>
            </button>
          </div>
        }
        <div class="actions">
          <button mat-flat-button color="primary" (click)="retry()">
            <mat-icon>refresh</mat-icon>
            Retry
          </button>
          <a mat-stroked-button routerLink="/dashboard">
            <mat-icon>home</mat-icon>
            Dashboard
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .error-page { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: var(--cl-bg); padding: 2rem; }
    .error-card { text-align: center; display: grid; gap: 1.25rem; max-width: 440px; }
    .error-icon { font-size: 4rem; height: 4rem; width: 4rem; color: #dc2626; margin: 0 auto; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.75rem; }
    .muted { color: var(--cl-muted); margin: 0; }
    .trace-row { display: flex; align-items: center; justify-content: center; gap: 0.5rem; background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 8px; padding: 0.5rem 0.75rem; }
    .trace-row code { font-family: monospace; font-size: 0.85rem; word-break: break-all; }
    .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
  `],
})
export class ErrorPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly clipboard = inject(Clipboard);
  private readonly toastr = inject(ToastrService);

  traceId = this.route.snapshot.queryParamMap.get('traceId') ?? '';

  retry(): void {
    window.history.back();
  }

  copyTrace(): void {
    this.clipboard.copy(this.traceId);
    this.toastr.success('Trace ID copied');
  }
}
