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
        background: #3b0a0a;
        color: #fecaca;
      }
      .high {
        background: #431407;
        color: #fdba74;
      }
      .medium {
        background: #422006;
        color: #fde68a;
      }
      .low {
        background: #052e16;
        color: #bbf7d0;
      }
      .info {
        background: #082f49;
        color: #bae6fd;
      }
    `,
  ],
})
export class SeverityBadgeComponent {
  @Input({ required: true }) severity!: string;
}
