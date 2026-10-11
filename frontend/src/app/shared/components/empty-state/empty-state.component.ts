import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterLink, MatButtonModule],
  template: `
    <div class="empty" role="status">
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      @if (actionLabel && actionLink) {
        <a mat-flat-button color="primary" [routerLink]="actionLink">{{ actionLabel }}</a>
      }
    </div>
  `,
  styles: [
    `
      .empty {
        text-align: center;
        padding: 3rem 1.5rem;
        color: var(--cl-muted);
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
        margin-inline: auto;
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) message!: string;
  @Input() actionLabel?: string;
  @Input() actionLink?: string | any[];
}
