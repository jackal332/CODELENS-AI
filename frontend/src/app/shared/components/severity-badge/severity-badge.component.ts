import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-severity-badge',
  standalone: true,
  imports: [NgClass],
  template: `<span class="badge" [ngClass]="severity.toLowerCase()">{{ severity }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 0.15rem 0.5rem;
        border-radius: 4px;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .critical {
        background: #fef2f2;
        color: #991b1b;
      }
      .high {
        background: #fff7ed;
        color: #c2410c;
      }
      .medium {
        background: #fffbeb;
        color: #a16207;
      }
      .low {
        background: #ecfdf5;
        color: #047857;
      }
      .info {
        background: #ecfdf5;
        color: #047857;
      }
    `,
  ],
})
export class SeverityBadgeComponent {
  @Input({ required: true }) severity!: string;
}
