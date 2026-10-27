import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="error-page">
      <div class="error-card">
        <span class="code" aria-hidden="true">404</span>
        <h1 i18n>Page not found</h1>
        <p class="muted" i18n>The page you're looking for doesn't exist or has been moved.</p>
        <a mat-flat-button color="primary" routerLink="/dashboard">
          <mat-icon>home</mat-icon>
          Back to Dashboard
        </a>
      </div>
    </div>
  `,
  styles: [`
    .error-page { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: var(--cl-bg); padding: 2rem; }
    .error-card { text-align: center; display: grid; gap: 1rem; max-width: 400px; }
    .code { font-size: 6rem; font-weight: 900; color: var(--cl-border); line-height: 1; font-family: var(--cl-display); }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.75rem; }
    .muted { color: var(--cl-muted); margin: 0; }
  `],
})
export class NotFoundComponent {}
