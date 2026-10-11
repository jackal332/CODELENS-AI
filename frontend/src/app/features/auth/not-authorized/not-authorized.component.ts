import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-not-authorized',
  standalone: true,
  imports: [RouterLink, MatButtonModule],
  template: `
    <section class="page">
      <h1 i18n>Not authorized</h1>
      <p i18n>Your role does not permit access to that page.</p>
      <a mat-flat-button color="primary" routerLink="/dashboard" i18n>Go to dashboard</a>
    </section>
  `,
  styles: [
    `
      .page {
        max-width: 32rem;
        margin: 4rem auto;
        text-align: center;
        display: grid;
        gap: 1rem;
      }
      h1 {
        font-family: var(--cl-display);
      }
    `,
  ],
})
export class NotAuthorizedComponent {}
