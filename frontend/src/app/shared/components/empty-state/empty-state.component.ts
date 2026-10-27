import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="empty" role="status">
      <div class="icon-wrap" aria-hidden="true">
        <mat-icon>{{ icon }}</mat-icon>
      </div>
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      @if (actionLabel && actionLink) {
        <a mat-flat-button color="primary" [routerLink]="actionLink">
          <mat-icon>add</mat-icon>
          {{ actionLabel }}
        </a>
      }
    </div>
  `,
  styles: [
    `
      .empty {
        text-align: center;
        padding: 3rem 1.5rem;
        color: var(--cl-muted);
        display: grid;
        justify-items: center;
      }
      .icon-wrap {
        width: 3.25rem;
        height: 3.25rem;
        border-radius: 14px;
        display: grid;
        place-items: center;
        margin-bottom: 1rem;
        background: var(--cl-accent-soft);
        border: 1px solid var(--cl-border);
        color: var(--cl-accent);
      }
      .icon-wrap mat-icon {
        font-size: 1.5rem;
        width: 1.5rem;
        height: 1.5rem;
      }
      h3 {
        margin: 0 0 0.5rem;
        color: var(--cl-text);
        font-family: var(--cl-display);
        font-size: 1.35rem;
      }
      p {
        margin: 0 0 1.25rem;
        max-width: 28rem;
      }
      a[mat-flat-button] {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) message!: string;
  @Input() actionLabel?: string;
  @Input() actionLink?: string | any[];
  @Input() icon = 'inbox';
}
