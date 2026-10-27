import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <article class="stat" [attr.data-warn]="warn">
      <div class="top">
        <p class="label">{{ label }}</p>
        @if (icon) {
          <mat-icon class="icon" aria-hidden="true">{{ icon }}</mat-icon>
        }
      </div>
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
        border-radius: 14px;
        background: #ffffff;
        border: 1px solid var(--cl-border);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .stat:hover {
        border-color: color-mix(in srgb, var(--cl-accent) 45%, var(--cl-border));
        box-shadow: 0 0 0 1px var(--cl-accent-soft);
      }
      .stat[data-warn="true"] {
        border-color: #f59e0b;
        background: #fffbeb;
      }
      .stat[data-warn="true"] .icon {
        color: #d97706;
      }
      .top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.5rem;
      }
      .label {
        margin: 0;
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--cl-muted);
      }
      .icon {
        color: var(--cl-accent);
        font-size: 1.15rem;
        width: 1.15rem;
        height: 1.15rem;
        opacity: 0.9;
      }
      .value {
        margin: 0.4rem 0 0;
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
  @Input() icon?: string;
  @Input() warn?: boolean;
}
