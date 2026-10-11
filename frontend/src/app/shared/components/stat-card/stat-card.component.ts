import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  template: `
    <article class="stat">
      <p class="label">{{ label }}</p>
      <p class="value">{{ value }}</p>
      @if (hint) {
        <p class="hint">{{ hint }}</p>
      }
    </article>
  `,
  styles: [
    `
      .stat {
        padding: 1.1rem 1.25rem;
        border-radius: 12px;
        background: color-mix(in srgb, var(--cl-surface) 88%, transparent);
        border: 1px solid var(--cl-border);
      }
      .label {
        margin: 0;
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--cl-muted);
      }
      .value {
        margin: 0.35rem 0 0;
        font-size: 1.75rem;
        font-weight: 750;
        font-variant-numeric: tabular-nums;
        color: var(--cl-text);
      }
      .hint {
        margin: 0.35rem 0 0;
        font-size: 0.8rem;
        color: var(--cl-accent);
      }
    `,
  ],
})
export class StatCardComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) value!: string | number;
  @Input() hint?: string;
}
