import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-score-display',
  standalone: true,
  imports: [NgClass],
  template: `
    <div class="score" [ngClass]="tone" [attr.aria-label]="'Quality score ' + (score ?? 'n/a')">
      <span class="value">{{ score ?? '—' }}</span>
      @if (label) {
        <span class="label">{{ label }}</span>
      }
    </div>
  `,
  styles: [
    `
      .score {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-width: 5.5rem;
        min-height: 5.5rem;
        border-radius: 12px;
        padding: 0.75rem;
      }
      .value {
        font-size: 2.25rem;
        font-weight: 800;
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }
      .label {
        margin-top: 0.35rem;
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        opacity: 0.8;
      }
      .good {
        background: linear-gradient(160deg, #14532d, #166534);
        color: #ecfdf5;
      }
      .warn {
        background: linear-gradient(160deg, #78350f, #a16207);
        color: #fffbeb;
      }
      .bad {
        background: linear-gradient(160deg, #7f1d1d, #991b1b);
        color: #fef2f2;
      }
      .neutral {
        background: #1e293b;
        color: #e2e8f0;
      }
    `,
  ],
})
export class ScoreDisplayComponent {
  @Input() score: number | null | undefined;
  @Input() passThreshold = 80;
  @Input() blockThreshold = 50;
  @Input() label = 'Score';

  get tone(): string {
    if (this.score == null) {
      return 'neutral';
    }
    if (this.score >= this.passThreshold) {
      return 'good';
    }
    if (this.score >= this.blockThreshold) {
      return 'warn';
    }
    return 'bad';
  }
}
