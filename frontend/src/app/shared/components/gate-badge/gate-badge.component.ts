import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-gate-badge',
  standalone: true,
  imports: [NgClass],
  template: `<span class="gate" [ngClass]="(gate || 'unknown').toLowerCase()">{{
    gate || '—'
  }}</span>`,
  styles: [
    `
      .gate {
        display: inline-block;
        padding: 0.2rem 0.55rem;
        border-radius: 4px;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.03em;
      }
      .pass {
        background: #14532d;
        color: #bbf7d0;
      }
      .warn {
        background: #713f12;
        color: #fde68a;
      }
      .block {
        background: #7f1d1d;
        color: #fecaca;
      }
      .unknown {
        background: #334155;
        color: #e2e8f0;
      }
    `,
  ],
})
export class GateBadgeComponent {
  @Input() gate: string | null | undefined;
}
